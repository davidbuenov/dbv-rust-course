// =============================================================================
// dbv-rust-course — Canal local entre la aplicación y el servidor MCP (REQ-29)
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// El servidor MCP (`mcp.rs`) es un proceso aparte que lanza el agente. Para actuar sobre la ventana (abrir un capítulo,
// mostrar código en el editor…) habla con la aplicación en marcha por un canal LOCAL, nunca un puerto de red:
//   · Windows: tubería con nombre (`\\.\pipe\…`, `reject_remote_clients`).
//   · macOS y Linux: socket de Unix en la carpeta de datos, con permisos 0600 en un directorio 0700.
// y con un TESTIGO aleatorio de 256 bits que la aplicación deja en `mcp/bridge.json` (0600) dentro de la carpeta de datos
// del usuario. Quien no puede leer ese fichero no puede pedir nada; un testigo erróneo se rechaza sin responder nada.
//
// Protocolo: una línea JSON de petición `{token, tool, args}` y una de respuesta `{ok, result}` o `{ok:false, reason}`.
// Un mensaje por conexión. La aplicación VUELVE a validar la herramienta y los argumentos (`mcp_tools::validate`): no se
// fía de quien le habla. Ninguna herramienta ejecuta código del alumno (REQ-29).
//
// Las herramientas de la interfaz (`Kind::Ui`) se contestan preguntando a la ventana (evento `mcp-request` y comando
// `mcp_reply`); las de comprobación (`Kind::Check`) las resuelve Rust sin pasar por la ventana.
//
// @spec REQ-29, REQ-37

use std::collections::HashMap;
use std::future::Future;
use std::path::{Path, PathBuf};
use std::pin::Pin;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use tokio::io::{AsyncBufReadExt, AsyncRead, AsyncReadExt, AsyncWrite, AsyncWriteExt, BufReader};
use tokio::sync::oneshot;

use crate::mcp_tools::{validate, Kind};

/// Lo que espera la aplicación a que la ventana conteste (puede estar esperando al alumno: sustituir su código).
pub const UI_TIMEOUT: Duration = Duration::from_secs(65);
/// Lo que espera la aplicación a una comprobación de `rustc` o clippy.
pub const CHECK_TIMEOUT: Duration = Duration::from_secs(45);
/// Lo que espera el servidor MCP a la aplicación entera.
pub const CLIENT_TIMEOUT: Duration = Duration::from_secs(75);
/// La petición es una línea: el código tiene tope de 64 KB y, escapado, cabe de sobra aquí. Más no es nuestro cliente.
const MAX_REQUEST_BYTES: u64 = 512 * 1024;
/// Tope de lo que vuelve al agente (la salida de un programa o un listado largo se recortan antes).
pub const MAX_REPLY_BYTES: usize = 256 * 1024;

pub type AskFuture = Pin<Box<dyn Future<Output = Result<Value, String>> + Send>>;

/// Cómo se atiende cada herramienta. En la aplicación, eventos de Tauri y el ejecutor; en los tests, simulacros.
pub struct Hooks {
    /// Pregunta a la ventana: `(herramienta, argumentos)`.
    pub ask: Box<dyn Fn(String, Value) -> AskFuture + Send + Sync>,
    /// Comprobación sin ejecutar: `(herramienta, argumentos)`.
    pub check: Box<dyn Fn(String, Value) -> AskFuture + Send + Sync>,
    /// Un agente acaba de hacer una petición válida.
    pub on_agent: Box<dyn Fn() + Send + Sync>,
}

// ----------------------------------------------------------------------------------- estado compartido

/// Lo que la aplicación recuerda del canal: el testigo y las preguntas a la ventana en vuelo.
pub struct Bridge {
    token: String,
    pending: Mutex<HashMap<u64, oneshot::Sender<Value>>>,
    next: AtomicU64,
    listening: AtomicBool,
}

impl Bridge {
    pub fn new(token: String) -> Self {
        Self { token, pending: Mutex::new(HashMap::new()), next: AtomicU64::new(1), listening: AtomicBool::new(false) }
    }

