#import "/comun/bloques.typ": *
#show: base

#capitulo("patrones", "Patterns and pattern matching in depth", numero: 20)

Patterns are in more places than it seems: `match`, `if let`, `while let`, `for`, `let` and function parameters. This chapter gathers everything they can do and when a pattern _can fail_ (_refutable_) or not (_irrefutable_).

#atribucion("rust-book", "capítulo 19, «Patterns and Matching»")

== Where they are used

#codigo("pa-c1", ejecutable: true, ```rust
fn main() {
    // let with destructuring
    let (x, y) = (3, 4);

    // for with patterns
    for (i, letra) in "abc".chars().enumerate() {
        print!("{i}{letra} ");
    }
    println!();

    // while let: emptying a stack
    let mut pila = vec![1, 2, 3];
    while let Some(n) = pila.pop() {
        print!("{n} ");
    }
    println!();

    // function parameters
    fn distancia(&(x1, y1): &(i32, i32), &(x2, y2): &(i32, i32)) -> i32 {
        (x1 - x2).abs() + (y1 - y2).abs()
    }
    println!("{}", distancia(&(x, y), &(0, 0)));
}
```)

An _irrefutable_ pattern always matches (`let (x, y) = ...`); a _refutable_ one may not match (`Some(n)`). `let`, `for` and parameters require irrefutable ones. `if let` and `while let` accept refutable ones.

#reto("pa-r1", "predecir", "Does this program compile?",
  codigo: ```rust
fn main() {
    let v: Option<i32> = Some(3);
    let Some(n) = v;
    println!("{n}");
}
```,
  respuesta: (compila: false),
  explicacion: "`let` needs an irrefutable pattern and `Some(n)` may not match (if it were `None`). Solutions: `if let`, `let ... else { return }`, or `match`.",
  pistas: ("What happens if `v` is `None`?",))

#dialogo(
  ("baby", "contento", [I added `Amber` to the traffic light `enum`. Easy.]),
  ("rust", "duda", [And did you check every place it is used?]),
  ("baby", "serio", [No need: the compiler gave me the list. Three `match`es missing the new case. Being smart is knowing how to delegate.]),
  ("rust", "contento", [That is it: a `match` has to cover everything. In Python you would have found out in production, with a `None` at three in the morning.]),
)

#comparacion("pa-k1", "Forgetting a case", ```rust
enum TrafficLight {
    Red,
    Amber,
    Green,
}

fn action(s: TrafficLight) -> &'static str {
    match s {
        TrafficLight::Red => "stop",
        TrafficLight::Green => "go",
    }
}

fn main() {
    println!("{}", action(TrafficLight::Amber));
}
```,
  compila: false,
  python: (```python
from enum import Enum


class TrafficLight(Enum):
    RED = 1
    AMBER = 2
    GREEN = 3


def action(s):
    match s:
        case TrafficLight.RED:
            return "stop"
        case TrafficLight.GREEN:
            return "go"


print(action(TrafficLight.AMBER))
```, "None\n"),
  javascript: (```javascript
function action(s) {
    switch (s) {
        case "red": return "stop";
        case "green": return "go";
    }
}

console.log(action("amber"));
```, "undefined\n"),
  java: (```java
public class Main {
    enum TrafficLight { RED, AMBER, GREEN }

    static String action(TrafficLight s) {
        String r = null;
        switch (s) {
            case RED: r = "stop"; break;
            case GREEN: r = "go"; break;
        }
        return r;
    }

    public static void main(String[] args) {
        System.out.println(action(TrafficLight.AMBER));
    }
}
```, "null\n"),
  trampa: "A Rust `match` has to cover every case (error E0004): if you add `Amber` to the `enum` and forget to handle it somewhere, it does not compile. In Python or JavaScript the forgotten case returns `None` or `undefined` silently; in Java and C# only modern `switch` expressions check it, not classic `switch` statements.")

== Advanced patterns

#codigo("pa-c2", ejecutable: true, ```rust
struct Punto { x: i32, y: i32 }

