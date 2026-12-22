#import "/comun/bloques.typ": *
#show: base

#capitulo("pruebas", "Pruebas automatizadas", numero: 12)

Un test es código que comprueba que otro código hace lo que dice. Rust lo trae incluido: no necesitas bibliotecas para empezar. Este capítulo importa especialmente con IA: *un test que no comprueba nada pasa siempre*, y una IA puede escribir tests que dan la razón a su propio código.

#atribucion("rust-book", "capítulo 11, «Writing Automated Tests»")

== Anatomía de un test

#codigo("pr-c1", ejecutable: false, ```rust
pub fn sumar(a: i32, b: i32) -> i32 {
    a + b
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn suma_dos_positivos() {
        assert_eq!(sumar(2, 3), 5);
    }

    #[test]
    #[should_panic(expected = "overflow")]
    fn desborda() {
        let _ = i32::MAX + sumar(1, 0);
    }
}
```)

Un test es una función con `#[test]` que _falla si hace `panic`_. Las macros `assert!`, `assert_eq!` y `assert_ne!` hacen panic con un mensaje útil si la comprobación falla. `#[cfg(test)]` hace que el módulo solo se compile con `cargo test`. Los ejercicios de este curso funcionan exactamente así: la app compila tu código con `--test`.

#reto("pr-r1", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
fn main() {
    let r = std::panic::catch_unwind(|| {
        assert_eq!(2 + 2, 5, "las matemáticas ya no son lo que eran");
    });
    println!("{}", r.is_err());
}
```,
  respuesta: (imprime: "true"),
  explicacion: "`assert_eq!` hace panic cuando los valores difieren, y eso es justo lo que `#[test]` interpreta como fallo. `catch_unwind` captura ese panic (aquí lo usamos solo para verlo; el mensaje del panic sale por la salida de errores).")

#dialogo(
  ("baby", "contento", [¡Mis `assert` de Java pasan todos! Hasta el que estaba mal.]),
  ("rust", "contento", [Claro que pasan: en Java, `assert` no hace nada salvo que ejecutes con `-ea`. Es el test más optimista del mundo.]),
  ("baby", "susto", [¿¡Y llevo un año así!?]),
  ("rust", [En Rust, `assert!` y `assert_eq!` se comprueban siempre, también en `--release`. El único que desaparece es `debug_assert!`, y lo dice su nombre.]),
)

#comparacion("pr-k1", "Una comprobación que falla", ```rust
fn doble(x: i32) -> i32 {
    x * 2
}

fn main() {
    let r = std::panic::catch_unwind(|| assert_eq!(doble(2), 5));
    println!("{}", if r.is_err() { "falla" } else { "pasa" });
}
```,
  salida: "falla\n",
  python: (```python
def doble(x):
    return x * 2


try:
    assert doble(2) == 5
    print("pasa")
except AssertionError:
    print("falla")
```, "falla\n"),
  javascript: (```javascript
const doble = (x) => x * 2;
console.assert(doble(2) === 5);
console.log("pasa");
```, "pasa\n"),
  java: (```java
public class Main {
    static int doble(int x) {
        return x * 2;
    }

    public static void main(String[] args) {
        assert doble(2) == 5;
        System.out.println("pasa");
    }
}
```, "pasa\n"),
  trampa: "`assert_eq!` siempre comprueba, también compilado con `--release`; Rust imprime además los dos valores que no coinciden. En Java, `assert` no hace nada sin `-ea`; `console.assert` de JavaScript escribe un aviso y sigue; y `python -O` elimina los `assert` de Python.")

== Qué probar

- El caso normal (_camino feliz_).
- Los casos límite: vacío, uno, el máximo, el mínimo, cero.
- Los _errores_: ¿devuelve `Err` donde debe?
- Lo que se arregló una vez: cada bug corregido debería dejar un test que lo habría detectado.

#codigo("pr-c2", ejecutable: true, ```rust
fn dividir(a: i32, b: i32) -> Result<i32, String> {
    a.checked_div(b).ok_or_else(|| String::from("no se puede dividir"))
}

fn main() {
    assert_eq!(dividir(10, 2), Ok(5));
    assert!(dividir(1, 0).is_err());
    assert!(dividir(i32::MIN, -1).is_err());
    println!("todas las comprobaciones pasan");
}
```)

#reto("pr-r2", "explicar", "Una IA te entrega una función y tres tests, todos con valores positivos pequeños, que pasan. ¿Qué faltaría para fiarte?",
  explicacion: "Casos límite (cero, negativos, el máximo y el mínimo del tipo), casos de error, y entradas que no eligió el autor del código. Un conjunto de tests escrito por la misma IA que escribió la función tiende a comprobar lo que la función ya hace. Además, hay que mirar que los tests no hayan sido modificados para pasar.")

== Tests que no prueban nada

#reto("pr-r3", "explicar", "Este test pasa siempre, aunque `doble` esté mal. ¿Por qué? ¿Cómo lo escribirías?",
  codigo: ```rust
fn doble(n: i32) -> i32 { n + 2 }

#[test]
fn prueba_doble() {
    let r = doble(5);
    assert!(r == r);
}
```,
  explicacion: "`r == r` es verdadero sea cual sea `r`: compara el resultado consigo mismo, no con el valor esperado. Habría que escribir `assert_eq!(doble(5), 10)`, que sí falla con la versión `n + 2`.")

#reto("pr-r4", "arreglar", "`doble` tiene un fallo que los tests deberían detectar. Arréglalo.")

== Organizar las pruebas

Las pruebas _unitarias_ van en el mismo fichero (`#[cfg(test)] mod tests`), pueden probar funciones privadas, y se ejecutan con `cargo test`. Las _de integración_ viven en la carpeta `tests/` del paquete y usan solo la API pública, como lo haría un usuario. `cargo test nombre` ejecuta solo los tests que contienen ese texto.

#ejercicio("pr-e1", "El año bisiesto",
  enunciado: "Completa `es_bisiesto(u32) -> bool`: divisible entre 4, salvo los divisibles entre 100 que no lo sean entre 400.",
  pistas: ("2000 es bisiesto, 1900 no.",))

#ejercicio("pr-e2", "Pasar a mayúsculas la primera",
  enunciado: "Completa `capitalizar(&str) -> String`: la primera letra en mayúscula y el resto sin cambios. Cadena vacía → cadena vacía. Debe funcionar con letras no ASCII como `é`.",
  pistas: ("`chars()`, `next()` y `to_uppercase()`.", "`collect::<String>()` une los caracteres."))

#ejercicio("pr-e3", "Escribe tú la prueba",
  enunciado: "Completa `es_palindromo(&str) -> bool` ignorando mayúsculas y espacios.",
  pistas: ("Filtra con `is_alphanumeric()` y pasa a minúsculas.",))
