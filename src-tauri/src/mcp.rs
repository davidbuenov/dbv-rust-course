// =============================================================================
// dbv-rust-course — Servidor MCP de la aplicación (REQ-29)
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// `dbv-rust-course --mcp` arranca, en lugar de la ventana, un servidor MCP por stdio: lo lanza el agente de IA del panel
// (Claude Code, Gemini CLI…) como proceso hijo, así que no hay puerto de red y ningún otro proceso puede conectarse.
//
// Usa el SDK `rmcp` con sus macros (`#[tool_router]`, `#[tool]`), igual que `dbv-typst-editor`: todas las apps DBV siguen
// el mismo modelo. Cada llamada se valida (`mcp_tools::validate`) y se reenvía a la aplicación por el canal local
// (`mcp_bridge`), que la valida otra vez.
//
// Lo que NUNCA hace (REQ-29): ejecutar código, leer o escribir ficheros, recibir rutas o abrir conexiones de red.
// Las herramientas actúan sobre la ventana del alumno (abrir un capítulo, mostrar código) o comprueban un programa sin
// ejecutarlo; ejecutar sigue siendo el botón «Ejecutar», que pulsa el alumno.
//
// @spec REQ-29

use std::path::{Path, PathBuf};
use std::sync::Arc;

use rmcp::{
    handler::server::{router::tool::ToolRouter, wrapper::Parameters},
    model::{CallToolResult, ContentBlock, ServerCapabilities, ServerConfig},
    schemars, tool, tool_handler, tool_router, ErrorData as McpError, ServerHandler, ServiceExt,
};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

use crate::mcp_bridge;
use crate::mcp_tools::validate;

/// Identificador de la aplicación: la carpeta de datos cuelga de él (el mismo de `tauri.conf.json`).
const IDENTIFIER: &str = "com.davidbuenov.dbv-rust-course";
const SERVER_NAME: &str = "dbv-rust-course";

const INSTRUCTIONS: &str = "Herramientas de un curso interactivo de Rust. Actúan sobre la ventana del alumno: abrir capítulos, mostrar \
programas en su editor y comprobarlos. Ninguna ejecuta código: el alumno pulsa «Ejecutar» después de revisarlo. Antes de mostrar un \
programa, compruébalo con `compilar`. Si el alumno pide un tema, búscalo con `buscar_en_curso` y ábrelo con `abrir_capitulo`. Si pide \
más práctica («dame otro ejercicio como este»), usa `proponer_ejercicio`: si no compila, corrige lo que digan los diagnósticos y vuelve a proponerlo. \
En la esquina de la app viven dos personajes: el Profesor Rust, un robot viejo y oxidado, sabio, justo y de humor seco, que nunca humilla \
al alumno; y Baby Rust, su hijo pequeño, pícaro y un poco malvado, que se ríe de los fallos y presume de saber más (siempre en broma). \
Si el alumno pregunta por ellos, `conocer_personajes` te lo cuenta; `animar_personaje` los mueve y les pone una frase.";

/// Carpeta de datos de la aplicación, igual que la de Tauri (`app_data_dir`): aquí no hay ventana que se la pregunte.
pub fn app_data_dir() -> Option<PathBuf> {
    let var = |name: &str| std::env::var_os(name).map(PathBuf::from);
    #[cfg(target_os = "macos")]
    let base = var("HOME").map(|home| home.join("Library").join("Application Support"));
    #[cfg(windows)]
    let base = var("APPDATA");
    #[cfg(all(unix, not(target_os = "macos")))]
    let base = var("XDG_DATA_HOME").filter(|p| p.is_absolute()).or_else(|| var("HOME").map(|home| home.join(".local").join("share")));
    base.map(|dir| dir.join(IDENTIFIER))
}

/// ¿Se arrancó con `--mcp`? Se decide ANTES de crear ninguna ventana.
pub fn requested(args: &[String]) -> bool {
    args.iter().skip(1).any(|arg| arg == "--mcp")
}

/// La entrada de `mcpServers` para `session/new` de ACP: el propio ejecutable con `--mcp`.
pub fn server_spec(exe: &Path) -> Value {
    json!({ "name": SERVER_NAME, "command": exe.to_string_lossy(), "args": ["--mcp"], "env": [] })
}

