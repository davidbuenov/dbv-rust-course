#import "../estilos.typ": *

= Más sobre Cargo y Crates.io

Hasta ahora hemos usado Cargo para compilar, ejecutar y probar proyectos sencillos. En este capítulo exploramos las herramientas profesionales que Cargo proporciona para optimizar binarios, documentar librerías, gestionar proyectos multicrate (*Workspaces*) y publicar paquetes en Crates.io.

== Personalizar compilaciones con perfiles de lanzamiento

Cargo incluye dos perfiles principales: `dev` (usado por `cargo build`, optimización `opt-level = 0` para compilar rápido) y `release` (usado por `cargo build --release`, `opt-level = 3` para máxima velocidad). Puedes afinarlos en `Cargo.toml`:

```toml
[profile.dev]
opt-level = 1      # Ligeramente más rápido al ejecutar pruebas pesadas

[profile.release]
opt-level = 3
lto = "thin"       # Optimización en tiempo de enlazado (Link-Time Optimization)
codegen-units = 1  # Mayor optimización a cambio de compilación más lenta
```

== Comentarios de documentación y *Doctests*

Los comentarios de triple barra `///` documentan el elemento siguiente en Markdown, mientras que `//!` documenta el módulo o crate contenedor. Cargo genera un sitio web interactivo con `cargo doc --open` y además *compila y ejecuta automáticamente todos los ejemplos de código* al correr `cargo test`!

````rust
//! # Mi Calculadora
//!
//! Utilidades aritméticas documentadas y verificadas con doctests.

/// Suma uno al entero recibido.
///
/// # Ejemplos
///
/// ```
/// let resultado = mi_calculadora::sumar_uno(5);
/// assert_eq!(6, resultado);
/// ```
pub fn sumar_uno(x: i32) -> i32 {
    x + 1
}
````

Las secciones recomendadas en la documentación de librerías Rust son `# Examples`, `# Panics`, `# Errors` y `# Safety` (obligatoria para funciones `unsafe`).

== Publicar un crate en Crates.io

Para compartir tu librería en #link("https://crates.io"):
+ Completa los metadatos obligatorios en `Cargo.toml`: `name`, `version`, `description`, `license` (p. ej. `"MIT OR Apache-2.0"`), `repository` y `readme`.
+ Re-exporta los tipos principales en la raíz con `pub use` para ofrecer una API pública limpia.
+ Autentícate con `cargo login` usando un token de API y ejecuta `cargo publish`.
+ Recuerda que las publicaciones son *permanentes* para no romper proyectos dependientes; si detectas un error crítico en una versión, retírala para nuevos proyectos con `cargo yank --vers 1.0.1`.

== Cargo Workspaces (proyectos multicrate)

Cuando un sistema grande se divide en varios crates relacionados (por ejemplo, una librería de núcleo, un servidor HTTP y una herramienta CLI), un *Workspace* permite gestionarlos juntos compartiendo un único `Cargo.lock` y un único directorio `target/`:

```toml
# Cargo.toml en la raíz del workspace
[workspace]
resolver = "3"
members = [
    "nucleo",
    "servidor",
    "cli",
]
```

Con `cargo test --workspace` pruebas todos los crates a la vez, y con `cargo run -p cli` ejecutas un miembro concreto.

== Instalar binarios y extender Cargo

- `cargo install ripgrep`: descarga, compila e instala herramientas binarias escritas en Rust dentro de `$HOME/.cargo/bin`.
- *Comandos personalizados:* cualquier ejecutable en tu `PATH` llamado `cargo-algo` puede invocarse automáticamente como `cargo algo` (por ejemplo, `cargo watch`, `cargo expand`, `cargo audit` o `cargo nextest`).

#consejo(titulo: "Usa resolver = \"3\" en Workspaces con Rust 2024")[
  El resolutor de dependencias versión 3 (por defecto en `edition = "2024"`) tiene en cuenta la versión mínima soportada de Rust (*MSRV*, `rust-version`) al seleccionar versiones compatibles de dependencias.
]
