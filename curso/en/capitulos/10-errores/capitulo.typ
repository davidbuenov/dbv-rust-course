#import "/comun/bloques.typ": *
#show: base

#capitulo("errores", "Error handling", numero: 10)

Rust splits failures into two classes: _unrecoverable_ ones, which stop the program with a `panic!`, and _recoverable_ ones, which are returned as a `Result<T, E>`. This chapter is the heart of chapter 5: almost everything you should review in AI code ends up here.

#atribucion("rust-book", "capítulo 9, «Error Handling»")

== `panic!`: when there is no fix

#codigo("er-c1", ejecutable: false, ```rust
fn main() {
    let v = vec![1, 2, 3];
    println!("{}", v[99]); // panic: index out of range
}
```)

A `panic` unwinds the stack and ends the program (or the thread). It is appropriate for a _programmer error_ (a broken invariant) and in tests. It is not appropriate for something that can happen with real inputs: a file that does not exist, a text that is not a number.

== `Result<T, E>`

#codigo("er-c2", ejecutable: true, ```rust
use std::num::ParseIntError;

fn sumar_textos(a: &str, b: &str) -> Result<i32, ParseIntError> {
    let x: i32 = a.trim().parse()?;
    let y: i32 = b.trim().parse()?;
    Ok(x + y)
}

fn main() {
    println!("{:?}", sumar_textos("2", " 5 "));
    println!("{:?}", sumar_textos("2", "cinco"));
}
```)

The `?` operator does two things: if the `Result` is `Ok`, it extracts the value; if it is `Err`, it _returns from the function_ with that error (converted to the function's error type). It can only be used in functions that return `Result` or `Option`.

#reto("er-r1", "predecir", "What does this program print?",
  codigo: ```rust
fn leer(t: &str) -> Result<u8, String> {
    let n: u8 = t.parse().map_err(|_| String::from("no es número"))?;
    Ok(n)
}

fn main() {
    println!("{:?}", leer("300"));
}
```,
  respuesta: (imprime: "Err(\"no es número\")"),
  explicacion: "300 does not fit in a `u8`, so `parse` fails and `map_err` turns the error into the text. The program does not stop: it returns an `Err` that the caller must handle.",
  pistas: ("What is the maximum of a `u8`?",))

#dialogo(
  ("baby", "contento", [In Python I do not write `try`. If something fails, I will find out.]),
  ("rust", "serio", [You and the user will find out at the same time, with a forty-line stack trace.]),
  ("baby", "duda", [And how do I find out sooner in Rust?]),
  ("rust", [From the signature: if it returns `Result`, it can fail, and you cannot use the value without deciding what to do with the error. Even if what you decide is to pass it up with `?`.]),
)

#comparacion("er-k1", "Reading a file that does not exist", ```rust
use std::fs;

fn main() {
    match fs::read_to_string("missing.txt") {
        Ok(text) => println!("{text}"),
        Err(e) => println!("error: {:?}", e.kind()),
    }
}
```,
  salida: "error: NotFound\n",
  python: (```python
try:
    with open("missing.txt") as f:
        print(f.read())
except OSError as e:
    print("error:", type(e).__name__)
```, "error: FileNotFoundError\n"),
  javascript: (```javascript
const fs = require("node:fs");

try {
    console.log(fs.readFileSync("missing.txt", "utf8"));
} catch (e) {
    console.log("error:", e.code);
}
```, "error: ENOENT\n"),
  csharp: (```csharp
try
{
    Console.WriteLine(File.ReadAllText("missing.txt"));
}
catch (IOException e)
{
    Console.WriteLine($"error: {e.GetType().Name}");
}
```, "error: FileNotFoundException\n"),
  java: (```java
import java.io.IOException;
import java.nio.file.*;

public class Main {
    public static void main(String[] args) {
        try {
            System.out.println(Files.readString(Path.of("missing.txt")));
        } catch (IOException e) {
            System.out.println("error: " + e.getClass().getSimpleName());
        }
    }
}
```, "error: NoSuchFileException\n"),
  trampa: "In Rust the error is a return value: `read_to_string` returns `Result<String, io::Error>`, and you cannot use the text without deciding what to do if it fails. With exceptions, nothing at the call site warns you: if you forget the `try`, the program ends. Java forces you to declare some (`IOException`); Python, JavaScript and C#, none.")

== Your own errors

#codigo("er-c3", ejecutable: true, ```rust
use std::fmt;

