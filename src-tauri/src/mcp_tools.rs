// =============================================================================
// dbv-rust-course — Herramientas MCP: catálogo y validación (REQ-29)
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Las herramientas que la app presta al agente de IA (servidor MCP, `mcp.rs`): nombre, quién las atiende, qué campos
// llevan y cómo se validan. `mcp.rs` las declara con las macros de `rmcp` (como `dbv-typst-editor`) y un test comprueba
// que ambas listas coinciden. Cada llamada se valida DOS veces, en el servidor MCP y otra vez en la aplicación, que no
// se fía de quien le habla por el canal local.
//
// Reglas (REQ-29):
//   · Ninguna herramienta ejecuta código: solo el alumno pulsa «Ejecutar».
//   · Ninguna recibe rutas. Los argumentos son identificadores (`[a-z0-9_-]`), texto corto o código con tope de tamaño.
//   · Lo que no está declarado se descarta: la llamada validada solo lleva los campos de la herramienta.
//
// @spec REQ-29, REQ-37, REQ-43

use serde_json::{Map, Value};

/// Tamaño máximo del código que el agente manda a mostrar o comprobar.
pub const MAX_CODE_BYTES: usize = 64 * 1024;
const MAX_ID_CHARS: usize = 64;

/// Quién atiende la herramienta.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Kind {
    /// La interfaz (visor, editor, progreso): la app le pregunta por el canal de eventos.
    Ui,
    /// Rust, sin tocar la interfaz: compila o pasa clippy, sin ejecutar el programa.
    Check,
    /// Primero Rust lo comprueba (sin ejecutar) y, solo si compila, la interfaz lo abre (REQ-37).
    CheckThenUi,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Field {
    /// Identificador de capítulo, reto o ejercicio.
    Id,
    /// Texto corto sin caracteres de control, hasta ese número de caracteres.
    Text(usize),
    /// Texto de varias líneas (saltos de línea y tabuladores; ningún otro carácter de control), hasta ese número de caracteres.
    Prose(usize),
    /// Como `Text`, pero se puede omitir o dejar vacío.
    OptText(usize),
    /// Código Rust.
    Code,
}

pub struct Tool {
    pub name: &'static str,
    pub kind: Kind,
    pub description: &'static str,
    /// (nombre, tipo, descripción). Todos son obligatorios salvo los `OptText`.
    pub fields: &'static [(&'static str, Field, &'static str)],
}

const ID: &str = "Identificador tal como lo devuelve `listar_capitulos`.";