fn describir(p: &Punto) -> String {
    match p {
        Punto { x: 0, y: 0 } => String::from("origen"),
        Punto { x, y: 0 } => format!("sobre el eje X en {x}"),
        Punto { x: 0, y } => format!("sobre el eje Y en {y}"),
        Punto { x, y } if x == y => format!("diagonal {x}"),
        Punto { .. } => String::from("otro"),
    }
}

fn edad(n: u32) -> &'static str {
    match n {
        0 => "recién nacido",
        e @ 1..=17 if e < 13 => "niñez",
        1..=17 => "adolescencia",
        18..=64 => "adulto",
        _ => "mayor",
    }
}

fn main() {
    println!("{}", describir(&Punto { x: 5, y: 0 }));
    println!("{}", describir(&Punto { x: 2, y: 2 }));
    println!("{} {} {}", edad(9), edad(15), edad(70));
}
```)

You can destructure structs and enums, ignore the rest with `..`, use ranges (`1..=5`), alternatives (`|`), guards (`if`) and bind a name to the value with `@` (`e @ 1..=17`).

#reto("pa-r2", "predecir", "What does this program print?",
  codigo: ```rust
fn main() {
    let t = (1, 2, 3, 4);
    let (primero, .., ultimo) = t;
    println!("{}", primero + ultimo);
}
```,
  respuesta: (imprime: "5"),
  explicacion: "`..` ignores the middle elements. `primero` is 1 and `ultimo` is 4.")

#reto("pa-r3", "senalar", "This program does not compile. On which line is the error? Write only the number.",
  codigo: ```rust
fn main() {
    let n = 7;
    let texto = match n {
        1..=5 => "pocos",
        6..=9 => "algunos",
    };
    println!("{texto}");
}
```,
  respuesta: (linea: 3),
  explicacion: "The `match` is not exhaustive: no arm covers numbers below 1 or above 9. A `_ =>` or ranges that cover all of `i32` are missing.",
  pistas: ("What about 0 or 100?",))

#reto("pa-r4", "arreglar", "`categoria` does not distinguish negative numbers and classifies them as “pocos” (few). Fix the arms of the `match`.")

#reto("pa-r5", "explicar", "An AI adds `_ => unreachable!()` at the end of a `match` on an `enum`. When is it legitimate and when is it not?",
  explicacion: "It is legitimate if, for a reason that has already been guaranteed earlier (and that is commented), that case cannot happen. It is not when it makes compile a `match` that does not cover possible variants: when a new variant is added, the program will stop at run time instead of warning you at compile time. Better to list the variants.")

#ejercicio("pa-e1", "Classifying a point",
  enunciado: "Complete `cuadrante(i32, i32) -> &'static str`: `\"origen\"` (origin), `\"eje\"` (axis, if it lies on an axis), or `\"I\"`, `\"II\"`, `\"III\"`, `\"IV\"` according to the usual quadrant. The strings stay in Spanish because the tests compare them exactly.",
  pistas: ("`match (x, y)` with patterns on the tuple.",))

#ejercicio("pa-e2", "Grades",
  enunciado: "Complete `nota(u8) -> &'static str`: 0..=4 `\"suspenso\"` (fail), 5..=6 `\"aprobado\"` (pass), 7..=8 `\"notable\"` (good), 9..=10 `\"sobresaliente\"` (excellent), and anything else `\"inválida\"` (invalid). The strings stay in Spanish because the tests compare them exactly.",
  pistas: ("Ranges with `..=` and a final `_`.",))

#ejercicio("pa-e3", "Emptying a stack",
  enunciado: "Complete `suma_pila(Vec<i32>) -> i32` using `while let` and `pop`.",
  pistas: ("`while let Some(n) = pila.pop()`.",))
