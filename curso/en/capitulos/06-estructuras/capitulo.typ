#import "/comun/bloques.typ": *
#show: base

#capitulo("estructuras", "Structs and methods", numero: 6)

A structure (`struct`) groups related values under a type with its own name. It is the basis for modeling the things in your program: a user, a rectangle, a connection. Methods are written in a separate `impl` block, and that is where the ownership of chapter 4 meets design.

#atribucion("rust-book", "capítulo 5, «Using Structs to Structure Related Data»")

== Defining and instantiating

#codigo("es-c1", ejecutable: true, ```rust
struct Usuario {
    activo: bool,
    nombre: String,
    inicios: u64,
}

fn crear(nombre: String) -> Usuario {
    Usuario { activo: true, nombre, inicios: 1 }
}

fn main() {
    let mut u = crear(String::from("ana"));
    u.inicios += 1;
    println!("{} activo={} inicios={}", u.nombre, u.activo, u.inicios);
}
```)

Two details: mutability belongs to the _whole instance_ (`let mut u`), not to each field; and if the parameter has the same name as the field (`nombre`), you can write it just once (_field init shorthand_).

The `..otra` syntax creates a new instance reusing the fields of another. Watch out for moves: if a reused field is not `Copy` (like `String`), it is _moved_ and the original instance is left partially moved.

#reto("es-r1", "predecir", "Does this program compile?",
  codigo: ```rust
struct U { nombre: String, edad: u32 }

fn main() {
    let a = U { nombre: String::from("ana"), edad: 30 };
    let b = U { edad: 31, ..a };
    println!("{} {}", b.nombre, a.nombre);
}
```,
  respuesta: (compila: false),
  explicacion: "`..a` moves `a.nombre` (a `String`) into `b`. After that, `a.nombre` is no longer valid and the `println!` uses it. `a.edad` could have been read: a `u32` is copied.",
  pistas: ("Which fields of `a` are moved and which are copied?",))

== Tuple structs and unit structs

#codigo("es-c2", ejecutable: true, ```rust
struct Metros(f64);
struct Segundos(f64);
struct Marca; // no fields

fn velocidad(d: Metros, t: Segundos) -> f64 {
    d.0 / t.0
}

fn main() {
    let _m = Marca;
    println!("{}", velocidad(Metros(100.0), Segundos(10.0)));
}
```)

`Metros` and `Segundos` store the same thing (an `f64`) but are different types: you cannot pass seconds where meters are expected. It is one of the cheapest ways to avoid unit errors.

== Debugging with `Debug` and `dbg!`

#codigo("es-c3", ejecutable: true, ```rust
#[derive(Debug)]
struct Rectangulo {
    ancho: u32,
    alto: u32,
}

fn main() {
    let r = Rectangulo { ancho: 30, alto: 50 };
    println!("{r:?}");
    println!("{r:#?}");
}
```)

`#[derive(Debug)]` generates the code to display the structure with `{:?}` (on one line) or `{:#?}` (indented). The `dbg!` macro prints the value with its file and line to the error output; it _takes_ ownership and returns it, so to avoid moving a structure use `dbg!(&r)`.

#dialogo(
  ("baby", "susto", [`println!("{}", p)` does not compile! I just want to see what is inside my struct!]),
  ("rust", [Ask for it: `#[derive(Debug)]` above the `struct` and `{:?}` in the format. Rust generates nothing you have not asked for.]),
  ("baby", "contento", [Like Java `record`s, which give it to you for free, but written down. Pff, I knew that.]),
  ("rust", "contento", [Of course. And if you forget, the compiler reminds you. Very patiently. More than me.]),
)

#comparacion("es-k1", "Printing an object to debug it", ```rust
#[derive(Debug)]
struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let p = Point { x: 1, y: 2 };
    println!("{:?}", p);
}
```,
  salida: "Point { x: 1, y: 2 }\n",
  python: (```python
from dataclasses import dataclass


@dataclass
class Point:
    x: int
    y: int


p = Point(1, 2)
print(p)
```, "Point(x=1, y=2)\n"),
  javascript: (```javascript
class Point {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }
}

console.log(new Point(1, 2));
```, "Point { x: 1, y: 2 }\n"),
  csharp: (```csharp
var p = new Point(1, 2);
Console.WriteLine(p);

record Point(int X, int Y);
```, "Point { X = 1, Y = 2 }\n"),
  java: (```java
public class Main {
    record Point(int x, int y) {}

