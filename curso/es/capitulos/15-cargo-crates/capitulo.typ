#import "/comun/bloques.typ": *
#show: base

#capitulo("cargo", "Cargo y crates.io", numero: 15)

`cargo` es el gestor de proyectos de Rust: crea, compila, prueba, documenta y publica. Aquí aprendes lo imprescindible para trabajar con él y, sobre todo, para decidir qué dependencias aceptar, que es la parte del capítulo 5 que más evita problemas de seguridad.

#atribucion("rust-book", "capítulo 14, «More about Cargo and Crates.io»")

== Perfiles de compilación

#codigo("ca-c1", ejecutable: false, ```toml
[profile.dev]
opt-level = 0          # compila rápido, sin optimizar

[profile.release]
opt-level = 3          # optimiza al máximo
overflow-checks = true # opcional: mantiene la comprobación de desbordamiento
```)

Dos perfiles: `cargo build` usa `dev` y `cargo build --release` usa `release`. Una diferencia que importa: *por defecto, los desbordamientos de enteros solo detienen el programa en `dev`*; en `release` el número da la vuelta sin avisar (capítulo 5). Puedes cambiarlo con `overflow-checks = true`, o usar siempre `checked_*`.

#reto("ca-r1", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
fn main() {
    let a: u8 = 255;
    println!("{}", a.wrapping_add(1));
}
```,
  respuesta: (imprime: "0"),
  explicacion: "`wrapping_add` da la vuelta explícitamente: 255 + 1 = 256 = 0 en un `u8`. Es lo que ocurriría _sin avisar_ con `+` en `--release` si no se activan las comprobaciones.")

== Documentar y publicar

Los comentarios con tres barras (`///`) son documentación: `cargo doc` los convierte en una web, y los ejemplos que contienen se ejecutan como pruebas (_doctests_). Para publicar en crates.io hay que describir el paquete en `Cargo.toml` (nombre, versión, licencia).

#codigo("ca-c2", ejecutable: true, ````rust
/// Suma dos números.
///
/// # Ejemplos
///
/// ```
/// assert_eq!(sumar(2, 3), 5);
/// ```
fn sumar(a: i32, b: i32) -> i32 {
    a + b
}

fn main() {
    println!("{}", sumar(2, 3));
}
````)

La versión sigue el _versionado semántico_: `MAYOR.MENOR.PARCHE`. Un cambio de parche arregla fallos; uno menor añade sin romper; uno mayor puede romper la compatibilidad. En `Cargo.toml`, `serde = "1.0"` significa «cualquier 1.x compatible, desde 1.0.0».

#reto("ca-r2", "explicar", "Una IA añade a `Cargo.toml` la dependencia `fast-json-utils = \"0.3\"` que no conoces. ¿Qué compruebas antes de aceptarla?",
  explicacion: "Que existe en crates.io con ese nombre exacto (los modelos sugieren nombres inexistentes o mal referenciados: un 22 % en un estudio con seis modelos, aunque casi la mitad eran módulos reales de la biblioteca estándar usados como crates), quién la publica, descargas, fecha de la última versión, repositorio y licencia; si la necesita de verdad o la biblioteca estándar ya lo hace; y qué ejecuta al compilar (`build.rs`, macros procedurales). Después `cargo audit` y `cargo deny`. Si no puedes verificarla, se rechaza.")

== Espacios de trabajo y herramientas

Un _workspace_ agrupa varios paquetes que comparten `Cargo.lock` y la carpeta `target`. `cargo install nombre` instala binarios de crates.io: tratarlos como cualquier dependencia (la instalación compila código que se ejecutará en tu máquina). Las herramientas que usarás con IA son `cargo fmt`, `cargo clippy`, `cargo test`, `cargo audit` y `cargo deny`.

#reto("ca-r3", "arreglar", "`compatible` debe decir si una versión `1.4.2` es compatible con un requisito `^1.2` según el versionado semántico (misma versión mayor y menor igual o mayor). Hoy compara mal.")

#ejercicio("ca-e1", "Leer una versión",
  enunciado: "Completa `version(&str) -> Option<(u32, u32, u32)>` para textos como `\"1.4.2\"`. `None` si no tiene exactamente tres números.",
  pistas: ("`split('.')` y comprobar que hay tres partes.",))

#ejercicio("ca-e2", "Leer una dependencia",
  enunciado: "Completa `dependencia(&str) -> Option<(String, String)>` para líneas de `Cargo.toml` como `serde = \"1.0\"`: devuelve (nombre, versión) sin las comillas. `None` si la línea no tiene ese formato.",
  pistas: ("`split_once('=')` y `trim_matches('\"')`.",))

#ejercicio("ca-e3", "¿Es compatible?",
  enunciado: "Completa `compatible(instalada: (u32, u32, u32), requisito: (u32, u32)) -> bool`: misma versión mayor y menor igual o superior al requisito.",
  pistas: ("Compara por separado la mayor y la menor.",))
