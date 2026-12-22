#import "/comun/bloques.typ": *
#show: base

#capitulo("conceptos-comunes", "Common concepts", numero: 3)

Variables, types, functions and control flow: what every language has. Since you already program in others, this chapter focuses on what Rust does _differently_: almost everything is immutable by default, there are no implicit conversions between numbers, and almost everything that looks like a statement is an expression that returns a value.

#atribucion("rust-book", "capítulo 3, «Common Programming Concepts»")

== Variables and mutability

A variable declared with `let` cannot be modified. To be able to modify it, you declare it with `let mut`:

#codigo("cc-c1", ejecutable: true, ```rust
fn main() {
    let x = 5;
    println!("x vale {x}");

    let mut contador = 0;
    contador += 1;
    contador += 1;
    println!("contador vale {contador}");
}
```)

Trying to assign to `x` again is a compile error, not a run-time one. It is the right default: what does not change cannot break by surprise, and the compiler warns you if something you thought was fixed gets modified.

*Constants* are something else: they are declared with `const`, always carry their type written out, cannot be `mut` and their value has to be known at compile time:

```rust
const SEGUNDOS_POR_HORA: u32 = 60 * 60;
```

=== Shadowing

You can declare another variable with the same name. The new one _shadows_ the previous one until its block ends:

#codigo("cc-c2", ejecutable: true, ```rust
fn main() {
    let x = 5;
    let x = x + 1;

    {
        let x = x * 2;
        println!("En el bloque interior, x vale {x}");
    }

    println!("En el exterior, x vale {x}");

    let espacios = "   ";
    let espacios = espacios.len();
    println!("Hay {espacios} espacios");
}
```)

It looks like mutability, but it is not: each `let` creates a new variable, so it can change _type_ (above, from text to number), which `mut` does not allow.

#reto("cc-r1", "predecir", "What does this program print?",
  codigo: ```rust
fn main() {
    let x = 5;
    let x = x + 1;
    let y = {
        let x = x * 2;
        x + 1
    };
    println!("{x} {y}");
}
```,
  respuesta: (imprime: "6 13"),
  explicacion: "The outer `x` is 6. Inside the block there is another `x` that is 12, and the block returns its last expression, 12 + 1 = 13, which is stored in `y`. On leaving the block, the inner `x` disappears and the outer one is still 6.",
  pistas: ("A block between braces is also an expression: it is worth whatever its last line is worth, without a semicolon.",))

#reto("cc-r2", "senalar", "This program does not compile. On which line is the error? Write only the number.",
  codigo: ```rust
fn main() {
    let contador = 0;
    println!("{contador}");
    contador = 1;
    println!("{contador}");
}
```,
  respuesta: (linea: 4),
  explicacion: "`contador` is immutable, and line 4 tries to assign it another value (error E0384). If you declare it `let mut contador`, it compiles.",
  pistas: ("Look for the line that _changes_ a variable.",))

#reto("cc-r3", "predecir", "Does this program compile?",
  codigo: ```rust
fn main() {
    let mut espacios = "   ";
    espacios = espacios.len();
}
```,
  respuesta: (compila: false),
  explicacion: "`mut` lets you change the value, but not the type: `espacios` is a `&str` and `len()` returns a `usize`. To change type you need shadowing: `let espacios = espacios.len();`.",
  pistas: ("Compare it with the last example of the previous section.",))

== Data types

Rust is statically typed: the compiler knows the type of everything at compile time. Most of the time it _infers_ it, but when there are several possibilities you have to write it (for example, in `parse`, as you saw in the previous chapter).

=== Scalars

#table(
  columns: (auto, 1fr),
  table.header([Type], [Detail]),
  [Signed integers], [`i8`, `i16`, `i32`, `i64`, `i128` and `isize` (the size of a pointer). `i32` by default.],
  [Unsigned integers], [`u8`, `u16`, `u32`, `u64`, `u128` and `usize`. Indices and lengths are `usize`.],
  [Floating point], [`f32` and `f64`. `f64` by default.],
  [Boolean], [`bool`: `true` or `false`.],
  [Character], [`char`: a 4-byte Unicode scalar value, in single quotes (`'a'`, `'ñ'`, `'🦀'`).],
)

There are no implicit numeric conversions: adding an `i32` and an `i64` does not compile. You convert by hand with `as` or with `From`/`try_from`.

*Overflow* deserves care. A `u8` only reaches 255. In a debug build, going over makes the program stop (`panic`); with `--release`, the value wraps around silently. If what you need is to decide what happens, the types have explicit methods:

#codigo("cc-c3", ejecutable: true, ```rust
fn main() {
    let a: u8 = 250;
    println!("{:?}", a.checked_add(5));
    println!("{:?}", a.checked_add(10));
    println!("{}", a.wrapping_add(10));
    println!("{}", a.saturating_add(10));
    println!("{}", 7 / 2);
    println!("{}", 7.0 / 2.0);
    println!("{}", -7 % 3);
}
```)

`checked_add` returns an `Option` (`None` if it overflows), `wrapping_add` wraps around and `saturating_add` stays at the maximum. Integer division truncates, and the remainder keeps the sign of the dividend.

#reto("cc-r4", "predecir", "What does this program print?",
  codigo: ```rust
