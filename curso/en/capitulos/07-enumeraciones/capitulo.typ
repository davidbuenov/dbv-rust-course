#import "/comun/bloques.typ": *
#show: base

#capitulo("enumeraciones", "Enums and pattern matching", numero: 7)

An enumeration (`enum`) says “this value is _one_ of these variants”, and each variant can carry different data. Together with `match`, which forces you to handle every case, it is the tool that prevents the most errors in Rust.

#atribucion("rust-book", "capítulo 6, «Enums and Pattern Matching»")

== Variants with data

#codigo("en-c1", ejecutable: true, ```rust
enum Mensaje {
    Salir,
    Mover { x: i32, y: i32 },
    Escribir(String),
    Color(u8, u8, u8),
}

fn describir(m: &Mensaje) -> String {
    match m {
        Mensaje::Salir => String::from("salir"),
        Mensaje::Mover { x, y } => format!("mover a ({x}, {y})"),
        Mensaje::Escribir(t) => format!("escribir «{t}»"),
        Mensaje::Color(r, g, b) => format!("color {r},{g},{b}"),
    }
}

fn main() {
    println!("{}", describir(&Mensaje::Mover { x: 1, y: 2 }));
    println!("{}", describir(&Mensaje::Escribir(String::from("hola"))));
}
```)

`match` is _exhaustive_: if you forget a variant, it does not compile. That turns “I added a new case” into a list of places that the compiler forces you to review.

#reto("en-r1", "predecir", "Does this program compile?",
  codigo: ```rust
enum Semaforo { Rojo, Amarillo, Verde }

fn main() {
    let s = Semaforo::Verde;
    let t = match s {
        Semaforo::Rojo => 0,
        Semaforo::Verde => 2,
    };
    println!("{t}");
}
```,
  respuesta: (compila: false),
  explicacion: "The `Amarillo` variant is missing. `match` has to cover every case (error E0004). A `_ =>` would cover it up, but then you would lose the warning when you add a new variant.",
  pistas: ("Count the variants and count the arms.",))

== `Option`: absence, in the type

Rust has no `null`. A value that may be missing is an `Option<T>`: either `Some(valor)` or `None`. You cannot use it as if it were a `T` without deciding what to do with `None`.

#codigo("en-c2", ejecutable: true, ```rust
fn primera_palabra(texto: &str) -> Option<&str> {
    texto.split_whitespace().next()
}

fn main() {
    println!("{:?}", primera_palabra("hola mundo"));
    println!("{:?}", primera_palabra("   "));

    if let Some(p) = primera_palabra("rust es genial") {
        println!("empieza por {p}");
    }
}
```)

`if let` is a one-case `match`: useful when you only care about `Some`. With `let ... else` you can exit early if there is no value.

#reto("en-r2", "predecir", "What does this program print?",
  codigo: ```rust
fn main() {
    let v = vec![10, 20, 30];
    let a = v.get(1).copied().unwrap_or(0);
    let b = v.get(9).copied().unwrap_or(0);
    println!("{}", a + b);
}
```,
  respuesta: (imprime: "20"),
  explicacion: "`get(1)` is `Some(&20)`, and `get(9)` is `None`, which is replaced by 0. `unwrap_or` is a safe `unwrap`: it gives a default value instead of stopping the program.",
  pistas: ("What does `get` return with an index out of range?",))

#dialogo(
  ("baby", "contento", [In Java, if I cannot find the user, I return `null` and that is it. The caller can deal with it.]),
  ("rust", "serio", [And the caller finds out when it blows up. Tony Hoare, who invented the null reference, called it his billion-dollar mistake.]),
  ("baby", "duda", [So what do I return here?]),
  ("rust", [An `Option`: `Some(user)` or `None`. The possible absence is in the type, and you cannot use the value without checking first.]),
)

#comparacion("en-k1", "A value that may be missing", ```rust
fn find(name: &str) -> Option<u32> {
    if name == "ana" { Some(30) } else { None }
}

fn main() {
    for n in ["ana", "luis"] {
        match find(n) {
            Some(age) => println!("{n}: {age}"),
            None => println!("{n}: unknown"),
        }
    }
}
```,
  salida: "ana: 30\nluis: unknown\n",
  python: (```python
