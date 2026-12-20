#import "../estilos.typ": *

= Pruebas automatizadas

El sistema de tipos de Rust previene multitud de errores de memoria y concurrencia, pero no puede verificar que tu lógica de negocio calcule lo que pretendes. Para eso Rust incorpora un marco de pruebas nativo de primera clase integrado directamente en el lenguaje y en Cargo.

== Cómo escribir pruebas (`#[test]`)

Una prueba es una función anotada con el atributo `#[test]`. Dentro de ella usamos macros de aserción (`assert!`, `assert_eq!`, `assert_ne!`), verificamos pánicos esperados con `#[should_panic]` o devolvemos `Result<(), String>` para emplear `?`:

```rust
pub fn sumar(a: i32, b: i32) -> i32 {
    a + b
}

pub fn dividir(a: f64, b: f64) -> f64 {
    if b == 0.0 {
        panic!("División por cero no permitida");
    }
    a / b
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn suma_basica() {
        assert_eq!(sumar(2, 3), 5);
        assert_ne!(sumar(2, 2), 5);
    }

    #[test]
    #[should_panic(expected = "División por cero")]
    fn dividir_por_cero_falla() {
        dividir(10.0, 0.0);
    }

    #[test]
    fn prueba_con_result() -> Result<(), String> {
        if sumar(2, 2) == 4 {
            Ok(())
        } else {
            Err(String::from("2 + 2 debería ser 4"))
        }
    }
}
```

#nota(titulo: "Requisitos de assert_eq! y mensajes personalizados")[
  Los tipos comparados con `assert_eq!` y `assert_ne!` deben implementar `PartialEq` y `Debug` (fácilmente derivables con `#[derive(Debug, PartialEq)]`). Además, puedes añadir un mensaje de fallo con formato como argumento extra: `assert!(resultado.contains("Ana"), "No se encontró el nombre en: {resultado}");`.
]

== Controlar cómo se ejecutan las pruebas

Por defecto `cargo test` compila en modo pruebas y ejecuta todas las pruebas *en paralelo* usando múltiples hilos, capturando la salida estándar (`println!`) de las pruebas que pasan. Puedes personalizar su comportamiento pasando argumentos tras `--`:

#table(
  columns: (auto, 1fr),
  table.header([Comando], [Comportamiento]),
  [`cargo test`], [Ejecuta todas las pruebas unitarias, de integración y *doctests*.],
  [`cargo test suma`], [Filtra y ejecuta solo las pruebas cuyo nombre contenga `suma`.],
  [`cargo test -- --test-threads=1`], [Ejecuta las pruebas secuencialmente (útil si comparten archivos temporales).],
  [`cargo test -- --show-output`], [Muestra la salida de `println!` incluso en pruebas exitosas.],
  [`cargo test -- --ignored`], [Ejecuta únicamente las pruebas costosas marcadas con `#[ignore]`.],
  [`cargo test --test integracion_cli`], [Ejecuta solo el archivo `tests/integracion_cli.rs`.],
)

== Organización: pruebas unitarias frente a pruebas de integración

- *Pruebas unitarias:* viven dentro del mismo archivo `src/*.rs` que el código bajo prueba, agrupadas en `#[cfg(test)] mod tests { ... }`. El atributo `#[cfg(test)]` asegura que no se compilan en `cargo build` ni inflan el binario final. Al ser un submódulo hijo, *pueden probar funciones privadas*.
- *Pruebas de integración:* viven en el directorio `tests/` en la raíz del proyecto (al lado de `src/`). Cada archivo `tests/*.rs` se compila como un *crate externo independiente*, por lo que *solo pueden usar la API pública* (`pub`) de tu crate de librería (`src/lib.rs`). Para compartir utilidades auxiliares sin que Cargo las trate como pruebas, colócalas en `tests/common/mod.rs`.

#consejo(titulo: "Mantén src/main.rs delgado y prueba src/lib.rs")[
  Si un paquete es únicamente binario (`src/main.rs` sin `src/lib.rs`), los archivos de `tests/` no pueden importarlo. Por eso es buena práctica mover toda la lógica real a `src/lib.rs` y dejar `src/main.rs` como un pequeño envoltorio, tal como haremos en el proyecto `minigrep` del próximo capítulo.
]

#quiz(titulo: "Autoevaluación · Capítulo 11")[
  + ¿Por qué el atributo `#[cfg(test)]` en `mod tests` es importante para el rendimiento y el tamaño del binario de producción?
  + ¿Por qué una prueba unitaria puede llamar a una función privada `fn helper()`, pero una prueba en `tests/integracion.rs` no?
  + ¿Para qué sirve `expected = "..."` en `#[should_panic(expected = "...")]`?
]
