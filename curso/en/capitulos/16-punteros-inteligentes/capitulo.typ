#import "/comun/bloques.typ": *
#show: base

#capitulo("punteros", "Smart pointers", numero: 16)

A smart pointer is a structure that behaves like a pointer and also _owns_ what it points to and cleans up when it ends. You already know two (`String` and `Vec`). Here `Box`, `Rc` and `RefCell` appear, exactly the types with which an AI “solves” borrow checker errors (chapter 5). Understanding them is what lets you tell when they are really needed.

#atribucion("rust-book", "capítulo 15, «Smart Pointers»")

== `Box<T>`: a value on the heap

#codigo("pi-c1", ejecutable: true, ```rust
#[derive(Debug)]
enum Lista {
    Cons(i32, Box<Lista>),
    Fin,
}

use Lista::{Cons, Fin};

fn suma(l: &Lista) -> i32 {
    match l {
        Cons(n, resto) => n + suma(resto),
        Fin => 0,
    }
}

fn main() {
    let l = Cons(1, Box::new(Cons(2, Box::new(Cons(3, Box::new(Fin))))));
    println!("{}", suma(&l));
}
```)

A type that contains itself would have infinite size; with `Box` the compiler knows it takes the size of a pointer. `Box` is also useful for storing a large value without copying it and for trait objects (`Box<dyn Trait>`).

#reto("pi-r1", "predecir", "Does this program compile?",
  codigo: ```rust
enum Lista {
    Cons(i32, Lista),
    Fin,
}

fn main() {
    let _l = Lista::Fin;
}
```,
  respuesta: (compila: false),
  explicacion: "`Lista` contains a `Lista` without limit: infinite size (error E0072, “recursive type has infinite size”). With `Box<Lista>` it does compile.",
  pistas: ("How much space would `Cons` take?",))

== `Rc<T>`: several owners

#codigo("pi-c2", ejecutable: true, ```rust
use std::rc::Rc;

fn main() {
    let datos = Rc::new(String::from("compartido"));
    println!("referencias: {}", Rc::strong_count(&datos));

    let a = Rc::clone(&datos);
    {
        let b = Rc::clone(&datos);
        println!("referencias: {} ({}, {})", Rc::strong_count(&datos), a, b);
    }
    println!("referencias: {}", Rc::strong_count(&datos));
}
```)

`Rc` (_reference counted_) allows several owners of the same thing in a single thread. `Rc::clone` does not copy the data: it increases a counter. When the counter reaches zero, the data is freed. It is _read-only_: inside an `Rc` you cannot mutate.

#reto("pi-r2", "predecir", "What does this program print?",
  codigo: ```rust
use std::rc::Rc;

fn main() {
    let a = Rc::new(5);
    let b = Rc::clone(&a);
    let c = Rc::clone(&b);
    drop(b);
    println!("{}", Rc::strong_count(&a) + *c);
}
```,
  respuesta: (imprime: "7"),
  explicacion: "There are three owners (`a`, `b`, `c`); `drop(b)` leaves two. The counter is 2 and `*c` is 5: 2 + 5 = 7.")

#dialogo(
  ("baby", "duda", [And who collects the garbage in Rust? You?]),
  ("rust", "serio", [Nobody. Each value is freed when its owner goes away. And if you need several owners, `Rc` keeps count.]),
  ("baby", "contento", [Like C++'s `shared_ptr`!]),
  ("rust", [Like `shared_ptr`, with the same catch: two `Rc`s pointing at each other are never freed. `Weak` is there to break the cycle.]),
)

#comparacion("pi-k1", "Several owners, one count", ```rust
use std::rc::Rc;

fn main() {
    let a = Rc::new(vec![1, 2, 3]);
    let b = Rc::clone(&a);
    println!("references: {}", Rc::strong_count(&a));
    drop(b);
    println!("references: {}", Rc::strong_count(&a));
}
```,
  salida: "references: 2\nreferences: 1\n",
  python: (```python
import weakref


class Data:
    pass