fn main() {
    println!("{}", 7 / 2 * 2);
}
```,
  respuesta: (imprime: "6"),
  explicacion: "Division and multiplication are evaluated from left to right: 7 / 2 is 3 (integer division) and 3 * 2 is 6, not 7.",
  pistas: ("Both operands are integers: there are no decimals.",))

#reto("cc-r5", "predecir", "What does this program print?",
  codigo: ```rust
fn main() {
    let a: u8 = 250;
    println!("{:?}", a.checked_add(10));
}
```,
  respuesta: (imprime: "None"),
  explicacion: "250 + 10 = 260 does not fit in a `u8` (maximum 255), so `checked_add` returns `None` instead of overflowing.",
  pistas: ("What is the largest value of a `u8`?",))

=== Compound types: tuples and arrays

A *tuple* groups values of different types and has a fixed size. An *array* groups values of the same type, also of fixed size and stored on the stack (for one that grows there is `Vec`, in chapter 9):

#codigo("cc-c4", ejecutable: true, ```rust
fn main() {
    let persona: (&str, u32, bool) = ("Ana", 30, true);
    let (nombre, edad, _) = persona;
    println!("{nombre} tiene {edad} años; la tupla tiene {} como primer campo", persona.0);

    let notas = [7, 9, 5, 10];
    println!("Primera nota: {}", notas[0]);
    println!("Hay {} notas", notas.len());
    println!("La décima, de forma segura: {:?}", notas.get(9));
}
```)

A tuple is accessed by position (`persona.0`) or _destructured_ into variables. An array is indexed with square brackets, and Rust checks the index at run time: `notas[9]` would stop the program instead of reading someone else's memory, which is exactly what does not happen in C. If the index may be invalid, `get` returns an `Option`.

#dialogo(
  ("baby", "contento", [In Python `7 / 2` gives 3.5. Same in Rust, I suppose; it cannot be as old-fashioned as you.]),
  ("rust", [With integers it gives 3, like in Java or C. And if you mix an `i32` with an `f64`, it does not even compile.]),
  ("baby", "susto", [It will not convert it all by itself?!]),
  ("rust", "contento", [Not a single surprise conversion: if you want decimals, you write `as f64`. At my age, surprises only bring rust.]),
)

#comparacion("cc-k1", "Mixing integers and decimals", ```rust
fn main() {
    let a: i32 = 7;
    let b: f64 = 2.0;
    // let c = a / b; // does not compile: i32 divided by f64
    let c = a as f64 / b;
    println!("{c}");
    println!("{}", 7 / 2);
}
```,
  salida: "3.5\n3\n",
  python: (```python
a = 7
b = 2.0
print(a / b)
print(7 / 2)
```, "3.5\n3.5\n"),
  javascript: (```javascript
const a = 7;
const b = 2.0;
console.log(a / b);
console.log(7 / 2);
```, "3.5\n3.5\n"),
  csharp: (```csharp
int a = 7;
double b = 2.0;
Console.WriteLine(a / b);
Console.WriteLine(7 / 2);
```, "3.5\n3\n"),
  java: (```java
public class Main {
    public static void main(String[] args) {
        int a = 7;
        double b = 2.0;
        System.out.println(a / b);
        System.out.println(7 / 2);
    }
}
```, "3.5\n3\n"),
  cpp: (```cpp
#include <iostream>

int main() {
    int a = 7;
    double b = 2.0;
    std::cout << a / b << "\n" << 7 / 2 << "\n";
}
```, "3.5\n3\n"),
  trampa: "Rust does not convert numbers for you: `a / b` with an `i32` and an `f64` does not compile until you write `as f64`. And `7 / 2` between integers is 3, as in Java, C# or C++, but not as in Python or JavaScript, where it is 3.5.")

== Functions

Functions are declared with `fn`, names in `snake_case`, and the type of each parameter is mandatory. The return type goes after `->`:

#codigo("cc-c5", ejecutable: true, ```rust
fn cuadrado(x: i32) -> i32 {
    x * x
}

