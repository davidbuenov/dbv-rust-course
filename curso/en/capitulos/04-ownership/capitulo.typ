#import "/comun/bloques.typ": *
#show: base

#capitulo("ownership", "Understanding ownership", numero: 4)

*Ownership* is the most distinctive idea in Rust: it is what lets it free memory without the programmer doing it by hand (as in C) and without a garbage collector at run time (as in Java, Go or Python). The rules are checked at compile time. If it compiles, there are no accesses to memory that has already been freed and no double frees; and it costs nothing at run time.

#atribucion("rust-book", "capítulo 4, «Understanding Ownership»")
#atribucion("brown", "el modelo de permisos R / W / O y su forma de explicar los préstamos")

== The stack and the heap

You already know both areas from other languages. The *stack* holds values of known size, and entering and leaving a function is just moving a pointer. The *heap* holds data whose size is decided at run time (a `String` that grows, a `Vec`): asking for space costs more, and it is reached through a pointer kept on the stack.

The question Rust answers is: who frees that piece of the heap, and when? The answer is three rules.

== The three rules

+ Each value has a single variable that is its *owner*.
+ There can only be one owner at a time.
+ When the owner goes out of scope, the value is freed (Rust automatically calls `drop`).

#codigo("ow-c1", ejecutable: true, ```rust
fn main() {
    {
        let s = String::from("hola"); // s is the owner
        println!("{s}");
    } // s goes out of scope here: the memory is freed
    println!("Fuera del bloque, el String ya no existe");
}
```)

== Move, copy and clone

Assigning a heap value to another variable does not copy the data: it _transfers ownership_. See what happens in memory, step by step:

#diagrama("ow-d1", "Moving a String",
  (
    (leyenda: "After let s1 = String::from(\"hola\"), s1 is on the stack and holds a pointer to the text “hola”, which lives on the heap.",
     stack: (("s1", "ptr", "new"),), heap: (("0x1", "hola"),)),
    (leyenda: "After let s2 = s1, ownership passes to s2. s1 is marked as moved and can no longer be used; the text on the heap has not been copied.",
     stack: (("s1", "—", "moved"), ("s2", "ptr", "new")), heap: (("0x1", "hola"),)),
    (leyenda: "When the scope ends only s2 frees the text. With a single owner there is no double free.",
     stack: (), heap: ()),
  ))

That is why this does not compile: what is used afterwards no longer belongs to `s1`.

#reto("ow-r1", "predecir", "Does this program compile?",
  codigo: ```rust
fn main() {
    let s1 = String::from("hola");
    let s2 = s1;
    println!("{s1} {s2}");
}
```,
  respuesta: (compila: false),
  explicacion: "`let s2 = s1` _moves_ the `String`: `s1` stops being valid. Using it in the `println!` is a compile error (E0382, “borrow of moved value”).",
  pistas: ("Who owns the text after the second line?",))

Integers and other simple types are not moved, they are *copied*: they are small, they live entirely on the stack and copying them is cheap. They are said to implement the `Copy` trait. This is the case for integers, floats, booleans, `char`s and tuples made only of `Copy` types.

#reto("ow-r2", "predecir", "Does this program compile?",
  codigo: ```rust
fn main() {
    let x = 5;
    let y = x;
    println!("{x} {y}");
}
```,
  respuesta: (compila: true),
  explicacion: "An `i32` implements `Copy`: `let y = x` makes a copy and `x` remains valid. The difference with `String` is that the latter has data on the heap that somebody has to own.",
  pistas: ("Compare with the previous challenge: does the type change?",))

If you really want two independent copies of a heap value, you ask for it yourself: that is `clone`, and since it can be expensive, it is written in plain sight.

#diagrama("ow-d2", "Cloning a String",
  (
    (leyenda: "After let s1 = String::from(\"hola\"), s1 points to the text “hola” on the heap.",
     stack: (("s1", "ptr", "new"),), heap: (("0x1", "hola"),)),
    (leyenda: "After let s2 = s1.clone() there are two different “hola” texts on the heap: s1 points to one and s2 to the other. Both variables are valid.",
     stack: (("s1", "ptr"), ("s2", "ptr", "new")), heap: (("0x1", "hola"), ("0x2", "hola", "copy"))),
  ))

#codigo("ow-c2", ejecutable: true, ```rust
fn main() {
    let a = String::from("hola");
    let b = a.clone();
    println!("a = {a}, b = {b}");
}
```)

#dialogo(
  ("baby", "contento", [In Python I do `w = v` and now I have two lists. Super easy.]),
  ("rust", [No: you have _two names for the same list_; you touch one and the other changes. Here the list has a single owner, and assigning it hands it over to `w`.]),
  ("baby", "susto", [And `v`?]),
  ("rust", "serio", [`v` is no longer valid. If you want two lists, ask for a copy with `clone()`. So that the cost is visible.]),
  ("baby", "serio", [I knew that, all right? I was asking for the student.]),
)

#comparacion("ow-k1", "Assigning a list to another variable", ```rust
fn main() {
    let v = vec![1, 2, 3];
    let w = v;
    println!("{:?} {:?}", v, w);
}
```,
  compila: false,
  python: (```python