    /// Testigo aleatorio de 256 bits en hexadecimal.
    pub fn random_token() -> Result<String, String> {
        let mut bytes = [0u8; 32];
        getrandom::fill(&mut bytes).map_err(|e| format!("el sistema no da aleatoriedad: {e}"))?;
        Ok(bytes.iter().map(|b| format!("{b:02x}")).collect())
    }

    pub fn token(&self) -> &str {
        &self.token
    }

    pub fn is_listening(&self) -> bool {
        self.listening.load(Ordering::Relaxed)
    }

    /// Reserva una pregunta a la ventana; el guardián la retira si nadie la contesta a tiempo.
    pub fn register(self: &Arc<Self>) -> (u64, oneshot::Receiver<Value>, PendingGuard) {
        let id = self.next.fetch_add(1, Ordering::Relaxed);
        let (tx, rx) = oneshot::channel();
        self.pending.lock().unwrap_or_else(|e| e.into_inner()).insert(id, tx);
        (id, rx, PendingGuard { bridge: self.clone(), id })
    }

    /// La ventana contestó a la pregunta `id`. `false` si ya no se esperaba (llegó tarde o no existe).
    pub fn resolve(&self, id: u64, value: Value) -> bool {
        match self.pending.lock().unwrap_or_else(|e| e.into_inner()).remove(&id) {
            Some(tx) => tx.send(value).is_ok(),
            None => false,
        }
    }
}

pub struct PendingGuard {
    bridge: Arc<Bridge>,
    id: u64,
}

impl Drop for PendingGuard {
    fn drop(&mut self) {
        self.bridge.pending.lock().unwrap_or_else(|e| e.into_inner()).remove(&self.id);
    }
}

fn constant_time_eq(a: &str, b: &str) -> bool {
    let (a, b) = (a.as_bytes(), b.as_bytes());
    if a.len() != b.len() {
        return false;
    }
    a.iter().zip(b).fold(0u8, |acc, (x, y)| acc | (x ^ y)) == 0
}

// ----------------------------------------------------------------------------------- el servidor (la aplicación)

#[derive(Deserialize)]
struct Request {
    token: String,
    tool: String,
    #[serde(default)]
    args: Value,
}

fn reply(ok: bool, key: &str, value: Value) -> String {
    let mut object = serde_json::Map::new();
    object.insert("ok".into(), Value::Bool(ok));
    object.insert(key.into(), value);
    format!("{}\n", Value::Object(object))
}

fn refuse(reason: &str) -> String {
    reply(false, "reason", Value::String(reason.into()))
}

/// Atiende UNA conexión: valida el testigo y la herramienta, la resuelve y contesta una línea.
pub async fn serve_connection<S>(stream: S, bridge: &Arc<Bridge>, hooks: &Hooks)
where
    S: AsyncRead + AsyncWrite + Unpin,
{
    let (read, mut write) = tokio::io::split(stream);
    let mut reader = BufReader::new(read.take(MAX_REQUEST_BYTES));
    let mut line = String::new();
    let answer = match tokio::time::timeout(Duration::from_secs(2), reader.read_line(&mut line)).await {
        Ok(Ok(n)) if n > 0 => decide(&line, bridge, hooks).await,
        _ => refuse("bad-request"),
    };
    let _ = write.write_all(answer.as_bytes()).await;
    let _ = write.shutdown().await;
}

