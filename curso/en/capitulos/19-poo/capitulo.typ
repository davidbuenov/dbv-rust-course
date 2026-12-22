#import "/comun/bloques.typ": *
#show: base

#capitulo("poo", "Object orientation in Rust", numero: 19)

Is Rust object-oriented? It depends on the definition. It has _encapsulation_ (modules and private fields) and _polymorphism_ (traits and trait objects), but not implementation _inheritance_: instead you compose and share behavior with traits. This chapter shows how the problems for which other languages use inheritance are solved in Rust.

#atribucion("rust-book", "capítulo 18, «Object-Oriented Programming Features of Rust»")

== Encapsulation

#codigo("po-c1", ejecutable: true, ```rust
mod coleccion {
    pub struct ConPromedio {
        lista: Vec<i32>,
        suma: i32,
    }

    impl ConPromedio {
        pub fn nueva() -> Self {
            ConPromedio { lista: Vec::new(), suma: 0 }
        }

        pub fn agregar(&mut self, v: i32) {
            self.lista.push(v);
            self.suma += v;
        }

        pub fn promedio(&self) -> Option<f64> {
            if self.lista.is_empty() {
                None
            } else {
                Some(f64::from(self.suma) / self.lista.len() as f64)
            }
        }
    }
}

use coleccion::ConPromedio;

fn main() {
    let mut c = ConPromedio::nueva();
    c.agregar(3);
    c.agregar(5);
    println!("{:?}", c.promedio());
}
```)

The fields are private: nobody outside the module can leave `suma` out of sync with `lista`. The internal representation can change (for example, storing only the sum and the count) without breaking whoever uses it.

#reto("po-r1", "explicar", "In the example, what would happen if `suma` were `pub`? What principle is broken?",
  explicacion: "Anyone could modify `suma` without going through `agregar`, and the average would no longer match the list. The structure's _invariant_ (“suma is the sum of lista”) is broken. Encapsulation exists so that the module can guarantee it.")

== Polymorphism with trait objects

#codigo("po-c2", ejecutable: true, ```rust
trait Dibujable {
    fn dibujar(&self) -> String;
}

struct Boton(String);
struct Etiqueta(String);

impl Dibujable for Boton {
    fn dibujar(&self) -> String { format!("[{}]", self.0) }
}

impl Dibujable for Etiqueta {
    fn dibujar(&self) -> String { self.0.clone() }
}

fn main() {
    let pantalla: Vec<Box<dyn Dibujable>> = vec![
        Box::new(Etiqueta(String::from("Nombre:"))),
        Box::new(Boton(String::from("Aceptar"))),
    ];
    for c in &pantalla {
        println!("{}", c.dibujar());
    }
}
```)

The `Vec<Box<dyn Dibujable>>` mixes different types: the choice of method is made at run time (_dynamic dispatch_), at a small cost. With generics (`Vec<T>`) all the elements would be of the same type.

#reto("po-r2", "predecir", "Does this program compile?",
  codigo: ```rust
trait Duplicar {
    fn copia(&self) -> Self;
}

struct A;
impl Duplicar for A {
    fn copia(&self) -> Self { A }
}

fn main() {
    let v: Vec<Box<dyn Duplicar>> = vec![Box::new(A)];
    println!("{}", v.len());
}
```,
  respuesta: (compila: false),
  explicacion: "A trait with a method that returns `Self` is not _object-safe_ (`dyn`): the compiler does not know what size `Self` would have. You have to return `Box<dyn Duplicar>` or not use `dyn`.",
  pistas: ("What concrete type is `Self` when you only know `dyn Duplicar`?",))

#dialogo(
  ("baby", "duda", [Where is `extends`? How do I make `Circle` inherit from `Shape`?]),
  ("rust", [It does not inherit. `Shape` is a trait, like a Java or C\# interface, and each type implements it its own way.]),
  ("baby", "serio", [And a list with all kinds of shapes?]),
  ("rust", "contento", [`Vec<Box<dyn Shape>>`. Each element knows which method to call at run time. Polymorphism without a family tree. I have enough with mine.]),
)

#comparacion("po-k1", "Polymorphism without inheritance", ```rust
trait Shape {
    fn area(&self) -> f64;
}

struct Square(f64);
struct Circle(f64);

impl Shape for Square {
    fn area(&self) -> f64 {
        self.0 * self.0
    }
}

impl Shape for Circle {
    fn area(&self) -> f64 {
        3.0 * self.0 * self.0
    }
}

fn main() {
    let shapes: Vec<Box<dyn Shape>> = vec![Box::new(Square(2.0)), Box::new(Circle(1.0))];
    let total: f64 = shapes.iter().map(|f| f.area()).sum();
    println!("{total}");
}
```,
  salida: "7\n",
  python: (```python
class Square:
    def __init__(self, side):
        self.side = side

    def area(self):
        return self.side * self.side


class Circle:
    def __init__(self, radius):
        self.radius = radius

    def area(self):
        return 3.0 * self.radius * self.radius


shapes = [Square(2.0), Circle(1.0)]
print(sum(f.area() for f in shapes))
```, "7.0\n"),
  javascript: (```javascript
class Square {
    constructor(side) { this.side = side; }
    area() { return this.side * this.side; }
}

class Circle {
    constructor(radius) { this.radius = radius; }
    area() { return 3.0 * this.radius * this.radius; }
}