/// Lo que se le dice al agente cuando algo falla: claro y sin detalles internos.
fn explain(reason: &str) -> String {
    match reason {
        "la aplicación no está abierta" => "La aplicación del curso no está abierta: pídele al alumno que la abra.".into(),
        "timeout" | "la aplicación no contestó a tiempo" => "La aplicación no contestó a tiempo. Puede que el alumno esté decidiendo (por ejemplo, si sustituye su código).".into(),
        "bad-token" => "La aplicación rechazó la conexión (testigo no válido). Reinicia la aplicación del curso.".into(),
        other => format!("No se pudo completar: {other}"),
    }
}

// ----------------------------------------------------------------------------------- herramientas MCP

fn ok_json(value: &Value) -> Result<CallToolResult, McpError> {
    Ok(CallToolResult::success(vec![ContentBlock::text(serde_json::to_string_pretty(value).unwrap_or_default())]))
}

fn tool_error(message: String) -> Result<CallToolResult, McpError> {
    Ok(CallToolResult::error(vec![ContentBlock::text(message)]))
}

#[derive(Debug, Serialize, Deserialize, schemars::JsonSchema)]
pub struct IdRequest {
    /// Identificador tal como lo devuelve `listar_capitulos` (capítulos) o `buscar_en_curso` (ejercicios y retos). Solo `a-z`, `0-9`, `-` y `_`.
    pub id: String,
}

#[derive(Debug, Serialize, Deserialize, schemars::JsonSchema)]
pub struct SearchRequest {
    /// Palabras a buscar, p. ej. «préstamos de referencia mutable». Hasta 200 caracteres.
    pub consulta: String,
}

#[derive(Debug, Serialize, Deserialize, schemars::JsonSchema)]
pub struct TermRequest {
    /// Término del glosario, p. ej. «ownership». Hasta 100 caracteres.
    pub termino: String,
}

#[derive(Debug, Serialize, Deserialize, schemars::JsonSchema)]
pub struct CodeRequest {
    /// Programa Rust completo (hasta 64 KB).
    pub codigo: String,
}

#[derive(Debug, Serialize, Deserialize, schemars::JsonSchema)]
pub struct ShowRequest {
    /// Título corto del programa (hasta 120 caracteres).
    pub titulo: String,
    /// Programa Rust completo (hasta 64 KB).
    pub codigo: String,
}

#[derive(Debug, Serialize, Deserialize, schemars::JsonSchema)]
pub struct ProposeRequest {
    /// Título corto del ejercicio (hasta 120 caracteres).
    pub titulo: String,
    /// Qué tiene que hacer el alumno, en pocas frases (hasta 2000 caracteres; puede tener saltos de línea).
    pub enunciado: String,
    /// Código con el que empieza el alumno, con `todo!()` donde tiene que escribir (hasta 64 KB). Debe compilar con los tests.
    pub inicial: String,
    /// Una solución correcta (hasta 64 KB). Debe compilar con los tests y pasarlos.
    pub solucion: String,
    /// `#[cfg(test)] mod tests { use super::*; ... }` con los tests del ejercicio (hasta 64 KB).
    pub tests: String,
}

#[derive(Debug, Serialize, Deserialize, schemars::JsonSchema)]
pub struct AnimateRequest {
    /// `rust` (el Profesor Rust) o `baby` (Baby Rust).
    pub quien: String,
    /// Una animación de la lista de `conocer_personajes`, p. ej. `laugh_01`, `dance_02`, `clap`.
    pub animacion: String,
    /// Opcional: lo que dice en su bocadillo (hasta 240 caracteres), con su personalidad y en el idioma del alumno.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub frase: Option<String>,
}

/// Cómo se llega a la aplicación: en producción, el canal local; en los tests, un simulacro.
type Call = Arc<dyn Fn(&str, &Value) -> Result<Value, String> + Send + Sync>;

#[derive(Clone)]
pub struct CursoMcp {
    call: Call,
    tool_router: ToolRouter<Self>,
}

impl CursoMcp {
    pub fn new(call: Call) -> Self {
        Self { call, tool_router: Self::tool_router() }
    }