pub const TOOLS: &[Tool] = &[
    Tool { name: "listar_capitulos", kind: Kind::Ui, fields: &[], description: "Lista los capítulos del curso (id, título, estado y si el alumno ya lo ha visitado)." },
    Tool { name: "buscar_en_curso", kind: Kind::Ui, fields: &[("consulta", Field::Text(200), "Palabras a buscar, p. ej. «préstamos de referencia mutable».")], description: "Busca en el texto de los capítulos y devuelve dónde se explica (capítulo, sección y un extracto). Úsala antes de abrir un capítulo si no sabes cuál es." },
    Tool { name: "abrir_capitulo", kind: Kind::Ui, fields: &[("id", Field::Id, ID)], description: "Abre un capítulo en el visor del alumno." },
    Tool { name: "abrir_glosario", kind: Kind::Ui, fields: &[("termino", Field::Text(100), "Término del glosario, p. ej. «ownership».")], description: "Abre el glosario del curso buscando ese término." },
    Tool { name: "abrir_ejercicio", kind: Kind::Ui, fields: &[("id", Field::Id, "Identificador del ejercicio.")], description: "Abre un ejercicio del curso: su capítulo y su código inicial en el editor." },
    Tool { name: "abrir_reto", kind: Kind::Ui, fields: &[("id", Field::Id, "Identificador del reto.")], description: "Abre el capítulo de un reto y lo deja a la vista." },
    Tool { name: "mostrar_en_editor", kind: Kind::Ui, fields: &[("titulo", Field::Text(120), "Título corto del programa."), ("codigo", Field::Code, "Programa Rust completo.")], description: "Muestra un programa en el editor del alumno. NO lo ejecuta. Si el alumno tiene cambios sin guardar, la app le pide permiso antes de sustituirlos. Comprueba antes con `compilar`." },
    Tool { name: "preparar_ejecucion", kind: Kind::Ui, fields: &[("titulo", Field::Text(120), "Título corto del programa."), ("codigo", Field::Code, "Programa Rust completo.")], description: "Como `mostrar_en_editor`, y además deja a la vista el botón «Ejecutar». NO ejecuta nada: solo el alumno pulsa el botón, después de revisar el código." },
    Tool { name: "estado_editor", kind: Kind::Ui, fields: &[], description: "Solo lectura: el código que hay en el editor y la salida de la última ejecución." },
    Tool { name: "capitulo_abierto", kind: Kind::Ui, fields: &[], description: "Solo lectura: el capítulo que el alumno tiene abierto." },
    Tool { name: "mi_progreso", kind: Kind::Ui, fields: &[], description: "Solo lectura: capítulos visitados y retos resueltos por el alumno." },
    Tool { name: "proponer_ejercicio", kind: Kind::CheckThenUi, fields: &[("titulo", Field::Text(120), "Título corto del ejercicio."), ("enunciado", Field::Prose(2000), "Qué tiene que hacer el alumno, en español, en pocas frases."), ("inicial", Field::Code, "Código con el que empieza el alumno (con `todo!()` donde tiene que escribir). Debe compilar junto con los tests."), ("solucion", Field::Code, "Una solución correcta: debe compilar junto con los tests y pasarlos."), ("tests", Field::Code, "Módulo `#[cfg(test)] mod tests { use super::*; ... }` con los tests que comprueban el ejercicio.")], description: "Propone un ejercicio extra al alumno. La app comprueba SIN ejecutar nada que la solución y el código inicial compilan con los tests; si no, devuelve los diagnósticos y el alumno no lo ve. Si compila, lo abre en el editor marcado «propuesto por la IA»: los tests solo corren cuando el alumno pulsa «Ejecutar». No cuenta en el progreso del curso." },
    Tool { name: "conocer_personajes", kind: Kind::Ui, fields: &[], description: "Quiénes son el Profesor Rust y Baby Rust, los dos personajes que viven en la esquina de la app, cómo es cada uno, qué animaciones pueden hacer y si el alumno los tiene visibles." },
    Tool { name: "animar_personaje", kind: Kind::Ui, fields: &[("quien", Field::Id, "`rust` (el Profesor Rust) o `baby` (Baby Rust)."), ("animacion", Field::Id, "Una animación de la lista de `conocer_personajes`, p. ej. `laugh_01`, `dance_02`, `clap`."), ("frase", Field::OptText(240), "Opcional: lo que dice el personaje en su bocadillo, con su personalidad, en el idioma del alumno.")], description: "Hace que el Profesor Rust o Baby Rust haga una animación y, si quieres, diga una frase corta en su bocadillo. Úsala con mesura, para dar vida a la explicación (celebrar, bromear), nunca en lugar de responder." },
    Tool { name: "compilar", kind: Kind::Check, fields: &[("codigo", Field::Code, "Programa Rust completo.")], description: "Comprueba que un programa compila (tipos y préstamos) SIN ejecutarlo ni generar binario. Devuelve los diagnósticos de rustc. Úsala para verificar un ejemplo antes de enseñarlo." },
    Tool { name: "revisar_con_clippy", kind: Kind::Check, fields: &[("codigo", Field::Code, "Programa Rust completo.")], description: "Pasa clippy sobre un programa SIN ejecutarlo. Devuelve los avisos de estilo y de posibles errores." },
];

pub fn find(name: &str) -> Option<&'static Tool> {
    TOOLS.iter().find(|tool| tool.name == name)
}

fn valid_id(text: &str) -> bool {
    !text.is_empty() && text.chars().count() <= MAX_ID_CHARS && text.chars().all(|c| matches!(c, 'a'..='z' | '0'..='9' | '_' | '-'))
}

fn valid_text(text: &str, max: usize) -> bool {
    let trimmed = text.trim();
    !trimmed.is_empty() && text.chars().count() <= max && !text.chars().any(char::is_control)
}

fn valid_prose(text: &str, max: usize) -> bool {
    !text.trim().is_empty() && text.chars().count() <= max && !text.chars().any(|c| c.is_control() && c != '\n' && c != '\t' && c != '\r')
}

fn valid_code(text: &str) -> bool {
    !text.trim().is_empty() && text.len() <= MAX_CODE_BYTES && !text.contains('\0')
}