#[derive(Debug)]
enum ErrorEdad {
    NoEsNumero(String),
    FueraDeRango(u32),
}

impl fmt::Display for ErrorEdad {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            ErrorEdad::NoEsNumero(t) => write!(f, "«{t}» no es un número"),
            ErrorEdad::FueraDeRango(n) => write!(f, "{n} está fuera de rango"),
        }
    }
}

fn edad(texto: &str) -> Result<u32, ErrorEdad> {
    let n: u32 = texto
        .trim()
        .parse()
        .map_err(|_| ErrorEdad::NoEsNumero(texto.to_string()))?;
    if n > 150 {
        return Err(ErrorEdad::FueraDeRango(n));
    }
    Ok(n)
}

fn main() {
    for t in ["42", "x", "200"] {
        match edad(t) {
            Ok(n) => println!("ok {n}"),
            Err(e) => println!("error: {e}"),
        }
    }
}
```)

An error `enum` lets the caller tell _what_ failed and react differently. To show them to a person you implement `Display`; for debugging, `Debug`.

#reto("er-r2", "senalar", "This program does not compile. On which line is the error? Write only the number.",
  codigo: ```rust
fn main() {
    let n: i32 = "12".parse()?;
    println!("{n}");
}
```,
  respuesta: (linea: 2),
  explicacion: "`?` is only valid in functions that return `Result` or `Option`, and `main` here returns `()`. You can change the signature to `fn main() -> Result<(), std::num::ParseIntError>`.",
  pistas: ("What type does `main` return here?",))

== `unwrap` or `?`? Decision rules

- In tests and minimal examples, `unwrap`/`expect` are acceptable: if it fails, you want the test to fail.
- If the value _cannot_ be `Err` for a reason the compiler does not see, `expect("reason")` documents the reason.
- Anywhere else, propagate with `?` and decide in a single place what to do with the error.

#reto("er-r3", "explicar", "An AI hands you a function `cargar_configuracion()` that uses `.unwrap()` when reading the file and when parsing the content. Explain why it is a problem even though “it works on my machine”, and how you would rewrite it.",
  explicacion: "In another environment (missing file, permissions, malformed content) the program stops with an unhelpful message. It is better to return `Result<Configuracion, ErrorConfig>` with an error that tells “could not be read” from “invalid format”, propagate it with `?` and handle it in `main`, where a clear message can be shown to the person. It is the `CWE-252` case from the cryptographic study we saw in chapter 5.")

#reto("er-r4", "arreglar", "`primero_mayor` uses `unwrap` and crashes with an empty list or one without items greater than 10. Make it return `Option<i32>`.")

#ejercicio("er-e1", "Parsing a pair",
  enunciado: "Complete `parsear_par(&str) -> Result<(i32, i32), String>` for texts like `\"3,4\"`. Return an `Err` with a message if there is no comma or either side is not a number.",
  pistas: ("`split_once(',')` returns an `Option<(&str, &str)>`.", "`ok_or_else` and `map_err` convert to `Result<_, String>`."))

#ejercicio("er-e2", "An error of your own",
  enunciado: "Define `enum ErrorRaiz { Negativo, NoEntera }` and complete `raiz_entera(n: i32) -> Result<i32, ErrorRaiz>`: it returns the square root if `n` is a perfect square, `Negativo` if `n < 0` and `NoEntera` otherwise.",
  pistas: ("Try each candidate `r` with `r * r == n` until `r * r > n`.", "Watch out for overflows: use `i64` for the square."))

#ejercicio("er-e3", "Summing with `?`",
  enunciado: "Complete `sumar_lista(&[&str]) -> Result<i32, String>`: it adds all the texts as integers and stops with an `Err` at the first one that is not.",
  pistas: ("A loop with `?` inside.",))