async fn decide(line: &str, bridge: &Arc<Bridge>, hooks: &Hooks) -> String {
    let Ok(request) = serde_json::from_str::<Request>(line.trim()) else {
        return refuse("bad-request");
    };
    // Primero el testigo: sin él no se revela nada, ni siquiera qué herramientas existen.
    if !constant_time_eq(&request.token, bridge.token()) {
        return refuse("bad-token");
    }
    let (tool, args) = match validate(&request.tool, &request.args) {
        Ok(valid) => valid,
        Err(reason) => return refuse(&format!("bad-args: {reason}")),
    };
    (hooks.on_agent)();
    let (wait, pending) = match tool.kind {
        Kind::Ui => (UI_TIMEOUT, (hooks.ask)(tool.name.to_string(), args)),
        Kind::Check => (CHECK_TIMEOUT, (hooks.check)(tool.name.to_string(), args)),
        // REQ-37: lo que no compila no llega a la ventana; el agente recibe el motivo y los diagnósticos.
        Kind::CheckThenUi => {
            let checked = match tokio::time::timeout(CHECK_TIMEOUT, (hooks.check)(tool.name.to_string(), args.clone())).await {
                Ok(Ok(value)) => value,
                Ok(Err(message)) => return refuse(&format!("failed: {message}")),
                Err(_) => return refuse("timeout"),
            };
            if checked.get("ok").and_then(Value::as_bool) != Some(true) {
                let mut answer = checked;
                answer["abierto"] = Value::Bool(false);
                return reply(true, "result", answer);
            }
            (UI_TIMEOUT, (hooks.ask)(tool.name.to_string(), args))
        }
    };
    let answer = match tokio::time::timeout(wait, pending).await {
        Ok(Ok(value)) => reply(true, "result", value),
        Ok(Err(message)) => refuse(&format!("failed: {message}")),
        Err(_) => refuse("timeout"),
    };
    if answer.len() > MAX_REPLY_BYTES {
        return refuse("reply-too-large");
    }
    answer
}

// ----------------------------------------------------------------------------------- el canal del sistema

/// Límite de `sun_path` en macOS (104 bytes, con el cero final) y Linux (108): se queda por debajo del menor.
const MAX_SOCKET_PATH: usize = 100;

/// Un nombre de canal que nadie puede adivinar ni reutilizar entre ejecuciones.
pub fn new_endpoint(data_dir: &Path) -> Result<String, String> {
    let suffix = Bridge::random_token()?[..16].to_string();
    if cfg!(windows) {
        Ok(format!(r"\\.\pipe\dbv-rust-course-mcp-{suffix}"))
    } else {
        let path = data_dir.join("mcp").join(format!("{suffix}.sock")).to_string_lossy().into_owned();
        if path.len() > MAX_SOCKET_PATH {
            return Err(format!("la ruta del canal ({} bytes) supera el límite del sistema para sockets de Unix", path.len()));
        }
        Ok(path)
    }
}

/// `true` si el canal es el del sistema local (tubería con nombre o socket de Unix), nunca una dirección de red.
pub fn is_local_endpoint(endpoint: &str) -> bool {
    endpoint.starts_with(r"\\.\pipe\") || (endpoint.ends_with(".sock") && !endpoint.contains("://"))
}

#[derive(Serialize, Deserialize, Debug, PartialEq)]
pub struct Discovery {
    pub endpoint: String,
    pub token: String,
}

fn discovery_path(data_dir: &Path) -> PathBuf {
    data_dir.join("mcp").join("bridge.json")
}

/// Crea el directorio del canal con permisos solo del usuario donde el sistema los admite.
fn private_dir(dir: &Path) -> std::io::Result<()> {
    std::fs::create_dir_all(dir)?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        std::fs::set_permissions(dir, std::fs::Permissions::from_mode(0o700))?;
    }
    Ok(())
}

pub fn write_discovery(data_dir: &Path, discovery: &Discovery) -> std::io::Result<()> {
    private_dir(&data_dir.join("mcp"))?;
    let mut options = std::fs::OpenOptions::new();
    options.write(true).create(true).truncate(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        options.mode(0o600);
    }
    use std::io::Write;
    options.open(discovery_path(data_dir))?.write_all(serde_json::to_string(discovery)?.as_bytes())
}

pub fn read_discovery(data_dir: &Path) -> Option<Discovery> {
    serde_json::from_slice(&std::fs::read(discovery_path(data_dir)).ok()?).ok()
}

pub fn remove_discovery(data_dir: &Path) {
    let _ = std::fs::remove_file(discovery_path(data_dir));
}