    /// Valida la llamada (primera barrera) y la reenvía a la aplicación, que la valida otra vez.
    async fn forward(&self, tool: &'static str, args: Value) -> Result<CallToolResult, McpError> {
        let (tool, clean) = match validate(tool, &args) {
            Ok(valid) => valid,
            // Argumentos malos: lo ve el agente y puede corregirlo. No llega a la aplicación.
            Err(message) => return tool_error(message),
        };
        let call = self.call.clone();
        let outcome = tokio::task::spawn_blocking(move || call(tool.name, &clean)).await.map_err(|error| McpError::internal_error(error.to_string(), None))?;
        match outcome {
            Ok(value) => ok_json(&value),
            Err(message) => tool_error(explain(&message)),
        }
    }
}

#[tool_router(router = tool_router)]
impl CursoMcp {
    #[tool(description = "Lista los capítulos del curso (id, título, estado y si el alumno ya lo ha visitado).")]
    async fn listar_capitulos(&self) -> Result<CallToolResult, McpError> {
        self.forward("listar_capitulos", Value::Null).await
    }

    #[tool(description = "Busca en el texto de los capítulos y devuelve dónde se explica (capítulo, sección y un extracto). Úsala antes de abrir un capítulo si no sabes cuál es.")]
    async fn buscar_en_curso(&self, Parameters(request): Parameters<SearchRequest>) -> Result<CallToolResult, McpError> {
        self.forward("buscar_en_curso", json!({ "consulta": request.consulta })).await
    }

    #[tool(description = "Abre un capítulo en el visor del alumno.")]
    async fn abrir_capitulo(&self, Parameters(request): Parameters<IdRequest>) -> Result<CallToolResult, McpError> {
        self.forward("abrir_capitulo", json!({ "id": request.id })).await
    }

    #[tool(description = "Abre el glosario del curso buscando ese término.")]
    async fn abrir_glosario(&self, Parameters(request): Parameters<TermRequest>) -> Result<CallToolResult, McpError> {
        self.forward("abrir_glosario", json!({ "termino": request.termino })).await
    }

    #[tool(description = "Abre un ejercicio del curso: su capítulo y su código inicial en el editor.")]
    async fn abrir_ejercicio(&self, Parameters(request): Parameters<IdRequest>) -> Result<CallToolResult, McpError> {
        self.forward("abrir_ejercicio", json!({ "id": request.id })).await
    }

    #[tool(description = "Abre el capítulo de un reto y lo deja a la vista.")]
    async fn abrir_reto(&self, Parameters(request): Parameters<IdRequest>) -> Result<CallToolResult, McpError> {
        self.forward("abrir_reto", json!({ "id": request.id })).await
    }

    #[tool(description = "Muestra un programa en el editor del alumno. NO lo ejecuta. Si el alumno tiene cambios sin guardar, la app le pide permiso antes de sustituirlos. Comprueba antes con `compilar`.")]
    async fn mostrar_en_editor(&self, Parameters(request): Parameters<ShowRequest>) -> Result<CallToolResult, McpError> {
        self.forward("mostrar_en_editor", json!({ "titulo": request.titulo, "codigo": request.codigo })).await
    }

    #[tool(description = "Como `mostrar_en_editor`, y además deja a la vista el botón «Ejecutar». NO ejecuta nada: solo el alumno pulsa el botón, después de revisar el código.")]
    async fn preparar_ejecucion(&self, Parameters(request): Parameters<ShowRequest>) -> Result<CallToolResult, McpError> {
        self.forward("preparar_ejecucion", json!({ "titulo": request.titulo, "codigo": request.codigo })).await
    }

    #[tool(description = "Solo lectura: el código que hay en el editor y la salida de la última ejecución.")]
    async fn estado_editor(&self) -> Result<CallToolResult, McpError> {
        self.forward("estado_editor", Value::Null).await
    }

    #[tool(description = "Solo lectura: el capítulo que el alumno tiene abierto.")]
    async fn capitulo_abierto(&self) -> Result<CallToolResult, McpError> {
        self.forward("capitulo_abierto", Value::Null).await
    }

    #[tool(description = "Solo lectura: capítulos visitados y retos resueltos por el alumno.")]
    async fn mi_progreso(&self) -> Result<CallToolResult, McpError> {
        self.forward("mi_progreso", Value::Null).await
    }