    public static void main(String[] args) {
        System.out.println(new Point(1, 2));
    }
}
```, "Point[x=1, y=2]\n"),
  trampa: "A Rust `struct` cannot be printed until you ask for it with `#[derive(Debug)]`: nothing is generated that you cannot see in the code. Python (`@dataclass`), C# and Java (`record`) do it for you if you use that form; with a plain Python class you would see something like `<__main__.Point object at 0x…>`.")

== Methods and associated functions

Methods are defined in an `impl` and always receive some form of `self`:

- `&self`: borrows the instance read-only (the most common).
- `&mut self`: borrows it with write permission.
- `self`: _consumes_ the instance; you cannot use it afterwards.

Functions without `self` are _associated functions_ (like `String::from`) and are called with `::`. They are usually constructors.

#codigo("es-c4", ejecutable: true, ```rust
#[derive(Debug)]
struct Rectangulo {
    ancho: u32,
    alto: u32,
}

impl Rectangulo {
    fn cuadrado(lado: u32) -> Self {
        Self { ancho: lado, alto: lado }
    }

    fn area(&self) -> u32 {
        self.ancho * self.alto
    }

    fn ensanchar(&mut self, extra: u32) {
        self.ancho += extra;
    }

    fn cabe_en(&self, otro: &Rectangulo) -> bool {
        self.ancho <= otro.ancho && self.alto <= otro.alto
    }
}

fn main() {
    let mut r = Rectangulo::cuadrado(4);
    r.ensanchar(2);
    println!("{} {}", r.area(), r.cabe_en(&Rectangulo::cuadrado(10)));
}
```)

#reto("es-r2", "predecir", "What does this program print?",
  codigo: ```rust
struct C { n: u32 }

impl C {
    fn doble(&self) -> u32 { self.n * 2 }
}

fn main() {
    let c = C { n: 21 };
    println!("{}", c.doble());
}
```,
  respuesta: (imprime: "42"),
  explicacion: "`c.doble()` is sugar for `C::doble(&c)`: Rust borrows `c` automatically. That is why you do not need to write `(&c).doble()`.")

#reto("es-r3", "senalar", "This program does not compile. On which line is the error? Write only the number.",
  codigo: ```rust
struct Contador { n: u32 }

impl Contador {
    fn subir(&self) {
        self.n += 1;
    }
}

fn main() {
    let c = Contador { n: 0 };
    c.subir();
}
```,
  respuesta: (linea: 5),
  explicacion: "`&self` is a read-only borrow: `self.n` cannot be modified. You need `&mut self` (and then `c` in `main` would have to be `let mut c`).",
  pistas: ("Look at what permission `&self` gives.",))

#reto("es-r4", "arreglar", "This method consumes the rectangle and then it can no longer be used. Change it so that it only reads.")

#reto("es-r5", "explicar", "You have `struct Usuario { nombre: String, correo: String }`. What do you gain and lose by making a function receive `Usuario` by value, by `&Usuario` or by `&mut Usuario`?",
  explicacion: "By value, the function takes ownership: the caller can no longer use the user (useful to consume or transform it). With `&Usuario` it only reads and the caller keeps it: this is the normal choice. With `&mut Usuario` it can modify it without keeping it, but only if nobody else is reading it at that moment.")

#ejercicio("es-e1", "A rectangle with methods",
  enunciado: "Complete `Rectangulo`: the associated function `nuevo(ancho, alto)`, the method `area()` and the method `es_cuadrado()`.",
  pistas: ("`es_cuadrado` compares two fields.", "Read-only methods use `&self`."))

#ejercicio("es-e2", "An account that does not overdraw",
  enunciado: "Complete `CuentaBancaria`: `nueva()` starts with balance 0; `ingresar(c)` adds; `retirar(c)` returns `Ok(())` and subtracts if there is enough balance, or an `Err` with a message if there is not (without leaving the balance negative). `saldo()` returns it.",
  pistas: ("Check the balance before subtracting: with `u64`, subtracting too much would overflow.", "`Result<(), String>` is the return type of `retirar`."))

#ejercicio("es-e3", "Different types for different units",
  enunciado: "Complete the structs `Celsius` and `Fahrenheit` and the function `a_fahrenheit(c: Celsius) -> Fahrenheit` (f = c * 9 / 5 + 32).",
  pistas: ("They are tuple structs with an `f64`.",))

A review note that links to chapter 5: when an AI hands you a struct, check whether the fields that are `String` are requested and returned _by value_ without need, and whether `pub` is on every field for convenience instead of exposing methods.