/// Escucha en el canal del sistema hasta que la aplicación se cierra. Devuelve error si no puede crearlo.
#[cfg(windows)]
pub async fn listen(endpoint: String, bridge: Arc<Bridge>, hooks: Arc<Hooks>) -> std::io::Result<()> {
    use tokio::net::windows::named_pipe::ServerOptions;
    let mut server = ServerOptions::new().first_pipe_instance(true).reject_remote_clients(true).create(&endpoint)?;
    bridge.listening.store(true, Ordering::Relaxed);
    loop {
        server.connect().await?;
        let connected = server;
        server = ServerOptions::new().reject_remote_clients(true).create(&endpoint)?;
        let (bridge, hooks) = (bridge.clone(), hooks.clone());
        tokio::spawn(async move { serve_connection(connected, &bridge, &hooks).await });
    }
}

#[cfg(unix)]
pub async fn listen(endpoint: String, bridge: Arc<Bridge>, hooks: Arc<Hooks>) -> std::io::Result<()> {
    use std::os::unix::fs::PermissionsExt;
    if let Some(parent) = Path::new(&endpoint).parent() {
        private_dir(parent)?;
    }
    let _ = std::fs::remove_file(&endpoint);
    let listener = tokio::net::UnixListener::bind(&endpoint)?;
    std::fs::set_permissions(&endpoint, std::fs::Permissions::from_mode(0o600))?;
    bridge.listening.store(true, Ordering::Relaxed);
    loop {
        let (stream, _) = listener.accept().await?;
        let (bridge, hooks) = (bridge.clone(), hooks.clone());
        tokio::spawn(async move { serve_connection(stream, &bridge, &hooks).await });
    }
}

// ----------------------------------------------------------------------------------- el cliente (servidor MCP)

/// Una línea de petición y una de respuesta sobre cualquier flujo (bloqueante: el servidor MCP no usa `async`).
pub fn exchange<S>(mut stream: S, token: &str, tool: &str, args: &Value) -> Result<Value, String>
where
    S: std::io::Read + std::io::Write,
{
    use std::io::BufRead;
    let request = json!({ "token": token, "tool": tool, "args": args });
    stream.write_all(format!("{request}\n").as_bytes()).map_err(|e| e.to_string())?;
    let mut answer = String::new();
    std::io::BufReader::new(stream.take(MAX_REPLY_BYTES as u64 + 4096)).read_line(&mut answer).map_err(|e| e.to_string())?;
    let value: Value = serde_json::from_str(answer.trim()).map_err(|e| e.to_string())?;
    if value["ok"] == Value::Bool(true) {
        Ok(value["result"].clone())
    } else {
        Err(value["reason"].as_str().unwrap_or("desconocido").to_string())
    }
}

fn connect(endpoint: &str) -> Result<Box<dyn ReadWrite>, String> {
    if !is_local_endpoint(endpoint) {
        return Err("el canal no es local".into());
    }
    #[cfg(unix)]
    {
        let stream = std::os::unix::net::UnixStream::connect(endpoint).map_err(|e| e.to_string())?;
        Ok(Box::new(stream))
    }
    #[cfg(windows)]
    {
        let pipe = std::fs::OpenOptions::new().read(true).write(true).open(endpoint).map_err(|e| e.to_string())?;
        Ok(Box::new(pipe))
    }
}

pub trait ReadWrite: std::io::Read + std::io::Write + Send {}
impl<T: std::io::Read + std::io::Write + Send> ReadWrite for T {}