    #[tool(description = "Quiénes son el Profesor Rust y Baby Rust, los dos personajes que viven en la esquina de la app, cómo es cada uno, qué animaciones pueden hacer y si el alumno los tiene visibles.")]
    async fn conocer_personajes(&self) -> Result<CallToolResult, McpError> {
        self.forward("conocer_personajes", Value::Null).await
    }

    #[tool(description = "Hace que el Profesor Rust o Baby Rust haga una animación y, si quieres, diga una frase corta en su bocadillo. Úsala con mesura, para dar vida a la explicación (celebrar, bromear), nunca en lugar de responder.")]
    async fn animar_personaje(&self, Parameters(request): Parameters<AnimateRequest>) -> Result<CallToolResult, McpError> {
        let mut args = json!({ "quien": request.quien, "animacion": request.animacion });
        if let Some(frase) = request.frase {
            args["frase"] = Value::String(frase);
        }
        self.forward("animar_personaje", args).await
    }

    #[tool(description = "Propone un ejercicio extra al alumno. La app comprueba SIN ejecutar nada que la solución y el código inicial compilan con los tests; si no, devuelve los diagnósticos y el alumno no lo ve. Si compila, lo abre en el editor marcado «propuesto por la IA»: los tests solo corren cuando el alumno pulsa «Ejecutar». No cuenta en el progreso del curso.")]
    async fn proponer_ejercicio(&self, Parameters(request): Parameters<ProposeRequest>) -> Result<CallToolResult, McpError> {
        self.forward("proponer_ejercicio", json!({ "titulo": request.titulo, "enunciado": request.enunciado, "inicial": request.inicial, "solucion": request.solucion, "tests": request.tests })).await
    }

    #[tool(description = "Comprueba que un programa compila (tipos y préstamos) SIN ejecutarlo ni generar binario. Devuelve los diagnósticos de rustc. Úsala para verificar un ejemplo antes de enseñarlo.")]
    async fn compilar(&self, Parameters(request): Parameters<CodeRequest>) -> Result<CallToolResult, McpError> {
        self.forward("compilar", json!({ "codigo": request.codigo })).await
    }

    #[tool(description = "Pasa clippy sobre un programa SIN ejecutarlo. Devuelve los avisos de estilo y de posibles errores.")]
    async fn revisar_con_clippy(&self, Parameters(request): Parameters<CodeRequest>) -> Result<CallToolResult, McpError> {
        self.forward("revisar_con_clippy", json!({ "codigo": request.codigo })).await
    }
}

#[tool_handler(router = self.tool_router)]
impl ServerHandler for CursoMcp {
    fn get_info(&self) -> ServerConfig {
        ServerConfig::new(ServerCapabilities::builder().enable_tools().build())
            .with_server_info(rmcp::model::Implementation::new(SERVER_NAME, env!("CARGO_PKG_VERSION")))
            .with_instructions(INSTRUCTIONS)
    }
}

// ----------------------------------------------------------------------------------- arranque