/// Valida una llamada y devuelve la herramienta y sus argumentos limpios (solo los campos declarados).
pub fn validate(name: &str, args: &Value) -> Result<(&'static Tool, Value), String> {
    let Some(tool) = find(name) else {
        return Err(format!("herramienta desconocida: {name}"));
    };
    let empty = Map::new();
    let given = match args {
        Value::Object(map) => map,
        Value::Null if tool.fields.is_empty() => &empty,
        _ => return Err("los argumentos deben ser un objeto".into()),
    };
    let mut clean = Map::new();
    for (field, kind, _) in tool.fields {
        let given_text = given.get(*field).and_then(Value::as_str);
        if let Field::OptText(max) = kind {
            let text = given_text.unwrap_or_default();
            if !text.trim().is_empty() {
                if !valid_text(text, *max) {
                    return Err(format!("`{field}` no es válido (demasiado largo o con caracteres no admitidos)"));
                }
                clean.insert((*field).to_string(), Value::String(text.to_string()));
            }
            continue;
        }
        let Some(text) = given_text else {
            return Err(format!("falta `{field}` (texto)"));
        };
        let ok = match kind {
            Field::Id => valid_id(text),
            Field::Text(max) => valid_text(text, *max),
            Field::Prose(max) => valid_prose(text, *max),
            Field::OptText(_) => true, // tratado arriba
            Field::Code => valid_code(text),
        };
        if !ok {
            return Err(format!("`{field}` no es válido (vacío, demasiado largo o con caracteres no admitidos)"));
        }
        clean.insert((*field).to_string(), Value::String(text.to_string()));
    }
    Ok((tool, Value::Object(clean)))
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn no_tool_can_run_code_or_touch_files() {
        for tool in TOOLS {
            let name = tool.name;
            assert!(!name.contains("ejecutar") || name == "preparar_ejecucion", "{name}");
            assert!(tool.fields.iter().all(|(field, _, _)| !matches!(*field, "ruta" | "path" | "fichero" | "archivo")), "{name}");
        }
    }

    #[test]
    fn a_valid_call_keeps_only_declared_fields() {
        let (tool, clean) = validate("abrir_capitulo", &json!({ "id": "ownership", "extra": "x" })).unwrap();
        assert_eq!(tool.kind, Kind::Ui);
        assert_eq!(clean, json!({ "id": "ownership" }));
    }

    #[test]
    fn ids_cannot_carry_paths_or_odd_characters() {
        for id in ["../etc/passwd", "a/b", "Capitulo", "a b", "", "id;rm", "ñandú"] {
            assert!(validate("abrir_capitulo", &json!({ "id": id })).is_err(), "{id}");
        }
        assert!(validate("abrir_capitulo", &json!({ "id": "x".repeat(65) })).is_err());
    }

    #[test]
    fn text_and_code_are_bounded() {
        assert!(validate("buscar_en_curso", &json!({ "consulta": "préstamos" })).is_ok());
        assert!(validate("buscar_en_curso", &json!({ "consulta": "a\u{7}b" })).is_err());
        assert!(validate("buscar_en_curso", &json!({ "consulta": "x".repeat(201) })).is_err());
        assert!(validate("compilar", &json!({ "codigo": "fn main() {}" })).is_ok());
        assert!(validate("compilar", &json!({ "codigo": "x".repeat(MAX_CODE_BYTES + 1) })).is_err());
        assert!(validate("compilar", &json!({ "codigo": "fn main(){}\0" })).is_err());
    }

    #[test]
    fn a_proposed_exercise_takes_a_multiline_statement_but_no_other_control_characters() {
        let call = |enunciado: &str| validate("proponer_ejercicio", &json!({ "titulo": "Doble", "enunciado": enunciado, "inicial": "fn doble(x: i32) -> i32 { todo!() }", "solucion": "fn doble(x: i32) -> i32 { x * 2 }", "tests": "#[cfg(test)] mod tests {}" }));
        let (tool, clean) = call("Escribe `doble`.\nDevuelve el doble.").unwrap();
        assert_eq!(tool.kind, Kind::CheckThenUi);
        assert_eq!(clean.as_object().unwrap().len(), 5);
        assert!(call("a\u{1b}[31mrojo").is_err());
        assert!(call(&"x".repeat(2001)).is_err());
    }

    #[test]
    fn the_characters_phrase_is_optional_but_bounded() {
        let (_, clean) = validate("animar_personaje", &json!({ "quien": "baby", "animacion": "laugh_01" })).unwrap();
        assert_eq!(clean, json!({ "quien": "baby", "animacion": "laugh_01" }));
        let (_, clean) = validate("animar_personaje", &json!({ "quien": "rust", "animacion": "clap", "frase": "¡Bien hecho!" })).unwrap();
        assert_eq!(clean["frase"], "¡Bien hecho!");
        assert!(validate("animar_personaje", &json!({ "quien": "baby", "animacion": "laugh_01", "frase": "x".repeat(241) })).is_err());
        assert!(validate("animar_personaje", &json!({ "quien": "baby", "animacion": "laugh_01", "frase": "a\u{7}" })).is_err());
        assert!(validate("animar_personaje", &json!({ "quien": "Baby", "animacion": "laugh_01" })).is_err());
    }

    #[test]
    fn unknown_tools_and_bad_shapes_are_refused() {
        assert!(validate("ejecutar", &json!({})).is_err());
        assert!(validate("compilar", &json!("texto")).is_err());
        assert!(validate("compilar", &json!({ "codigo": 3 })).is_err());
        assert!(validate("listar_capitulos", &Value::Null).is_ok());
    }
}
