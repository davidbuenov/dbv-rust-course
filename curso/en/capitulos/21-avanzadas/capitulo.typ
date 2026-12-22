#import "/comun/bloques.typ": *
#show: base

#capitulo("avanzadas", "Advanced features", numero: 21)

A tour of tools you do not need on day one but will find when reading other people's code: `unsafe` (which you already saw from the review side in chapter 5), traits with associated types, operator overloading, new types and macros. For reviewing AI code, you do need to know what you are looking at here.

#atribucion("rust-book", "capítulo 20, «Advanced Features»")

== `unsafe`, from the inside

#codigo("av-c1", ejecutable: true, ```rust
fn dividir_en_dos(v: &mut [i32], punto: usize) -> Option<(&mut [i32], &mut [i32])> {
    let len = v.len();
    if punto > len {
        return None;
    }
    let ptr = v.as_mut_ptr();
    // SAFETY: `punto <= len`, so the two pieces [0, punto) and [punto, len)
    // are inside the original slice and do not overlap.
    unsafe {
        Some((
            std::slice::from_raw_parts_mut(ptr, punto),
            std::slice::from_raw_parts_mut(ptr.add(punto), len - punto),
        ))
    }
}

fn main() {
    let mut v = [1, 2, 3, 4, 5];
    if let Some((a, b)) = dividir_en_dos(&mut v, 2) {
        a[0] = 10;
        b[0] = 30;
    }
    println!("{v:?}");
}
```)

This example reproduces what the standard library's `split_at_mut` does: the borrow checker cannot prove that two mutable borrows of different pieces do not overlap, but you can. The block meets what chapter 5 asked for: it is small, it has a `SAFETY:` comment with the exact condition (which is checked right before) and it could not be written any other way. But in new code, use `split_at_mut`.

#reto("av-r1", "predecir", "What does this program print?",
  codigo: ```rust
fn main() {
    let mut v = [1, 2, 3, 4];
    let (a, b) = v.split_at_mut(2);
    a[0] = b[1];
    println!("{:?}", v);
}
```,
  respuesta: (imprime: "[4, 2, 3, 4]"),
  explicacion: "`split_at_mut` does inside the same as the `unsafe` example, but offering a safe API. `a[0]` takes the value of `b[1]`, which is `v[3]` = 4.")

#reto("av-r2", "explicar", "An AI hands you `static mut CONTADOR: u32` modified from several functions inside `unsafe`. What problems does it have and what alternatives are there?",
  explicacion: "Accessing a `static mut` from several threads is a data race (undefined behavior), and since the 2024 edition taking references to it is an error. Alternatives: `AtomicU32` for a counter, `Mutex` inside a `static` with `LazyLock`/`OnceLock`, or passing the state as a parameter. There is no common case that justifies `static mut`.")

== New types and operators

#codigo("av-c2", ejecutable: true, ```rust
use std::ops::Add;

#[derive(Debug, Clone, Copy, PartialEq)]
struct Metros(f64);

impl Add for Metros {
    type Output = Metros;
    fn add(self, otro: Metros) -> Metros {
        Metros(self.0 + otro.0)
    }
}

type Resultado<T> = Result<T, String>;

fn medir(texto: &str) -> Resultado<Metros> {
    texto.parse::<f64>().map(Metros).map_err(|e| e.to_string())
}

fn main() {
    let total = Metros(1.5) + Metros(2.0);
    println!("{total:?} {:?}", medir("3.5"));
}
```)

The _newtype_ (`Metros(f64)`) creates a distinct type with the same content (as in chapter 6) and lets you implement your own traits. `type` only creates an alias: it does not create a new type. Operators are traits: `+` is `Add`, `*` is `Mul`, `==` is `PartialEq`.

#reto("av-r3", "senalar", "This program does not compile. On which line is the error? Write only the number.",
  codigo: ```rust
#[derive(Debug)]
struct Metros(f64);