a = Data()
b = a
weakref.finalize(a, print, "freed")
del b
print("a remains")
del a
print("end")
```, "a remains\nfreed\nend\n"),
  cpp: (```cpp
#include <iostream>
#include <memory>
#include <vector>

int main() {
    auto a = std::make_shared<std::vector<int>>(std::vector<int>{1, 2, 3});
    auto b = a;
    std::cout << "references: " << a.use_count() << "\n";
    b.reset();
    std::cout << "references: " << a.use_count() << "\n";
}
```, "references: 2\nreferences: 1\n"),
  trampa: "`Rc<T>` counts references, like C++'s `std::shared_ptr` or CPython itself, and frees the value as soon as the count reaches zero, with no garbage collector. Java, C# and JavaScript use a collector: you do not know when something is freed. As in C++, two `Rc`s that point at each other are never freed; that is what `Weak` is for.")

== `RefCell<T>`: mutating with a run-time check

#codigo("pi-c3", ejecutable: true, ```rust
use std::cell::RefCell;
use std::rc::Rc;

fn main() {
    let lista = Rc::new(RefCell::new(vec![1, 2]));
    let otra = Rc::clone(&lista);

    otra.borrow_mut().push(3);
    println!("{:?}", lista.borrow());

    let lectura = lista.borrow();
    println!("{}", lista.try_borrow_mut().is_err());
    println!("{}", lectura.len());
}
```)

`RefCell` moves the borrowing rules from compile time to run time: if you break them, there is a `panic`. Combined with `Rc` it allows “several owners that also modify”, and that is when it is worth asking whether the design could not be simplified.

#reto("pi-r3", "senalar", "This program does not compile. On which line is the error? Write only the number.",
  codigo: ```rust
use std::rc::Rc;

fn main() {
    let a = Rc::new(vec![1, 2]);
    a.push(3);
    println!("{:?}", a);
}
```,
  respuesta: (linea: 5),
  explicacion: "An `Rc` only gives read access: there may be other owners. To modify, you have to wrap the value in a `RefCell` (or use `Rc::get_mut` if you are the only owner).",
  pistas: ("What permission does an `Rc` give over its content?",))

== Cycles and leaks

An `Rc` cycle (A points to B and B to A) never reaches zero and the memory is not freed: a memory _leak_. Rust considers it “safe” (it is not an invalid access), so the compiler does not prevent it. `Weak<T>` is a reference that does not add to the counter and avoids the cycle.

#reto("pi-r4", "explicar", "An AI hands you a tree structure where each node is `Rc<RefCell<Nodo>>` and the child stores another `Rc` to the parent. What is the problem and how is it fixed?",
  explicacion: "Parent and child point to each other with `Rc`: no counter reaches zero and the tree is never freed (a leak). The link to the parent must be `Weak<RefCell<Nodo>>`. You also have to check whether `RefCell` (shared mutation) was needed or references or an index-based design were enough.")

#reto("pi-r5", "arreglar", "`Pila` stores the values in a `Vec` but `ver_cima` returns a copy of the `String`. Change its return type to return a reference and not copy.")

#ejercicio("pi-e1", "A stack with `Box`",
  enunciado: "Complete `Lista` (a linked list with `Box`): `nueva()`, `apilar(i32)`, `desapilar() -> Option<i32>` and `longitud()`.",
  pistas: ("`Option<Box<Nodo>>` represents “there may be no next one”.", "`take()` takes the value out of an `Option` leaving `None`."))

#ejercicio("pi-e2", "A shared counter",
  enunciado: "Complete `contador_compartido() -> (Rc<RefCell<u32>>, Rc<RefCell<u32>>)`: two handles to the same counter, which starts at 0.",
  pistas: ("Create one and clone it with `Rc::clone`.",))

#ejercicio("pi-e3", "How many owners",
  enunciado: "Complete `dueños(&Rc<String>) -> usize`: how many owners the value has at that moment.",
  pistas: ("`Rc::strong_count`.",))
