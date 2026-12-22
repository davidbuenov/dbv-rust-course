#import "/comun/bloques.typ": *
#show: base

#capitulo("genericos", "Generics, traits and lifetimes", numero: 11)

Three tools for writing code that works for many types without repeating it. _Generics_ say “for any type `T`”, _traits_ (`trait`) say “a type that knows how to do this”, and _lifetimes_ explain how long a borrow lasts. All three are checked at compile time and cost nothing at run time.

#atribucion("rust-book", "capítulo 10, «Generic Types, Traits, and Lifetimes»")

== Generics

#codigo("ge-c1", ejecutable: true, ```rust
fn mayor<T: PartialOrd + Copy>(lista: &[T]) -> Option<T> {
    let mut it = lista.iter();
    let mut m = *it.next()?;
    for &x in it {
        if x > m {
            m = x;
        }
    }
    Some(m)
}

fn main() {
    println!("{:?}", mayor(&[3, 9, 4]));
    println!("{:?}", mayor(&[1.5, 0.2]));
    println!("{:?}", mayor::<char>(&[]));
}
```)

`T: PartialOrd + Copy` is a _bound_: the function only accepts types that can be compared and copied. Without it, `x > m` would not compile, because not all types can be compared.

#reto("ge-r1", "predecir", "Does this program compile?",
  codigo: ```rust
fn mayor<T>(a: T, b: T) -> T {
    if a > b { a } else { b }
}

fn main() {
    println!("{}", mayor(3, 5));
}
```,
  respuesta: (compila: false),
  explicacion: "`T` can be any type, and not all of them support `>`. The bound `T: PartialOrd` has to be declared. The compiler checks the generic function _once_, not at every use.",
  pistas: ("What does `T` promise the function?",))

== Traits

#codigo("ge-c2", ejecutable: true, ```rust
trait Saludar {
    fn nombre(&self) -> String;

    fn saludo(&self) -> String {
        format!("Hola, {}", self.nombre())
    }
}

struct Persona(String);
struct Robot(u32);

impl Saludar for Persona {
    fn nombre(&self) -> String { self.0.clone() }
}

impl Saludar for Robot {
    fn nombre(&self) -> String { format!("RX-{}", self.0) }
    fn saludo(&self) -> String { String::from("BIP") }
}

fn presentar(x: &impl Saludar) -> String {
    x.saludo()
}

fn main() {
    println!("{}", presentar(&Persona(String::from("Ana"))));
    println!("{}", presentar(&Robot(7)));
}
```)

A trait defines a behavior; it can bring a default implementation. `&impl Saludar` accepts any type that implements it. There are two ways to use them: _generics_ (the compiler generates one version per type, fast) and _trait objects_ (`&dyn Saludar`, a single version with the decision made at run time, for collections of mixed types).

#reto("ge-r2", "predecir", "What does this program print?",
  codigo: ```rust
trait Animal {
    fn sonido(&self) -> &'static str { "..." }
}
struct Perro;
struct Pez;
impl Animal for Perro {
    fn sonido(&self) -> &'static str { "guau" }
}
impl Animal for Pez {}

fn main() {
    let zoo: Vec<Box<dyn Animal>> = vec![Box::new(Perro), Box::new(Pez)];
    for a in &zoo {
        print!("{} ", a.sonido());
    }
}
```,
  respuesta: (imprime: "guau ..."),
  explicacion: "`Perro` redefines `sonido`; `Pez` uses the default method. With `dyn Animal` different types can be mixed in the same `Vec`.")

#dialogo(
  ("baby", "contento", [In JavaScript my `largest` function works for anything: numbers, strings, whatever you throw at it. Yours surely does not.]),
  ("rust", "duda", [And what does it return if you throw `[3, "a"]` at it?]),
  ("baby", "duda", […The numbers win?]),
  ("rust", "serio", [It returns 3 and does not warn you that it makes no sense. Here the generic states what it needs, `T: PartialOrd`, and the compiler checks every call: with `[3, "a"]` it does not even compile.]),
)

#comparacion("ge-k1", "A function for any comparable type", ```rust
fn largest<T: PartialOrd + Copy>(list: &[T]) -> T {
    let mut m = list[0];
    for &x in list {
        if x > m {
            m = x;
        }
    }
    m
}

fn main() {
    println!("{}", largest(&[3, 7, 2]));
    println!("{}", largest(&[1.5, 0.5]));
    // largest(&[3, "a"]); // does not compile: not the same type
}
```,
  salida: "7\n1.5\n",
  python: (```python
def largest(list):
    m = list[0]
    for x in list:
        if x > m:
            m = x
    return m