fn main() {
    let a = Metros(1.0);
    let b = Metros(2.0);
    println!("{:?}", a + b);
}
```,
  respuesta: (linea: 7),
  explicacion: "`Metros` does not implement `Add`, so `+` is not defined. You have to write `impl Add for Metros`.",
  pistas: ("What trait is behind the `+` operator?",))

#dialogo(
  ("baby", "contento", [I added the distance and the time: 109.58. World record!]),
  ("rust", "serio", [Of what? Metre-seconds? With bare numbers, no language stops you.]),
  ("baby", "duda", [And Rust does?]),
  ("rust", [If you wrap them: `struct Metres(f64)` and `struct Seconds(f64)` are different types, at no run-time cost. And with `Add` you decide what can be added to what.]),
)

#comparacion("av-k1", "Adding metres to seconds", ```rust
use std::ops::Add;

#[derive(Debug, Clone, Copy)]
struct Metres(f64);

#[derive(Debug, Clone, Copy)]
struct Seconds(f64);

impl Add for Metres {
    type Output = Metres;
    fn add(self, other: Metres) -> Metres {
        Metres(self.0 + other.0)
    }
}

fn main() {
    let d = Metres(100.0) + Seconds(9.58);
    println!("{:?}", d);
}
```,
  compila: false,
  python: (```python
metres = 100.0
seconds = 9.58
print(metres + seconds)
```, "109.58\n"),
  javascript: (```javascript
const metres = 100.0;
const seconds = 9.58;
console.log(metres + seconds);
```, "109.58\n"),
  csharp: (```csharp
double metres = 100.0;
double seconds = 9.58;
Console.WriteLine(metres + seconds);
```, "109.58\n"),
  java: (```java
public class Main {
    public static void main(String[] args) {
        double metres = 100.0;
        double seconds = 9.58;
        System.out.println(metres + seconds);
    }
}
```, "109.58\n"),
  cpp: (```cpp
#include <iostream>

int main() {
    double metres = 100.0;
    double seconds = 9.58;
    std::cout << metres + seconds << "\n";
}
```, "109.58\n"),
  trampa: "With a newtype (`struct Metres(f64)`), Rust tells apart quantities that are the same `f64` in memory, at no run-time cost, and by implementing `Add` you decide what can be added. `Metres + Seconds` does not compile (error E0308). With bare numbers, no language stops you from adding metres and seconds.")

== Macros

A _macro_ generates code before compiling. `println!`, `vec!` and `assert_eq!` are macros (they carry `!`). Declarative macros are written with `macro_rules!`; _procedural_ ones (like `#[derive(...)]`) are programs that run _on your machine while you compile_: another reason to verify dependencies (chapter 15).

#codigo("av-c3", ejecutable: true, ```rust
macro_rules! maximo {
    ($x:expr) => ($x);
    ($x:expr, $($resto:expr),+) => {{
        let a = $x;
        let b = maximo!($($resto),+);
        if a > b { a } else { b }
    }};
}

fn main() {
    println!("{}", maximo!(3, 9, 4));
}
```)

#reto("av-r4", "explicar", "This function uses `unsafe` to read a number. What would you say in the review?",
  codigo: ```rust
fn doble_cuadrado(n: i32) -> i32 {
    let p = &n as *const i32;
    let v = unsafe { *p };
    v * v * 2
}
```,
  explicacion: "The `unsafe` is unnecessary: `n` is already an accessible value, and the pointer is created from a valid reference, so it adds nothing and there is no `SAFETY:` explaining why it is correct. It is replaced by `n * n * 2` (and, if `n` comes from outside, by `checked_mul` to avoid the overflow). An `unsafe` with no need, no comment and no `miri` tests is rejected.")

#ejercicio("av-e1", "Adding vectors",
  enunciado: "Define `Vec2 { x: f64, y: f64 }` with `#[derive(Debug, PartialEq, Clone, Copy)]` and make `Vec2 + Vec2` add component by component.",
  pistas: ("`impl std::ops::Add for Vec2`.",))

#ejercicio("av-e2", "An alias that makes sense",
  enunciado: "Complete `dividir(a: i32, b: i32) -> Resultado<i32>`, with the alias `type Resultado<T> = Result<T, String>`. Error if `b == 0`.",
  pistas: ("`checked_div` saves you the `i32::MIN / -1` case.",))

#ejercicio("av-e3", "A macro of your own",
  enunciado: "Write the macro `minimo!` analogous to `maximo!` from the text (one or more arguments) and use it in `menor_de_tres(a, b, c)`.",
  pistas: ("Change `>` to `<`.",))
