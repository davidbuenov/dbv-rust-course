#import "../estilos.typ": *

= Primeros pasos

En este primer capítulo configuraremos el entorno oficial de desarrollo de Rust, escribiremos y compilaremos nuestro primer programa directamente con `rustc` y conoceremos `cargo`, el gestor de proyectos, dependencias y compilación que usarás en prácticamente todo tu trabajo diario con Rust.

== Instalación con `rustup`

La forma recomendada de instalar Rust en macOS, Linux y Windows es mediante `rustup`, el gestor de cadenas de herramientas (*toolchains*) que permite instalar compiladores estables, actualizar versiones y gestionar objetivos de compilación cruzada.

En *macOS y Linux*, abre una terminal y ejecuta:

```bash
curl --proto '=https' --tlsv1.2 https://sh.rustup.rs -sSf | sh
```

En *Windows*, descarga `rustup-init.exe` desde #link("https://www.rust-lang.org/tools/install") e instala las *Build Tools for Visual Studio* cuando el instalador lo solicite (necesarias para el enlazador de C).

Una vez finalizada la instalación, verifica que `rustc` (compilador) y `cargo` (gestor de proyectos) estén disponibles:

```bash
rustc --version
cargo --version
```

Para mantener tu instalación siempre al día y acceder a la documentación oficial sin conexión (incluido el libro original y la biblioteca estándar):

```bash
rustup update          # Actualiza Rust a la última versión estable
rustup doc --book      # Abre The Rust Programming Language en el navegador
rustup doc --std       # Abre la documentación de la biblioteca estándar
```

#nota(titulo: "Sobre la Edición 2024")[
  Este curso utiliza *Rust Edition 2024* (disponible desde Rust 1.85 y posterior). Al crear proyectos con versiones modernas de `cargo new`, el archivo `Cargo.toml` incluirá automáticamente `edition = "2024"`. En el Apéndice E se detalla cómo funcionan las ediciones sin romper la compatibilidad entre crates.
]

== ¡Hola, mundo! con `rustc`

Antes de usar Cargo, conviene comprender qué hace el compilador por sí solo. Crea un archivo llamado `main.rs` con el siguiente contenido:

```rust
fn main() {
    println!("¡Hola, mundo desde Rust!");
}
```

Compílalo y ejecútalo desde la terminal:

```bash
rustc main.rs
./main          # En Windows: .\main.exe
```

Analicemos los elementos fundamentales de estas tres líneas:

- `fn main()`: define la función principal, que es siempre el primer código que se ejecuta en todo programa ejecutable de Rust. Los paréntesis `()` indican que no recibe parámetros y las llaves `{}` delimitan el cuerpo.
- `println!(...)`: la exclamación `!` indica que se trata de una *macro*, no de una función ordinaria. Las macros se expanden en tiempo de compilación y permiten, entre otras cosas, aceptar un número variable de argumentos y verificar las cadenas de formato al compilar.
- `;`: la mayoría de las líneas en Rust terminan en punto y coma para indicar que la sentencia ha concluido (veremos la diferencia clave entre sentencias y expresiones en el Capítulo 3).
- *Compilación adelantada (AOT):* `rustc` produce un binario nativo autónomo. Puedes enviar el ejecutable a otra máquina con el mismo sistema operativo y arquitectura sin que necesite tener Rust instalado.

== ¡Hola, Cargo!

Compilar a mano con `rustc` funciona para archivos sueltos, pero en proyectos reales con múltiples módulos y bibliotecas externas utilizamos *Cargo*. Crea tu primer proyecto con:

```bash
cargo new hola_cargo
cd hola_cargo
```

Cargo genera una estructura limpia y lista para control de versiones Git:

```text
hola_cargo/
├── Cargo.toml       # Manifiesto de configuración y dependencias
├── .gitignore       # Ignora el directorio target/
└── src/
    └── main.rs      # Código fuente principal
```

El archivo `Cargo.toml` (en formato TOML, *Tom's Obvious, Minimal Language*) tiene un aspecto similar a este:

```toml
[package]
name = "hola_cargo"
version = "0.1.0"
edition = "2024"

[dependencies]
```

Los comandos esenciales de Cargo que usarás constantemente son:

#table(
  columns: (auto, 1fr),
  table.header([Comando], [Descripción]),
  [`cargo check`], [Comprueba rápidamente que el código compila sin generar el ejecutable final. Es el comando más veloz durante el desarrollo.],
  [`cargo build`], [Compila el proyecto en modo depuración dentro de `target/debug/`.],
  [`cargo run`], [Compila (si hubo cambios) y ejecuta directamente el binario.],
  [`cargo build --release`], [Compila con todas las optimizaciones activadas en `target/release/`. Tarda más en compilar, pero produce binarios muy rápidos.],
  [`cargo test`], [Ejecuta todas las pruebas unitarias, de integración y de documentación.],
  [`cargo fmt` / `cargo clippy`], [Formatea el código según el estilo estándar y ejecuta análisis estático avanzado (*linter*).],
)

#consejo(titulo: "Usa cargo check constantemente")[
  Muchos desarrolladores de Rust ejecutan `cargo check` de forma iterativa mientras escriben código porque omite la generación de código máquina optimizado y valida tipos y *borrow checking* mucho más rápido que `cargo build`.
]

#quiz(titulo: "Autoevaluación · Capítulo 1")[
  + ¿Qué indica el símbolo `!` al final de `println!`?
  + ¿Cuál es la diferencia práctica entre `cargo build` y `cargo check`?
  + ¿Por qué el binario compilado con `cargo build --release` tarda más en compilarse pero se ejecuta mucho más rápido?
]
