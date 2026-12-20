#import "../estilos.typ": *

= Proyecto práctico: Juego de adivinanza

La mejor forma de tomar contacto real con Rust es construir un programa completo desde el principio. En este capítulo implementaremos un clásico juego de consola: el programa genera un número secreto aleatorio entre 1 y 100, pide al jugador que introduzca intentos y le indica si se ha quedado corto o se ha pasado, hasta que acierta.

A través de este proyecto practicarás `let`, `mut`, referencias `&mut`, gestión de dependencias en `Cargo.toml`, manejo de `Result`, `match`, sombreado de variables (*shadowing*) y bucles `loop`.

== Creación del proyecto y primera lectura de teclado

Crea un nuevo proyecto con Cargo:

```bash
cargo new juego_adivinanza
cd juego_adivinanza
```

Empecemos pidiendo al usuario que escriba un número en `src/main.rs`:

```rust
use std::io;

fn main() {
    println!("¡Adivina el número!");
    println!("Por favor, introduce tu intento:");

    let mut intento = String::new();

    io::stdin()
        .read_line(&mut intento)
        .expect("No se pudo leer la línea");

    println!("Has escrito: {intento}");
}
```

Observa varios conceptos clave que aparecerán a lo largo de todo el curso:

- *Importación con `use std::io`:* incorpora el módulo de entrada/salida de la biblioteca estándar. Otros tipos muy habituales (como `String`, `Vec`, `Option` o `Result`) vienen disponibles automáticamente gracias al *preludio* (*prelude*) de Rust.
- *Mutabilidad explícita (`let mut`):* en Rust las variables son *inmutables por defecto*. Como vamos a rellenar `intento` con lo que teclee el usuario, debemos añadir `mut`.
- *Función asociada `String::new()`:* crea una cadena vacía y redimensionable almacenada en el *heap*.
- *Referencia mutable `&mut intento`:* permite que `read_line` modifique la cadena `intento` sin tomar posesión de ella ni copiar sus datos. Como las referencias también son inmutables por defecto, hay que escribir `&mut intento` y no `&intento`.
- *Manejo de `Result` con `.expect(...)`:* `read_line` devuelve un `io::Result<usize>`, una enumeración con dos variantes: `Ok(bytes_leidos)` o `Err(error)`. Si ignoras un `Result`, el compilador emite una advertencia obligándote a pensar en posibles fallos. Llamar a `.expect(...)` detiene el programa mostrando el mensaje si ocurre un `Err`.

== Generar un número secreto con un crate externo

La biblioteca estándar de Rust mantiene un núcleo compacto y delega la generación de números aleatorios en el crate oficial de la comunidad `rand`. Añádelo a `Cargo.toml`:

```toml
[package]
name = "juego_adivinanza"
version = "0.1.0"
edition = "2024"

[dependencies]
rand = "0.9.0"
```

Cuando ejecutes `cargo build`, Cargo descargará `rand` y sus dependencias transitivas desde #link("https://crates.io") y generará el archivo `Cargo.lock`, que fija exactamente las versiones usadas para garantizar compilaciones reproducibles.

#nota(titulo: "Versionado semántico y Cargo.lock")[
  Escribir `rand = "0.9.0"` en `Cargo.toml` es equivalente a `^0.9.0`: permite actualizaciones compatibles dentro de `0.9.x`, pero nunca saltará a `0.10.0` ni `1.0.0` sin tu permiso. Si deseas actualizar dentro de los rangos permitidos, usa `cargo update`. En proyectos ejecutables (binarios), `Cargo.lock` suele incluirse en Git.
]

== Comparar el intento y gestionar entradas inválidas

A continuación presentamos la versión completa y robusta del juego, que:
+ Genera el número secreto con `rand::random_range(1..=100)` (API moderna de `rand 0.9`; en `rand 0.8` se usaba `rand::thread_rng().gen_range(1..=100)`).
+ Repite la petición dentro de un `loop` infinito hasta que el jugador acierta.
+ Convierte la cadena leída a `u32` ignorando entradas no numéricas en lugar de abortar el programa.
+ Compara con `cmp` y `match` sobre `std::cmp::Ordering`.

```rust
use std::cmp::Ordering;
use std::io;

fn main() {
    println!("¡Adivina el número secreto (entre 1 y 100)!");

    let numero_secreto: u32 = rand::random_range(1..=100);
    let mut intentos: u32 = 0;

    loop {
        println!("Introduce tu intento:");

        let mut entrada = String::new();

        io::stdin()
            .read_line(&mut entrada)
            .expect("Error al leer la entrada estándar");

        // Shadowing: reutilizamos el nombre `intento` ya convertido a u32
        let intento: u32 = match entrada.trim().parse() {
            Ok(num) => num,
            Err(_) => {
                println!("Por favor, introduce un número entero válido.");
                continue;
            }
        };

        intentos += 1;

        match intento.cmp(&numero_secreto) {
            Ordering::Less => println!("Demasiado pequeño."),
            Ordering::Greater => println!("Demasiado grande."),
            Ordering::Equal => {
                println!("¡Has acertado en {intentos} intentos!");
                break;
            }
        }
    }
}
```

== Conceptos clave aprendidos en este proyecto

- *`entrada.trim().parse()`:* `read_line` incluye el salto de línea `\n` (o `\r\n` en Windows) al final. El método `.trim()` elimina espacios y saltos de línea, y `.parse()` convierte el texto en el tipo anotado en la variable de destino (`u32`).
- *`match` como manejo de errores elegante:* en lugar de usar `.expect()` y hacer que el programa falle si el usuario escribe `"hola"`, desestructuramos el `Result`. Si es `Ok(num)`, obtenemos el entero; si es `Err(_)`, el guion bajo `_` descarta cualquier error y `continue` salta a la siguiente iteración del bucle.
- *Expresión `match` exhaustiva:* el compilador verifica que cubramos los tres casos de `Ordering` (`Less`, `Greater`, `Equal`). Si olvidáramos uno, el programa ni siquiera compilaría.
- *Inferencia de tipos:* gracias a `intento.cmp(&numero_secreto)`, Rust sabe que ambos deben tener el mismo tipo entero; anotar explícitamente `u32` aporta claridad al lector y al compilador.

#ejercicio(titulo: "Mejoras propuestas al juego")[
  + Valida que el número introducido esté realmente dentro del rango `1..=100` y avisa al usuario si está fuera sin contar ese intento.
  + Añade un límite máximo de 7 intentos tras el cual el jugador pierde y se revela `numero_secreto`.
  + Permite al jugador escribir `"salir"` para abandonar la partida en cualquier momento.
]