print(largest([3, 7, 2]))
print(largest([1.5, 0.5]))
try:
    largest([3, "a"])
except TypeError:
    print("TypeError at run time")
```, "7\n1.5\nTypeError at run time\n"),
  javascript: (```javascript
function largest(list) {
    let m = list[0];
    for (const x of list) if (x > m) m = x;
    return m;
}

console.log(largest([3, 7, 2]));
console.log(largest([1.5, 0.5]));
console.log(largest([3, "a"]));
```, "7\n1.5\n3\n"),
  csharp: (```csharp
Console.WriteLine(Largest(new[] { 3, 7, 2 }));
Console.WriteLine(Largest(new[] { 1.5, 0.5 }));

static T Largest<T>(T[] list) where T : IComparable<T>
{
    var m = list[0];
    foreach (var x in list) if (x.CompareTo(m) > 0) m = x;
    return m;
}
```, "7\n1.5\n"),
  java: (```java
public class Main {
    static <T extends Comparable<T>> T largest(T[] list) {
        T m = list[0];
        for (T x : list) if (x.compareTo(m) > 0) m = x;
        return m;
    }

    public static void main(String[] args) {
        System.out.println(largest(new Integer[] { 3, 7, 2 }));
        System.out.println(largest(new Double[] { 1.5, 0.5 }));
    }
}
```, "7\n1.5\n"),
  cpp: (```cpp
#include <iostream>
#include <vector>

template <typename T>
T largest(const std::vector<T>& list) {
    T m = list[0];
    for (const T& x : list) if (x > m) m = x;
    return m;
}

int main() {
    std::cout << largest(std::vector<int>{3, 7, 2}) << "\n";
    std::cout << largest(std::vector<double>{1.5, 0.5}) << "\n";
}
```, "7\n1.5\n"),
  trampa: "In Rust, a generic declares what it needs (`T: PartialOrd`) and the compiler checks every call, like `where T : IComparable<T>` in C# or `<T extends Comparable<T>>` in Java. In Python the check comes at run time, and in JavaScript it never comes: it compares 3 with \"a\", gets false and returns 3.")

== Lifetimes

#codigo("ge-c3", ejecutable: true, ```rust
fn mas_larga<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

fn main() {
    let x = String::from("rust");
    let r;
    {
        let y = String::from("ferrocarril");
        r = mas_larga(&x, &y).to_string();
    }
    println!("{r}");
}
```)

`'a` does not change how long anything lives: it _describes_ a relationship. Here it says “the result lives, at most, as long as the shorter of the two arguments”. That is why we return an owned `String` (`to_string`) before `y` ends.

#reto("ge-r3", "senalar", "This program does not compile. On which line is the error? Write only the number.",
  codigo: ```rust
fn mas_larga<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

fn main() {
    let r;
    {
        let y = String::from("corto");
        r = mas_larga("largo largo", &y);
    }
    println!("{r}");
}
```,
  respuesta: (linea: 9),
  explicacion: "`r` could point to `y`, which is destroyed when the block closes (line 10). The compiler detects it by relating the lifetimes: the borrow of `y` (line 9) does not live long enough.",
  pistas: ("When is `y` destroyed?",))

#reto("ge-r4", "arreglar", "`primera` returns a reference to a local variable. Make it return an owned `String`.")

#reto("ge-r5", "explicar", "An AI “fixes” a lifetime error by adding `'static` to all the parameters or by cloning everything. What problem does it introduce and what would you ask?",
  explicacion: "`'static` means “lives for the whole program”: it restricts the caller to passing only data that lasts forever (literals, leaked values), so it is usually a patch that changes the API without solving the real relationship between borrows. Cloning avoids the borrow, but changes the cost and may hide a design that could be improved. Ask: what relationship between inputs and output was meant to be expressed?")

#ejercicio("ge-e1", "The smallest in a list",
  enunciado: "Complete `menor<T: PartialOrd + Copy>(&[T]) -> Option<T>`.",
  pistas: ("It is the `mayor` function with the comparison inverted.",))

#ejercicio("ge-e2", "A trait of your own",
  enunciado: "Define the trait `Area` with `fn area(&self) -> f64` and implement it for `Cuadrado(f64)` and `Rectangulo(f64, f64)`.",
  pistas: ("Two `impl Area for ...` blocks.",))

#ejercicio("ge-e3", "The longest word",
  enunciado: "Complete `mas_larga<'a>(&'a str, &'a str) -> &'a str`: the longer one, or the first if they tie.",
  pistas: ("It is an `if` with `len()`.",))
