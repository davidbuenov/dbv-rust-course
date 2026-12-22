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

#dialogo(
  ("baby", "duda", [Dad, I already know Python. Why would I want another language that complains about everything?]),
  ("rust", [So that the compiler finds your mistakes instead of your users at three in the morning. And it does not complain: it _warns_. There is a difference.]),
  ("baby", "contento", [Then let it warn this one, who is only just starting. I already know it all.]),
  ("rust", "contento", [We will see in chapter 4, son. That is where we all learn a little humility.]),
)

#comparacion("intro-k1", "\"Hello, world\"", ```rust
fn main() {
    println!("Hello, world");
}
```,
  salida: "Hello, world\n",
  python: (```python
print("Hello, world")
```, "Hello, world\n"),
  javascript: (```javascript
console.log("Hello, world");
```, "Hello, world\n"),
  csharp: (```csharp
Console.WriteLine("Hello, world");
```, "Hello, world\n"),
  java: (```java
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, world");
    }
}
```, "Hello, world\n"),
  cpp: (```cpp
#include <iostream>

int main() {
    std::cout << "Hello, world\n";
}
```, "Hello, world\n"),
  trampa: "Every Rust program starts at `fn main`, and `println!` has a `!` because it is a macro, not a function: the compiler checks the format string before anything runs.")

== Course map

Chapters 0 to 25 are drafts that the author is still reviewing; at the end you have the appendices and a glossary where you can look up any term.

#table(
  columns: (auto, 1fr),
  table.header([Chapter], [What it is about]),
  [1. First steps], [Installing Rust, `rustc`, `cargo` and your first project.],
  [2. A guessing game], [A complete program: input, randomness, loops and basic error handling.],
  [3. Common concepts], [Variables and mutability, types, functions, expressions and control flow.],
  [4. Understanding ownership], [The central idea of Rust: owners, moves, borrows and references.],
  [5. Reviewing code written by an AI], [What to check when the code compiles and the tests pass: `unwrap`, `unsafe`, dependencies and tools.],
  [6. Structs and methods], [Grouping data into your own types and giving them behavior.],
  [7. Enums and pattern matching], [Variants with data, `Option` and exhaustive `match`.],
  [8. Packages, crates and modules], [Organizing code and deciding what is public.],
  [9. Common collections], [`Vec`, `String` and `HashMap`.],
  [10. Error handling], [`panic!`, `Result`, the `?` operator and your own errors.],
  [11. Generics, traits and lifetimes], [Code for many types, shared behavior and how long borrows last.],
  [12. Automated tests], [Writing tests and knowing when they test nothing.],
  [13. Project: a command-line tool], [`minigrep`: separating the logic from input and output.],
  [14. Closures and iterators], [Anonymous functions and iterator chains.],
  [15. Cargo and crates.io], [Profiles, versions and how to decide which dependencies to accept.],
  [16. Smart pointers], [`Box`, `Rc` and `RefCell`.],
  [17. Fearless concurrency], [Threads, channels and shared state.],
  [18. Asynchronous programming], [Futures, executors and when to use `async`.],
  [19. Object orientation in Rust], [Encapsulation, trait objects and the state pattern.],
  [20. Patterns in depth], [Everything patterns can do.],
  [21. Advanced features], [`unsafe` from the inside, operators and macros.],
  [22. Final project: a web server], [Sockets, threads and security in a minimal server.],
  [23. Your first Tauri application], [A desktop application with a Rust core.],
  [24. Native applications], [Permissions, security and desktop details.],
  [25. Publishing on the Microsoft Store], [MSIX, other channels and the submission checklist.],
  [Appendices and glossary], [Keywords, operators, derivable traits, tools, editions and the course terms.],
)

Chapter 5 is the one that gives meaning to the rest: learning Rust today is, to a large extent, knowing how to review what an AI writes.