/// Llama a una herramienta de la aplicación desde el servidor MCP. Con la aplicación cerrada devuelve un error claro.
pub fn call(data_dir: &Path, tool: &str, args: &Value) -> Result<Value, String> {
    let Some(discovery) = read_discovery(data_dir) else {
        return Err("la aplicación no está abierta".into());
    };
    let (tool, args) = (tool.to_string(), args.clone());
    let (tx, rx) = std::sync::mpsc::channel();
    // Un hilo aparte para poder poner un límite de espera también en Windows (una tubería no tiene `set_read_timeout`).
    std::thread::spawn(move || {
        let outcome = connect(&discovery.endpoint).and_then(|stream| exchange(stream, &discovery.token, &tool, &args));
        let _ = tx.send(outcome);
    });
    match rx.recv_timeout(CLIENT_TIMEOUT) {
        Ok(outcome) => outcome,
        Err(_) => Err("la aplicación no contestó a tiempo".into()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn hooks() -> Hooks {
        Hooks {
            ask: Box::new(|tool, args| Box::pin(async move { Ok(json!({ "via": "ventana", "tool": tool, "args": args })) })),
            check: Box::new(|tool, _| Box::pin(async move { Ok(json!({ "via": "rust", "tool": tool })) })),
            on_agent: Box::new(|| {}),
        }
    }

    async fn talk(bridge: &Arc<Bridge>, hooks: &Hooks, line: &str) -> Value {
        let (client, server) = tokio::io::duplex(1 << 20);
        let serving = serve_connection(server, bridge, hooks);
        let asking = async move {
            let (read, mut write) = tokio::io::split(client);
            write.write_all(format!("{line}\n").as_bytes()).await.unwrap();
            let mut answer = String::new();
            BufReader::new(read).read_line(&mut answer).await.unwrap();
            serde_json::from_str::<Value>(answer.trim()).unwrap()
        };
        tokio::join!(serving, asking).1
    }

    fn bridge() -> Arc<Bridge> {
        Arc::new(Bridge::new("secreto".into()))
    }

    #[tokio::test]
    async fn a_wrong_token_gets_nothing() {
        let answer = talk(&bridge(), &hooks(), r#"{"token":"otro","tool":"listar_capitulos","args":{}}"#).await;
        assert_eq!(answer, json!({ "ok": false, "reason": "bad-token" }));
    }

    #[tokio::test]
    async fn ui_tools_go_to_the_window_and_check_tools_stay_in_rust() {
        let ui = talk(&bridge(), &hooks(), r#"{"token":"secreto","tool":"abrir_capitulo","args":{"id":"ownership","x":1}}"#).await;
        assert_eq!(ui["result"], json!({ "via": "ventana", "tool": "abrir_capitulo", "args": { "id": "ownership" } }));
        let check = talk(&bridge(), &hooks(), r#"{"token":"secreto","tool":"compilar","args":{"codigo":"fn main(){}"}}"#).await;
        assert_eq!(check["result"]["via"], "rust");
    }

    #[tokio::test]
    async fn a_proposed_exercise_reaches_the_window_only_if_it_compiles() {
        let line = r#"{"token":"secreto","tool":"proponer_ejercicio","args":{"titulo":"Doble","enunciado":"Escribe doble.","inicial":"fn doble() {}","solucion":"fn doble() {}","tests":"mod tests {}"}}"#;
        let compiles = Hooks { check: Box::new(|_, _| Box::pin(async { Ok(json!({ "ok": true, "parte": null, "diagnostics": "" })) })), ..hooks() };
        let opened = talk(&bridge(), &compiles, line).await;
        assert_eq!(opened["result"]["via"], "ventana");
        assert_eq!(opened["result"]["args"]["titulo"], "Doble");
        let window_asked = Arc::new(AtomicBool::new(false));
        let flag = window_asked.clone();
        let broken = Hooks {
            check: Box::new(|_, _| Box::pin(async { Ok(json!({ "ok": false, "parte": "solucion", "diagnostics": "error[E0308]: mismatched types" })) })),
            ask: Box::new(move |_, _| {
                flag.store(true, Ordering::SeqCst);
                Box::pin(async { Ok(json!({})) })
            }),
            ..hooks()
        };
        let refused = talk(&bridge(), &broken, line).await;
        assert_eq!(refused["result"]["abierto"], false);
        assert_eq!(refused["result"]["parte"], "solucion");
        assert!(refused["result"]["diagnostics"].as_str().unwrap().contains("E0308"));
        assert!(!window_asked.load(Ordering::SeqCst), "lo que no compila no llega al alumno");
    }

    #[tokio::test]
    async fn the_app_revalidates_what_the_server_sends() {
        for line in [
            r#"{"token":"secreto","tool":"ejecutar","args":{}}"#,
            r#"{"token":"secreto","tool":"abrir_capitulo","args":{"id":"../../etc"}}"#,
            r#"{"token":"secreto","tool":"compilar","args":{}}"#,
            "esto no es json",
        ] {
            let answer = talk(&bridge(), &hooks(), line).await;
            assert_eq!(answer["ok"], json!(false), "{line}");
        }
    }

    #[tokio::test]
    async fn a_window_that_never_answers_ends_in_a_timeout_not_a_hang() {
        let slow = Hooks { ask: Box::new(|_, _| Box::pin(async { Err("la ventana no responde".into()) })), ..hooks() };
        let answer = talk(&bridge(), &slow, r#"{"token":"secreto","tool":"listar_capitulos","args":{}}"#).await;
        assert_eq!(answer["ok"], json!(false));
        assert!(answer["reason"].as_str().unwrap().starts_with("failed:"));
    }

    #[test]
    fn replies_from_the_window_reach_the_pending_question_once() {
        let bridge = bridge();
        let (id, mut rx, _guard) = bridge.register();
        assert!(bridge.resolve(id, json!({ "ok": true })));
        assert!(!bridge.resolve(id, json!({ "ok": true })), "una segunda respuesta ya no se espera");
        assert_eq!(rx.try_recv().unwrap(), json!({ "ok": true }));
        assert!(!bridge.resolve(9999, Value::Null));
    }

    #[test]
    fn tokens_are_random_and_long() {
        let (a, b) = (Bridge::random_token().unwrap(), Bridge::random_token().unwrap());
        assert_eq!(a.len(), 64);
        assert_ne!(a, b);
    }

    #[test]
    fn only_local_endpoints_are_accepted() {
        assert!(is_local_endpoint("/Users/x/mcp/0123.sock"));
        assert!(is_local_endpoint(r"\\.\pipe\dbv-rust-course-mcp-0123"));
        assert!(!is_local_endpoint("tcp://127.0.0.1:9000"));
        assert!(!is_local_endpoint("127.0.0.1:9000"));
        assert!(!is_local_endpoint("http://x.sock"));
    }

    #[cfg(unix)]
    #[tokio::test]
    async fn the_real_socket_works_end_to_end_and_is_private() {
        use std::os::unix::fs::PermissionsExt;
        let dir = tempfile::tempdir().unwrap();
        let endpoint = new_endpoint(dir.path()).unwrap();
        let bridge = bridge();
        let hooks = Arc::new(hooks());
        write_discovery(dir.path(), &Discovery { endpoint: endpoint.clone(), token: "secreto".into() }).unwrap();
        tokio::spawn(listen(endpoint.clone(), bridge.clone(), hooks));
        while !bridge.is_listening() {
            tokio::time::sleep(Duration::from_millis(10)).await;
        }
        let mode = |p: &Path| std::fs::metadata(p).unwrap().permissions().mode() & 0o777;
        assert_eq!(mode(Path::new(&endpoint)), 0o600);
        assert_eq!(mode(&dir.path().join("mcp")), 0o700);
        assert_eq!(mode(&dir.path().join("mcp").join("bridge.json")), 0o600);
        let data = dir.path().to_path_buf();
        let result = tokio::task::spawn_blocking(move || call(&data, "capitulo_abierto", &Value::Null)).await.unwrap().unwrap();
        assert_eq!(result["via"], "ventana");
        remove_discovery(dir.path());
        let data = dir.path().to_path_buf();
        let closed = tokio::task::spawn_blocking(move || call(&data, "capitulo_abierto", &Value::Null)).await.unwrap();
        assert_eq!(closed.unwrap_err(), "la aplicación no está abierta");
    }

    #[cfg(unix)]
    #[test]
    fn a_socket_path_too_long_for_the_system_is_reported() {
        let long = Path::new("/tmp").join("x".repeat(120));
        assert!(new_endpoint(&long).unwrap_err().contains("límite"));
        assert!(new_endpoint(Path::new("/tmp/d")).is_ok());
    }
}