/// Sirve MCP por stdio hasta que el cliente cierra. Devuelve el código de salida del proceso.
pub fn run(args: &[String]) -> i32 {
    let _ = args;
    let Some(data_dir) = app_data_dir() else {
        eprintln!("dbv-rust-course --mcp: no se encontró la carpeta de datos");
        return 1;
    };
    let call: Call = Arc::new(move |tool, args| mcp_bridge::call(&data_dir, tool, args));
    let server = CursoMcp::new(call);
    let outcome = tauri::async_runtime::block_on(async move {
        let service = server.serve(rmcp::transport::stdio()).await?;
        service.waiting().await?;
        Ok::<(), Box<dyn std::error::Error + Send + Sync>>(())
    });
    match outcome {
        Ok(()) => 0,
        Err(error) => {
            // Por stderr: stdout es el canal del protocolo y no debe llevar nada más.
            eprintln!("dbv-rust-course --mcp: {error}");
            1
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::mcp_tools::TOOLS;
    use std::sync::atomic::{AtomicBool, Ordering};

    fn server_with(call: impl Fn(&str, &Value) -> Result<Value, String> + Send + Sync + 'static) -> CursoMcp {
        CursoMcp::new(Arc::new(call))
    }

    fn text_of(result: &CallToolResult) -> String {
        serde_json::to_value(result).unwrap()["content"][0]["text"].as_str().unwrap_or_default().to_string()
    }

    fn is_error(result: &CallToolResult) -> bool {
        serde_json::to_value(result).unwrap()["isError"] == json!(true)
    }

    #[test]
    fn the_macro_list_and_the_validation_catalog_say_the_same() {
        let listed: Vec<(String, String)> = server_with(|_, _| Ok(Value::Null)).tool_router.list_all().into_iter().map(|t| (t.name.to_string(), t.description.map(|d| d.to_string()).unwrap_or_default())).collect();
        let mut from_macros: Vec<&str> = listed.iter().map(|(name, _)| name.as_str()).collect();
        let mut from_catalog: Vec<&str> = TOOLS.iter().map(|tool| tool.name).collect();
        from_macros.sort_unstable();
        from_catalog.sort_unstable();
        assert_eq!(from_macros, from_catalog, "una herramienta declarada en un sitio y no en el otro");
        for tool in TOOLS {
            let described = listed.iter().find(|(name, _)| name == tool.name).map(|(_, d)| d.as_str());
            assert_eq!(described, Some(tool.description), "la descripción de `{}` difiere", tool.name);
        }
    }

    #[test]
    fn no_listed_tool_can_run_code() {
        for (name, _) in server_with(|_, _| Ok(Value::Null)).tool_router.list_all().into_iter().map(|t| (t.name.to_string(), ())) {
            assert!(!name.contains("ejecutar") || name == "preparar_ejecucion", "{name}");
        }
    }

    #[tokio::test]
    async fn a_call_is_validated_and_forwarded_clean() {
        let seen = Arc::new(std::sync::Mutex::new(None));
        let sink = seen.clone();
        let server = server_with(move |tool, args| {
            *sink.lock().unwrap() = Some((tool.to_string(), args.clone()));
            Ok(json!({ "abierto": true }))
        });
        let result = server.abrir_capitulo(Parameters(IdRequest { id: "ownership".into() })).await.unwrap();
        assert!(!is_error(&result));
        assert_eq!(*seen.lock().unwrap(), Some(("abrir_capitulo".to_string(), json!({ "id": "ownership" }))));
        assert!(text_of(&result).contains("abierto"));
    }

    #[tokio::test]
    async fn bad_arguments_are_reported_to_the_agent_without_reaching_the_app() {
        let reached = Arc::new(AtomicBool::new(false));
        let flag = reached.clone();
        let server = server_with(move |_, _| {
            flag.store(true, Ordering::SeqCst);
            Ok(Value::Null)
        });
        for id in ["../x", "A b", ""] {
            let result = server.abrir_capitulo(Parameters(IdRequest { id: id.into() })).await.unwrap();
            assert!(is_error(&result), "{id}");
        }
        let big = server.compilar(Parameters(CodeRequest { codigo: "x".repeat(70_000) })).await.unwrap();
        assert!(is_error(&big));
        assert!(!reached.load(Ordering::SeqCst));
    }

    #[tokio::test]
    async fn a_closed_app_gives_the_agent_a_clear_message() {
        let server = server_with(|_, _| Err("la aplicación no está abierta".into()));
        let result = server.mi_progreso().await.unwrap();
        assert!(is_error(&result));
        assert!(text_of(&result).contains("no está abierta"));
    }

    #[test]
    fn the_spec_launches_this_executable_in_mcp_mode() {
        let spec = server_spec(Path::new("/Apps/curso"));
        assert_eq!(spec, json!({ "name": "dbv-rust-course", "command": "/Apps/curso", "args": ["--mcp"], "env": [] }));
        assert!(requested(&["curso".into(), "--mcp".into()]));
        assert!(!requested(&["--mcp".into()]), "el primer argumento es el ejecutable");
    }

    #[test]
    fn the_data_dir_ends_with_the_identifier_from_tauri_conf() {
        let conf = std::fs::read_to_string(Path::new(env!("CARGO_MANIFEST_DIR")).join("tauri.conf.json")).unwrap();
        let conf: Value = serde_json::from_str(&conf).unwrap();
        assert_eq!(conf["identifier"], IDENTIFIER);
    }
}