v = [1, 2, 3]
w = v
w.append(4)
print(v)
```, "[1, 2, 3, 4]\n"),
  javascript: (```javascript
const v = [1, 2, 3];
const w = v;
w.push(4);
console.log(v);
```, "[ 1, 2, 3, 4 ]\n"),
  csharp: (```csharp
var v = new List<int> { 1, 2, 3 };
var w = v;
w.Add(4);
Console.WriteLine(string.Join(", ", v));
```, "1, 2, 3, 4\n"),
  java: (```java
import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> v = new ArrayList<>(List.of(1, 2, 3));
        List<Integer> w = v;
        w.add(4);
        System.out.println(v);
    }
}
```, "[1, 2, 3, 4]\n"),
  cpp: (```cpp
#include <iostream>
#include <vector>

int main() {
    std::vector<int> v{1, 2, 3};
    auto w = v;
    w.push_back(4);
    std::cout << v.size() << " " << w.size() << "\n";
}
```, "3 4\n"),
  trampa: "In Python, JavaScript, C# and Java, `w = v` gives another name to the _same_ list; in C++ it copies the whole thing. Rust does neither: it _moves_ the list into `w`, and `v` is no longer valid (error E0382). If you want a copy, `v.clone()`.")

== Ownership and functions

Passing a value to a function works like an assignment: it moves or copies. After calling `consumir(nombre)`, the function is the owner, and frees the value when it finishes.

#reto("ow-r3", "senalar", "This program does not compile. On which line is the error? Write only the number.",
  codigo: ```rust
fn consumir(s: String) {
    println!("{s}");
}

fn main() {
    let nombre = String::from("Ana");
    consumir(nombre);
    println!("{nombre}");
}
```,
  respuesta: (linea: 8),
  explicacion: "`consumir(nombre)` moves the `String` into the function, which frees it when it ends. Line 8 tries to use `nombre`, which no longer belongs to `main`.",
  pistas: ("Look for the line that uses something that has already been handed over.",))

Returning the value is a way of giving ownership back, but doing it on every call is awkward. The usual approach is to *borrow*.

== References and borrowing

A *reference* (`&T`) lets you use a value without being its owner. Creating one is called _borrowing_, and the value still belongs to its owner:

#codigo("ow-c3", ejecutable: true, ```rust
fn longitud(texto: &String) -> usize {
    texto.len()
}

fn main() {
    let nombre = String::from("Ana");
    let n = longitud(&nombre);
    println!("«{nombre}» tiene {n} caracteres");
}
```)

References are immutable by default. To modify what you have borrowed you have to ask for a mutable reference, `&mut T`, and the owner has to be `mut`:

#codigo("ow-c4", ejecutable: true, ```rust
fn saluda(texto: &mut String) {
    texto.push_str(", mundo");
}

fn main() {
    let mut mensaje = String::from("hola");
    saluda(&mut mensaje);
    println!("{mensaje}");
}
```)

There is one restriction, and it is what makes Rust a safe language: at any given moment you can have *either* any number of immutable references, *or* a single mutable one; never both. It is the rule _“many readers, or one writer”_. It prevents data races at compile time.

#reto("ow-r4", "predecir", "Does this program compile?",
  codigo: ```rust