const shapes = [new Square(2.0), new Circle(1.0)];
console.log(shapes.reduce((t, f) => t + f.area(), 0));
```, "7\n"),
  csharp: (```csharp
var shapes = new List<IShape> { new Square(2.0), new Circle(1.0) };
Console.WriteLine(shapes.Sum(f => f.Area()));

interface IShape { double Area(); }
record Square(double Side) : IShape { public double Area() => Side * Side; }
record Circle(double Radius) : IShape { public double Area() => 3.0 * Radius * Radius; }
```, "7\n"),
  java: (```java
import java.util.*;

public class Main {
    interface Shape { double area(); }
    record Square(double side) implements Shape { public double area() { return side * side; } }
    record Circle(double radius) implements Shape { public double area() { return 3.0 * radius * radius; } }

    public static void main(String[] args) {
        List<Shape> shapes = List.of(new Square(2.0), new Circle(1.0));
        System.out.println(shapes.stream().mapToDouble(Shape::area).sum());
    }
}
```, "7.0\n"),
  cpp: (```cpp
#include <iostream>
#include <memory>
#include <vector>

struct Shape {
    virtual double area() const = 0;
    virtual ~Shape() = default;
};

struct Square : Shape {
    double side;
    explicit Square(double l) : side(l) {}
    double area() const override { return side * side; }
};

struct Circle : Shape {
    double radius;
    explicit Circle(double r) : radius(r) {}
    double area() const override { return 3.0 * radius * radius; }
};

int main() {
    std::vector<std::unique_ptr<Shape>> shapes;
    shapes.push_back(std::make_unique<Square>(2.0));
    shapes.push_back(std::make_unique<Circle>(1.0));
    double total = 0;
    for (const auto& f : shapes) total += f->area();
    std::cout << total << "\n";
}
```, "7\n"),
  trampa: "Rust has no class inheritance: shared behaviour is described with a trait (`trait Shape`) and each type implements it, like Java or C# interfaces. `Box<dyn Shape>` is the equivalent of a list of the interface: which `area` gets called is decided at run time. Python and JavaScript need no declaration (duck typing), and nobody checks that every shape has `area`.")

== The state pattern, without inheritance

#codigo("po-c3", ejecutable: true, ```rust
enum Estado {
    Borrador,
    Revision,
    Publicada,
}

struct Entrada {
    estado: Estado,
    texto: String,
}

impl Entrada {
    fn nueva() -> Self {
        Entrada { estado: Estado::Borrador, texto: String::new() }
    }

    fn escribir(&mut self, t: &str) {
        if let Estado::Borrador = self.estado {
            self.texto.push_str(t);
        }
    }

    fn avanzar(&mut self) {
        self.estado = match self.estado {
            Estado::Borrador => Estado::Revision,
            Estado::Revision => Estado::Publicada,
            Estado::Publicada => Estado::Publicada,
        };
    }

    fn visible(&self) -> &str {
        match self.estado {
            Estado::Publicada => &self.texto,
            _ => "",
        }
    }
}

fn main() {
    let mut e = Entrada::nueva();
    e.escribir("Hola");
    println!("[{}]", e.visible());
    e.avanzar();
    e.avanzar();
    println!("[{}]", e.visible());
}
```)

In Rust it is common to model states with an `enum` and `match` (exhaustive: you do not forget any), or with _different types_ for each state, so that invalid operations do not even compile.

#reto("po-r3", "predecir", "What does this program print?",
  codigo: ```rust
trait Voz { fn habla(&self) -> String; }
struct Gato;
struct Loro(String);
impl Voz for Gato { fn habla(&self) -> String { String::from("miau") } }
impl Voz for Loro { fn habla(&self) -> String { self.0.clone() } }

fn main() {
    let coro: Vec<Box<dyn Voz>> = vec![Box::new(Gato), Box::new(Loro(String::from("hola")))];
    let texto: Vec<String> = coro.iter().map(|v| v.habla()).collect();
    println!("{}", texto.join("-"));
}
```,
  respuesta: (imprime: "miau-hola"),
  explicacion: "Each element of the `Vec` answers with its own implementation; `join` joins them with a hyphen.")

#reto("po-r4", "arreglar", "`Entrada::publicar` allows publishing an entry that is still a draft. Make it so that it can only be published if it is under review.")

#ejercicio("po-e1", "A screen of components",
  enunciado: "Define the trait `Componente` with `fn ancho(&self) -> usize` and the structs `Etiqueta(String)` and `Boton(String)` (the button measures the label + 2). Complete `ancho_total(&[Box<dyn Componente>]) -> usize`.",
  pistas: ("`iter().map(|c| c.ancho()).sum()`.", "Use `chars().count()` for the text width."))

#ejercicio("po-e2", "A traffic light",
  enunciado: "Define `enum Semaforo { Rojo, Verde, Amarillo }` with the method `siguiente(&self) -> Semaforo` (Rojo → Verde → Amarillo → Rojo) and `segundos(&self) -> u32` (30, 25, 5).",
  pistas: ("An exhaustive `match` in each method.",))

#ejercicio("po-e3", "Composition instead of inheritance",
  enunciado: "Complete `Empleado { nombre: String, base: f64, extra: Option<f64> }` with the method `sueldo(&self) -> f64` (base plus the extra, if there is one).",
  pistas: ("`unwrap_or(0.0)` on the extra.",))
