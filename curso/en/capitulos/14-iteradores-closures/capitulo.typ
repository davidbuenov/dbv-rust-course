#import "/comun/bloques.typ": *
#show: base

#capitulo("iteradores", "Closures and iterators", numero: 14)

Two functional ideas that Rust incorporates without sacrificing speed. A _closure_ is an anonymous function that can capture variables from its environment. An _iterator_ produces values one by one and is chained with adapters (`map`, `filter`…), which the compiler usually turns into a loop as fast as one written by hand.

#atribucion("rust-book", "capítulo 13, «Functional Language Features: Iterators and Closures»")

== Closures

#codigo("it-c1", ejecutable: true, ```rust
fn main() {
    let iva = 0.21;
    let con_iva = |precio: f64| precio * (1.0 + iva);

    println!("{:.2}", con_iva(100.0));

    let mut contador = 0;
    let mut incrementar = || {
        contador += 1;
        contador
    };
    incrementar();
    incrementar();
    println!("{contador}");
}
```)

A closure captures what it needs in the least demanding way possible: by reference, by mutable reference or by value. That mode decides whether it implements `Fn`, `FnMut` or `FnOnce`. With `move` you force capture by value (essential when passing closures to another thread).

#reto("it-r1", "predecir", "Does this program compile?",
  codigo: ```rust
fn main() {
    let texto = String::from("hola");
    let consumir = move || println!("{texto}");
    consumir();
    println!("{texto}");
}
```,
  respuesta: (compila: false),
  explicacion: "`move` takes `texto` into the closure. After that, `main` no longer owns it and the last `println!` uses a moved value. If you only wanted to read it, remove `move` and the closure will borrow it.",
  pistas: ("Who owns `texto` after the `move`?",))

== Iterators

#codigo("it-c2", ejecutable: true, ```rust
fn main() {
    let numeros = vec![1, 2, 3, 4, 5, 6];

    let pares_al_cuadrado: Vec<i32> = numeros
        .iter()
        .filter(|n| *n % 2 == 0)
        .map(|n| n * n)
        .collect();

    let suma: i32 = numeros.iter().sum();
    let primero_grande = numeros.iter().find(|n| **n > 4);

    println!("{pares_al_cuadrado:?} {suma} {primero_grande:?}");
}
```)

Adapters are _lazy_: `filter` and `map` do nothing until a _consumer_ (`collect`, `sum`, `for`) pulls on the iterator. There are three ways to walk a collection: `iter()` (references), `iter_mut()` (mutable references) and `into_iter()` (consumes the collection and gives the values).

#reto("it-r2", "predecir", "What does this program print?",
  codigo: ```rust
fn main() {
    let v = vec![1, 2, 3];
    let w: Vec<i32> = v.iter().map(|x| x * 10).filter(|x| *x > 10).collect();
    println!("{:?}", w);
}
```,
  respuesta: (imprime: "[20, 30]"),
  explicacion: "First everything is multiplied by 10 (10, 20, 30) and then what is greater than 10 is kept (20 and 30). The order of the adapters matters.")

#reto("it-r3", "senalar", "This program does not compile. On which line is the error? Write only the number.",
  codigo: ```rust
fn main() {
    let v = vec![1, 2, 3];
    let it = v.into_iter();
    println!("{:?}", v);
    println!("{}", it.count());
}
```,
  respuesta: (linea: 4),
  explicacion: "`into_iter()` consumes the vector: the iterator takes it. After that, `v` no longer exists and line 4 uses it. With `iter()` it is only borrowed and `v` would still be valid.",
  pistas: ("What does `into_iter` do with the ownership of the vector?",))

#dialogo(
  ("baby", "susto", [I wrote a `map` with a `println!` inside and it prints nothing! It is broken!]),
  ("rust", [It is not broken: it is lazy. An iterator does nothing until someone consumes it, with `collect`, `sum` or a `for`.]),
  ("baby", "serio", [Like you on Mondays.]),
  ("rust", "contento", [Exactly. And the compiler warns you if you create an iterator and do not use it. Nobody warns me.]),
)

#comparacion("it-k1", "Filtering and transforming", ```rust
fn main() {
    let v = vec![1, 2, 3, 4, 5, 6];
    let evens: Vec<i32> = v.iter().filter(|&&x| x % 2 == 0).map(|x| x * 10).collect();
    println!("{:?}", evens);
    let _unconsumed = v.iter().map(|x| {
        println!("never printed");
        x * 2
    });
}
```,
  salida: "[20, 40, 60]\n",
  python: (```python
v = [1, 2, 3, 4, 5, 6]
evens = [x * 10 for x in v if x % 2 == 0]
print(evens)
unconsumed = map(lambda x: print("never printed"), v)
```, "[20, 40, 60]\n"),
  javascript: (```javascript
const v = [1, 2, 3, 4, 5, 6];
const evens = v.filter((x) => x % 2 === 0).map((x) => x * 10);
console.log(evens);
const consumed = v.map((x) => x * 2);
console.log(consumed.length);
```, "[ 20, 40, 60 ]\n6\n"),
  csharp: (```csharp
var v = new List<int> { 1, 2, 3, 4, 5, 6 };
var evens = v.Where(x => x % 2 == 0).Select(x => x * 10);
Console.WriteLine(string.Join(", ", evens));
var unconsumed = v.Select(x => { Console.WriteLine("never printed"); return x * 2; });
```, "20, 40, 60\n"),
  java: (```java
import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> v = List.of(1, 2, 3, 4, 5, 6);
        List<Integer> evens = v.stream().filter(x -> x % 2 == 0).map(x -> x * 10).toList();
        System.out.println(evens);
        var unconsumed = v.stream().map(x -> { System.out.println("never printed"); return x * 2; });
    }
}
```, "[20, 40, 60]\n"),
  trampa: "Rust adapters (`map`, `filter`) are lazy, like Java `Stream`s, LINQ in C# or `map` in Python: they do nothing until something consumes the iterator (`collect`, `sum`, a `for`). In JavaScript, an array's `filter` and `map` run right away and create a new array at each step.")

== Iterators versus loops

An `iter().filter().map().sum()` chain usually compiles to the same machine code as the hand-written loop (_zero-cost abstraction_), and avoids indices: with them, the overflows of `v[i]` disappear. In exchange, a long chain can be hard to read: if it needs three comments, a loop is better.

#reto("it-r4", "arreglar", "`suma_de_cuadrados_pares` uses a loop with indices; do it with iterators and no indices.")

#reto("it-r5", "explicar", "An AI turns a loop into a chain with `.clone()` at every stage “so that it compiles”. What would you review?",
  explicacion: "It is almost always due to mixing `iter()` (references) with operations that expect values. You would have to see whether a single `copied()` or `cloned()` at the start was enough, or whether `into_iter()` avoided copying. Cloning every element at every stage multiplies the allocations for no reason.")

#ejercicio("it-e1", "The long names",
  enunciado: "Complete `largos(&[&str], minimo: usize) -> Vec<String>`: the names with at least `minimo` characters, in uppercase.",
  pistas: ("`filter`, `map` and `collect`.", "`chars().count()` counts characters, `len()` counts bytes."))

#ejercicio("it-e2", "Product of the odd numbers",
  enunciado: "Complete `producto_impares(&[i64]) -> i64`. If there are no odd numbers, 1.",
  pistas: ("`product()` of an empty iterator is 1.",))

#ejercicio("it-e3", "A call counter",
  enunciado: "Complete `crear_contador() -> impl FnMut() -> u32` that returns a closure that, on each call, gives the next number starting at 1.",
  pistas: ("The closure needs `move` to take the variable.",))
