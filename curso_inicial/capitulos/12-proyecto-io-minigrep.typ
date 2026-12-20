#import "../estilos.typ": *

= Proyecto de E/S: Construyendo `minigrep`

En este capítulo consolidamos todo lo aprendido en los Módulos I–III construyendo una versión compacta y bien diseñada de la herramienta clásica de línea de comandos `grep`: *`minigrep`*. El programa buscará una cadena dentro de un archivo de texto, soportará búsquedas insensibles a mayúsculas mediante una variable de entorno, se desarrollará con *Test-Driven Development* (TDD) y separará limpiamente salida estándar (`stdout`) de errores (`stderr`).

== Arquitectura del proyecto

Crea el proyecto con `cargo new minigrep` y divide el código en dos archivos desde el inicio siguiendo las mejores prácticas de Rust:

- `src/main.rs`: recoge argumentos de línea de comandos, configura la ejecución, llama a `minigrep::run` e imprime errores en `stderr` con código de salida distinto de cero.
- `src/lib.rs`: contiene la estructura `Config`, la función `run`, la lógica de búsqueda (`buscar` y `buscar_sin_mayusculas`) y las pruebas unitarias.

== Implementación modular de `src/lib.rs` (con TDD)

Primero diseñamos las pruebas unitarias que definen el comportamiento exacto y luego implementamos las funciones mínimas para que pasen:

```rust
use std::env;
use std::error::Error;
use std::fs;

pub struct Config {
    pub consulta: String,
    pub ruta_archivo: String,
    pub ignorar_mayusculas: bool,
}

impl Config {
    pub fn build(args: &[String]) -> Result<Config, &'static str> {
        if args.len() < 3 {
            return Err("Argumentos insuficientes. Uso: minigrep <consulta> <archivo>");
        }

        let consulta = args[1].clone();
        let ruta_archivo = args[2].clone();
        // Si la variable de entorno IGNORE_CASE está definida, se activa
        let ignorar_mayusculas = env::var("IGNORE_CASE").is_ok();

        Ok(Config {
            consulta,
            ruta_archivo,
            ignorar_mayusculas,
        })
    }
}

pub fn run(config: Config) -> Result<(), Box<dyn Error>> {
    let contenido = fs::read_to_string(config.ruta_archivo)?;

    let resultados = if config.ignorar_mayusculas {
        buscar_sin_mayusculas(&config.consulta, &contenido)
    } else {
        buscar(&config.consulta, &contenido)
    };

    for linea in resultados {
        println!("{linea}");
    }

    Ok(())
}

/// Busca líneas que contengan `consulta` (sensible a mayúsculas).
/// El lifetime `'a` vincula las referencias devueltas con `contenido`, NO con `consulta`.
pub fn buscar<'a>(consulta: &str, contenido: &'a str) -> Vec<&'a str> {
    let mut resultados = Vec::new();
    for linea in contenido.lines() {
        if linea.contains(consulta) {
            resultados.push(linea);
        }
    }
    resultados
}

/// Busca líneas ignorando mayúsculas y minúsculas.
pub fn buscar_sin_mayusculas<'a>(consulta: &str, contenido: &'a str) -> Vec<&'a str> {
    let consulta = consulta.to_lowercase();
    let mut resultados = Vec::new();
    for linea in contenido.lines() {
        if linea.to_lowercase().contains(&consulta) {
            resultados.push(linea);
        }
    }
    resultados
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sensible_a_mayusculas() {
        let consulta = "duct";
        let contenido = "\
Rust:
seguro, rápido, productivo.
Elige los tres.
Duct tape.";
        assert_eq!(vec!["seguro, rápido, productivo."], buscar(consulta, contenido));
    }

    #[test]
    fn insensible_a_mayusculas() {
        let consulta = "rUsT";
        let contenido = "\
Rust:
seguro, rápido, productivo.
Confía en mí.";
        assert_eq!(vec!["Rust:"], buscar_sin_mayusculas(consulta, contenido));
    }
}
```

== Punto de entrada limpio en `src/main.rs` y uso de `stderr`

Al separar los mensajes de error en el flujo estándar de error (`eprintln!`), el usuario puede redirigir la salida útil a un archivo (`cargo run -- to poema.txt > salida.txt`) y seguir viendo en pantalla cualquier error de uso o lectura:

```rust
use std::env;
use std::process;

use minigrep::Config;

fn main() {
    let args: Vec<String> = env::args().collect();

    let config = Config::build(&args).unwrap_or_else(|err| {
        eprintln!("Error al analizar argumentos: {err}");
        process::exit(1);
    });

    if let Err(e) = minigrep::run(config) {
        eprintln!("Error de aplicación: {e}");
        process::exit(1);
    }
}
```

== Ejecución y pruebas

```bash
cargo test
cargo run -- productivo poema.txt
IGNORE_CASE=1 cargo run -- RUST poema.txt > coincidencias.txt
```

#nota(titulo: "Nota sobre el lifetime de buscar<'a>")[
  Fíjate en la firma `pub fn buscar<'a>(consulta: &str, contenido: &'a str) -> Vec<&'a str>`. Como los slices devueltos apuntan a líneas dentro de `contenido` (y nunca a `consulta`), solo anotamos `'a` en `contenido` y en el retorno. En el Capítulo 13 eliminaremos las copias `clone()` de `Config::build` y reescribiremos `buscar` de forma aún más declarativa usando *iteradores*.
]