fn main() {
    let mut s = String::from("hola");
    let a = &mut s;
    let b = &mut s;
    a.push('!');
    b.push('?');
}
```,
  respuesta: (compila: false),
  explicacion: "Two mutable references alive at the same time on `s`: error E0499. `a` is still used on line 5, when `b` already exists.",
  pistas: ("Until which line is `a` still alive?",))

=== The permissions the compiler sees

To reason about _why_ the compiler accepts or rejects something, it helps to think of three permissions that every variable and every place has over its value: *R* (read), *W* (write) and *O* (own: move or free). A normal `let` variable has `R` and `O`; with `let mut`, also `W`. The important thing is that *borrowing temporarily removes permissions, and they come back as soon as the reference stops being used*:

#diagrama("ow-d3", "Permissions when lending a vector",
  (
    (leyenda: "After let mut v = vec![1, 2, 3]: v is the owner and has all three permissions, R W O.",
     stack: (("v", "R W O"),), heap: (("0x1", "1, 2, 3"),)),
    (leyenda: "After let primero = &v[0]: v loses W and O while primero is in use and keeps only R; the reference primero can read.",
     stack: (("v", "R", "borrowed"), ("primero", "R")), heap: (("0x1", "1, 2, 3"),)),
    (leyenda: "After the last use of primero, the borrow ends and v gets R W O back: it can now do v.push(4).",
     stack: (("v", "R W O", "recovered"),), heap: (("0x1", "1, 2, 3"),)),
  ),
  columnas: ("Variables and permissions", "Values on the heap"), vacios: ("(none)", "(nothing)"))

The compiler looks at _how far_ each reference is used, not at where the block ends. This is called _non-lexical lifetimes_ (NLL), and it is the reason many programs that look dangerous compile.

#reto("ow-r5", "predecir", "Does this program compile?",
  codigo: ```rust
fn main() {
    let mut v = vec![1, 2, 3];
    let primero = &v[0];
    println!("{primero}");
    v.push(4);
}
```,
  respuesta: (compila: true),
  explicacion: "`primero` is used for the last time in the `println!`. After that, the borrow ends and `v` gets its write permission back, so `v.push(4)` is valid. If the `println!` came _after_ the `push`, it would not compile: that is the example in the diagram.",
  pistas: ("On which line is `primero` used for the last time?",))

=== Dangling references

If a reference could outlive the value it points to, it would point to freed memory: a dangling reference. Rust does not allow it:

#reto("ow-r6", "senalar", "This program does not compile. On which line is the error? Write only the number.",
  codigo: ```rust
fn main() {
    let r;
    {
        let x = 5;
        r = &x;
    }
    println!("{r}");
}
```,
  respuesta: (linea: 5),
  explicacion: "`x` ends on line 6 and `r` is used afterwards, on line 7. The compiler points to where the reference is taken, on line 5: “`x` does not live long enough” (E0597).",
  pistas: ("The error is marked where the reference is created, not where it is used afterwards.",))

== Slices

A *slice* is a reference to a contiguous stretch of a collection: `&str` for text and `&[T]` for lists. It owns nothing, it only looks.

#codigo("ow-c5", ejecutable: true, ```rust
fn main() {
    let frase = String::from("hola mundo");
    let hola = &frase[0..4];
    let mundo = &frase[5..];
    println!("{hola}|{mundo}");

    let numeros = [10, 20, 30, 40];
    let medio = &numeros[1..3];
    println!("{:?}", medio);
}
```)

A `&str` is, precisely, a slice of text, and that is why literals such as `"hola"` have type `&str`. When writing functions it is better to accept `&str` instead of `&String`: it accepts both.

#reto("ow-r7", "arreglar", "The function `longitud` takes the text by value and consumes it. The tests want to borrow it: fix it.")

#ejercicio("ow-e1", "The first word",
  enunciado: "Complete `primera_palabra` so that it returns a slice with the first word of a text (up to the first space, or the whole text if there is none). The slice is a borrow of the input text: no new `String` is created.",
  pistas: ("Go through `s.as_bytes()` with `enumerate()` and look for the byte `b' '`.", "When you find the space at position `i`, return `&s[..i]`; otherwise, return `&s[..]`."))

#ejercicio("ow-e2", "Adding a suffix",
  enunciado: "Complete `anadir_sufijo` so that it appends `sufijo` to the end of the text lent to it mutably. It returns nothing: it modifies the original.",
  pistas: ("`String` has a `push_str` method that appends a `&str`.", "The parameter is `&mut String`: you do not need `*` to call the method."))

#ejercicio("ow-e3", "Take and give back",
  enunciado: "Complete `agregar`: it receives a vector (it is handed over, it is its own), adds an element at the end and returns it.",
  pistas: ("To modify a parameter that you own, declare the parameter as `mut v`.", "`v.push(x)` and then `v` as the last expression."))

#reto("ow-r8", "explicar", "Explain in your own words how Rust manages to free memory without the programmer doing it by hand and without a garbage collector. What happens if you forget to borrow and hand the value over?",
  explicacion: "The compiler knows at every point who owns each value (there is only one) and where its scope ends, so it inserts the freeing (`drop`) at that point itself: no collector and no `free` are needed. If you hand a value over (move it) to a function or to another variable, the previous owner can no longer use it, and the compiler rejects it if you try: that is why you borrow with `&`/`&mut` when you only want to use it for a while.")

With ownership you have the foundation for the rest of the language: structs, enums and collections hold data, and the same three rules say who owns them and what happens when you pass them from hand to hand.
