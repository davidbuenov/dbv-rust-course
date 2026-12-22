#import "/comun/bloques.typ": *
#show: base

#capitulo("pruebas", "Automated tests", numero: 12)

A test is code that checks that other code does what it says. Rust includes it: you need no libraries to start. This chapter matters especially with AI: *a test that checks nothing always passes*, and an AI can write tests that agree with its own code.

#atribucion("rust-book", "capítulo 11, «Writing Automated Tests»")

== Anatomy of a test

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

A test is a function with `#[test]` that _fails if it `panic`s_. The macros `assert!`, `assert_eq!` and `assert_ne!` panic with a useful message if the check fails. `#[cfg(test)]` makes the module compile only with `cargo test`. The exercises in this course work exactly like this: the app compiles your code with `--test`.

#reto("pr-r1", "predecir", "What does this program print?",
  codigo: ```rust
fn main() {
    let r = std::panic::catch_unwind(|| {
        assert_eq!(2 + 2, 5, "las matemáticas ya no son lo que eran");
    });
    println!("{}", r.is_err());
}
```,
  respuesta: (imprime: "true"),
  explicacion: "`assert_eq!` panics when the values differ, and that is exactly what `#[test]` interprets as a failure. `catch_unwind` catches that panic (here we use it just to see it; the panic message goes to the error output).")

#dialogo(
  ("baby", "contento", [All my Java `assert`s pass! Even the wrong one.]),
  ("rust", "contento", [Of course they pass: in Java, `assert` does nothing unless you run with `-ea`. It is the most optimistic test in the world.]),
  ("baby", "susto", [And I have been doing this for a year!?]),
  ("rust", [In Rust, `assert!` and `assert_eq!` are always checked, in `--release` too. The only one that disappears is `debug_assert!`, and its name says so.]),
)

#comparacion("pr-k1", "A check that fails", ```rust
fn double_it(x: i32) -> i32 {
    x * 2
}

fn main() {
    let r = std::panic::catch_unwind(|| assert_eq!(double_it(2), 5));
    println!("{}", if r.is_err() { "fails" } else { "passes" });
}
```,
  salida: "fails\n",
  python: (```python
def double_it(x):
    return x * 2


try:
    assert double_it(2) == 5
    print("passes")
except AssertionError:
    print("fails")
```, "fails\n"),
  javascript: (```javascript
const double_it = (x) => x * 2;
console.assert(double_it(2) === 5);
console.log("passes");
```, "passes\n"),
  java: (```java
public class Main {
    static int double_it(int x) {
        return x * 2;
    }

    public static void main(String[] args) {
        assert double_it(2) == 5;
        System.out.println("passes");
    }
}
```, "passes\n"),
  trampa: "`assert_eq!` always checks, also when built with `--release`; Rust also prints the two values that do not match. In Java, `assert` does nothing without `-ea`; JavaScript's `console.assert` writes a warning and carries on; and `python -O` removes Python's `assert`s.")

== What to test

- The normal case (_happy path_).
- The edge cases: empty, one, the maximum, the minimum, zero.
- The _errors_: does it return `Err` where it should?
- What was fixed once: every fixed bug should leave a test that would have caught it.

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

#reto("pr-r2", "explicar", "An AI hands you a function and three tests, all with small positive values, that pass. What would be missing for you to trust it?",
  explicacion: "Edge cases (zero, negatives, the maximum and minimum of the type), error cases, and inputs that the author of the code did not choose. A set of tests written by the same AI that wrote the function tends to check what the function already does. You also have to check that the tests have not been modified to pass.")

== Tests that test nothing

#reto("pr-r3", "explicar", "This test always passes, even if `doble` is wrong. Why? How would you write it?",
  codigo: ```rust
fn doble(n: i32) -> i32 { n + 2 }

#[test]
fn prueba_doble() {
    let r = doble(5);
    assert!(r == r);
}
```,
  explicacion: "`r == r` is true whatever `r` is: it compares the result with itself, not with the expected value. You would have to write `assert_eq!(doble(5), 10)`, which does fail with the `n + 2` version.")

#reto("pr-r4", "arreglar", "`doble` has a bug that the tests should detect. Fix it.")

== Organizing tests

_Unit_ tests go in the same file (`#[cfg(test)] mod tests`), can test private functions, and run with `cargo test`. _Integration_ tests live in the package's `tests/` folder and use only the public API, as a user would. `cargo test nombre` runs only the tests that contain that text.

#ejercicio("pr-e1", "The leap year",
  enunciado: "Complete `es_bisiesto(u32) -> bool`: divisible by 4, except those divisible by 100 that are not divisible by 400.",
  pistas: ("2000 is a leap year, 1900 is not.",))

#ejercicio("pr-e2", "Capitalizing the first letter",
  enunciado: "Complete `capitalizar(&str) -> String`: the first letter in uppercase and the rest unchanged. Empty string → empty string. It must work with non-ASCII letters like `é`.",
  pistas: ("`chars()`, `next()` and `to_uppercase()`.", "`collect::<String>()` joins the characters."))

#ejercicio("pr-e3", "Write the test yourself",
  enunciado: "Complete `es_palindromo(&str) -> bool` ignoring case and spaces.",
  pistas: ("Filter with `is_alphanumeric()` and convert to lowercase.",))