def find(name):
    return 30 if name == "ana" else None


for n in ["ana", "luis"]:
    print(f"{n}: {find(n)}")
```, "ana: 30\nluis: None\n"),
  javascript: (```javascript
const ages = { ana: 30 };
for (const n of ["ana", "luis"]) {
    console.log(`${n}: ${ages[n]}`);
}
```, "ana: 30\nluis: undefined\n"),
  csharp: (```csharp
foreach (var n in new[] { "ana", "luis" })
{
    Console.WriteLine($"{n}: {Find(n)}");
}

static int? Find(string name) => name == "ana" ? 30 : null;
```, "ana: 30\nluis:\n"),
  java: (```java
import java.util.*;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> ages = Map.of("ana", 30);
        for (String n : new String[] { "ana", "luis" }) {
            System.out.println(n + ": " + ages.get(n));
        }
    }
}
```, "ana: 30\nluis: null\n"),
  trampa: "In Rust absence is part of the type: an `Option<u32>` is not a `u32`, and you cannot use it as one without a `match` or an `if let`. In the other languages, the missing value (`None`, `undefined`, `null`) goes unnoticed until something uses it; in C# it does not even show up when printed.")

== Finer patterns

#codigo("en-c3", ejecutable: true, ```rust
fn clasificar(n: i32) -> &'static str {
    match n {
        i32::MIN..=-1 => "negativo",
        0 => "cero",
        x if x % 2 == 0 => "par positivo",
        1 | 3 | 5 | 7 | 9 => "impar de una cifra",
        _ => "impar grande",
    }
}

fn main() {
    for n in [-4, 0, 6, 7, 11] {
        println!("{n}: {}", clasificar(n));
    }
}
```)

An arm can have ranges (`1..=5`), alternatives (`|`) and a _guard_ (`if ...`). Order matters: the first arm that matches wins.

#reto("en-r3", "senalar", "This program does not compile. On which line is the error? Write only the number.",
  codigo: ```rust
enum Forma { Circulo(f64), Cuadrado(f64) }

fn area(f: &Forma) -> f64 {
    match f {
        Forma::Circulo(r) => 3.14 * r * r,
        Forma::Cuadrado(l) => l * l,
        Forma::Triangulo(b, h) => b * h / 2.0,
    }
}

fn main() {
    println!("{}", area(&Forma::Cuadrado(2.0)));
}
```,
  respuesta: (linea: 7),
  explicacion: "`Forma` has no `Triangulo` variant. The error is in the arm that names it.",
  pistas: ("Compare the arms with the definition of the `enum`.",))

#reto("en-r4", "arreglar", "The function `dividir` returns `-1` when the division cannot be done: a magic value that anyone forgets to check. Change it so that it returns `Option<i32>`.")

#reto("en-r5", "explicar", "An AI hands you a `match` with `_ => {}` at the end on an `enum` of six variants. What do you look at, and why?",
  explicacion: "The wildcard switches off exhaustiveness: if a variant is added tomorrow, the compiler will not warn and it will be silently ignored. You have to check whether the variants that fall there really should be ignored, and if not, list them explicitly. It is the same kind of shortcut as `unwrap` (chapter 5): it makes the code compile, but removes a check.")

#ejercicio("en-e1", "A shape calculator",
  enunciado: "Define `Forma` with `Circulo(f64)` (radius), `Rectangulo(f64, f64)` and `Cuadrado(f64)` and complete `area(&Forma) -> f64`. Use 3.0 as the value of pi so that the tests are exact.",
  pistas: ("One arm per variant.", "The rectangle multiplies its two sides."))

#ejercicio("en-e2", "Coins",
  enunciado: "Complete `valor_en_centimos(&Moneda) -> u32` for `Moneda::{Uno, Cinco, Diez, Cincuenta, Euro}` (1, 5, 10, 50 and 100 cents).",
  pistas: ("An exhaustive `match` on `&Moneda`.",))

#ejercicio("en-e3", "The first even number",
  enunciado: "Complete `primer_par(&[i32]) -> Option<i32>`: the first even number in the list, or `None`.",
  pistas: ("`iter().find(...)` returns an `Option<&i32>`.", "`copied()` turns it into `Option<i32>`."))