fn saluda(nombre: &str) {
    println!("Hola, {nombre}");
}

fn main() {
    saluda("Rust");
    println!("{}", cuadrado(7));
}
```)

The key is `x * x` _without_ a semicolon. In Rust, a *statement* does something and returns nothing (`let y = 6;`), and an *expression* evaluates to a value. A function body returns its last expression, so `return` is not needed: adding `;` would turn it into a statement and the function would return `()`, the “empty” type.

#reto("cc-r6", "arreglar", "This function does not compile: fix it so that it returns double `x`.")

#ejercicio("cc-e1", "From Celsius to Fahrenheit",
  enunciado: "Complete `celsius_a_fahrenheit`. The formula is `F = C × 9 / 5 + 32`. For example, 100 °C is 212 °F and −40 °C is −40 °F.",
  pistas: ("Both numbers are `f64`: write the literals with decimals (`9.0`, `5.0`).", "The last expression of the function is the result: no semicolon."))

== Comments

They are written with `//` until the end of the line. Documentation comments use `///` (above the item they document) and are generated by `cargo doc`. For several lines you repeat `//`: there is no block comment that is used in practice.

== Control flow

=== `if` is an expression

The condition has to be a `bool`: Rust does not treat 0 or an empty text as false. And since `if` is an expression, it can give a value to a variable, as long as all the branches return the same type:

#codigo("cc-c6", ejecutable: true, ```rust
fn main() {
    let numero = 7;

    if numero % 2 == 0 {
        println!("{numero} es par");
    } else if numero % 3 == 0 {
        println!("{numero} es múltiplo de 3");
    } else {
        println!("{numero} no es par ni múltiplo de 3");
    }

    let tipo = if numero > 5 { "grande" } else { "pequeño" };
    println!("Es {tipo}");
}
```)

=== Loops

There are three: `loop` (infinite, until a `break`), `while` (while a condition holds) and `for` (going through a collection or a range). `loop` can even return a value with `break`:

#codigo("cc-c7", ejecutable: true, ```rust
fn main() {
    let mut intentos = 0;
    let resultado = loop {
        intentos += 1;
        if intentos == 4 {
            break intentos * 10;
        }
    };
    println!("loop devolvió {resultado}");

    let mut cuenta = 3;
    while cuenta > 0 {
        println!("{cuenta}...");
        cuenta -= 1;
    }

    for n in 1..=3 {
        println!("for: {n}");
    }
    for n in (1..4).rev() {
        println!("al revés: {n}");
    }
}
```)

`1..=3` is a range that includes the end (`1..3` does not). Prefer `for` to `while` when you go through something: it is shorter and you cannot step out of the range by oversight.

#reto("cc-r7", "predecir", "What does this program print?",
  codigo: ```rust
fn main() {
    let mut i = 0;
    let resultado = loop {
        i += 3;
        if i > 10 {
            break i * 2;
        }
    };
    println!("{resultado}");
}
```,
  respuesta: (imprime: "24"),
  explicacion: "`i` takes the values 3, 6, 9 and 12. On reaching 12, `i > 10` holds and `break i * 2` returns 24, which is the value of the whole `loop` expression.",
  pistas: ("Write down the value of `i` on each turn.",))

#ejercicio("cc-e2", "The nth Fibonacci number",
  enunciado: "Complete `fibonacci` so that it returns term `n` of the sequence (0, 1, 1, 2, 3, 5, 8…), starting with `fibonacci(0) == 0`. Do it with a loop, without recursion.",
  pistas: ("Keep the last two terms in two `mut` variables.", "On each turn: compute the sum and shift the two variables. Repeat `n` times."))

#ejercicio("cc-e3", "Leap year?",
  enunciado: "Complete `es_bisiesto`. A year is a leap year if it is divisible by 4, except those divisible by 100 that are not also divisible by 400. For example, 2024 and 2000 are; 1900 and 2023 are not.",
  pistas: ("The remainder operator is `%`. A year is divisible by `d` if `anio % d == 0`.", "It can be written as a single boolean expression with `&&` and `||`."))

#reto("cc-r8", "explicar", "Explain in your own words the difference between declaring a variable `mut` and shadowing it with another `let`. In which case does only one of the two work?",
  explicacion: "`mut` changes the value of the _same_ variable, and the type cannot change. Shadowing creates a _new_ variable with the same name (the previous one is hidden), so it can have another type and the resulting variable is immutable again unless you declare it `mut`. Only shadowing works to transform a value while changing its type (text to number); only `mut` works when several turns of a loop have to keep updating the same value.")

Chapter 4 deals with what truly sets Rust apart: who owns each value and what happens when you pass it from one variable to another.
