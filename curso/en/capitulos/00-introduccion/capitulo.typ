#import "/comun/bloques.typ": *
#show: base

#capitulo("introduccion", "Introduction")

This course is for people who *already program* in another language. We will not explain what a variable is or what an `if` is for: we go straight to what makes Rust different and how it is written in practice. If you come from C++, Java, Python or JavaScript, almost everything will look familiar on the surface; what is new lies underneath.

== Rust in three ideas

- *No garbage collector and no virtual machine.* It compiles to native code and its performance is comparable to C and C++.
- *Memory safety is checked at compile time.* Dangling pointers, double frees and data races are compile errors, not failures that show up in production. The price is learning the rules of _ownership_ and borrowing, which are the core of chapters 3 and 4.
- *First-class tooling.* `cargo` builds, manages dependencies, runs tests and formats. The compiler's messages explain the error and even propose the fix.

#atribucion("rust-book", "estructura y enfoque del capítulo 1 y del capítulo 4; el modelo de permisos del capítulo 4 se adapta de la edición experimental de Brown University")

== How this course works

Each chapter mixes four things:

+ *Short theory*, with code you can *copy* or *open in the editor* to run and modify.
+ *Exercises with tests*: we give you starting code and some tests; it is solved when they all pass. There are hints, and the solution if you really need it.
+ *Challenges* of four kinds, which replace the classic quiz questions:
  - *Predict:* does it compile? What does it print?
  - *Point out:* on which line it fails.
  - *Fix:* make a piece of code pass its tests.
  - *Explain:* in your own words. Whether the tutor comments is optional.
+ *An optional tutor* (an AI assistant that you connect yourself). It first gives you a hint, then explains the error, and only gives you the solution if you ask for it.

Nothing is mandatory and nothing blocks your progress: you can skip challenges, look at the answer or keep reading. Your progress is saved only on your computer and you can delete it whenever you want.

== Where the code runs

If you have Rust installed (we will install it in chapter 1), the code is compiled and run *on your computer*. If not, you can use the official *Rust Playground*: in that case the editor's code is sent to an external service, and the application warns you before the first submission. Above the editor, the panel always tells you where the code is going to run.

Try it now. Open this program in the editor and run it:

#codigo("intro-c1", ejecutable: true, ```rust
fn main() {
    println!("2 + 3 * 4 = {}", 2 + 3 * 4);
}
```)

#reto("intro-r1", "predecir", "What does the program above print if you run it? Write only what appears on screen.",
  codigo: ```rust
fn main() {
    println!("2 + 3 * 4 = {}", 2 + 3 * 4);
}
```,
  respuesta: (imprime: "2 + 3 * 4 = 14"),
  explicacion: "Multiplication comes before addition, as in almost every language: 3 * 4 = 12 and 2 + 12 = 14. The braces {} inside the text are replaced by the value.",
  pistas: ("Look at operator precedence.",))

== Map of the first version

#table(
  columns: (auto, 1fr),
  table.header([Chapter], [What it is about]),
  [1. First steps], [Installing Rust, `rustc`, `cargo` and your first project.],
  [2. Guessing game], [A complete program: input, randomness, loops and basic error handling.],
  [3. Common concepts], [Variables and mutability, types, functions, expressions and control flow.],
  [4. Ownership], [The central idea of Rust: owners, moves, borrows and references.],
)

The following chapters of the book (structs, enums, collections, errors, generics, concurrency…) will arrive in future versions.
