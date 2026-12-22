#import "/comun/bloques.typ": *
#show: base

#capitulo("primeros-pasos", "First steps", numero: 1)

In this chapter you install Rust, compile a program by hand with `rustc` and create your first project with `cargo`, the tool you will use every day. By the end you will know what each command does and why a Rust program looks the way it does.

#atribucion("rust-book", "capítulo 1, «Getting Started»")

== Installing Rust with `rustup`

`rustup` installs and updates the compiler (`rustc`), `cargo` and the documentation. It is the recommended way on macOS, Linux and Windows.

On macOS and Linux, from a terminal:

```bash
curl --proto '=https' --tlsv1.2 https://sh.rustup.rs -sSf | sh
```

On Windows, download `rustup-init.exe` from #link("https://rustup.rs") and install the _Build Tools for Visual Studio_ if the installer asks for them: Rust uses them as its linker.

Check that everything is in place:

```bash
rustc --version
cargo --version
```

To update, or to open the official documentation offline:

```bash
rustup update
rustup doc --book
```

*A note about the edition.* This course uses the 2024 edition of Rust (since 1.85). An edition is a set of language changes that is switched on per project, and crates from different editions can be mixed without trouble.

== "Hello, world" with `rustc`

Before using `cargo`, it helps to see what the compiler does on its own. This is the complete program; open it in the editor and run it:

#codigo("pp-c1", ejecutable: true, ```rust
fn main() {
    println!("¡Hola, mundo!");
}
```)

Outside the application, you would save it as `main.rs` and run:

```bash
rustc main.rs
./main
```

Three lines, four things that already tell you what Rust is like:

- `fn main()` is the entry point. No arguments and the body between braces.
- `println!` ends in `!` because it is a *macro*, not a function. Macros are expanded at compile time: that is how `println!` accepts a variable number of arguments and checks the format string before anything runs.
- Statements end in `;`. Later you will see that this rule has an important exception: the last expression of a function.
- `rustc` produces a native, self-contained executable. You can hand it to another computer with the same operating system without it having Rust installed.

== Formatting what you print

`println!` uses braces as placeholders. The values go after it, and you can also put a variable's name inside the braces:

#codigo("pp-c2", ejecutable: true, ```rust
fn main() {
    let lenguaje = "Rust";
    let anio = 2015;
    println!("{} nació en {}", lenguaje, anio);
    println!("{lenguaje} nació en {anio}");
    println!("{0} {1} {0}", "a", "b");
}
```)

The three `println!` lines are equivalent in spirit: placeholders in order, variable names inside the text, and numbered placeholders that can be repeated. If the number of placeholders does not match the number of values, it does not compile: the error appears before anything runs.

#reto("pp-r1", "predecir", "What does this program print?",
  codigo: ```rust
fn main() {
    println!("{0} {1} {0}", "a", "b");
}
```,
  respuesta: (imprime: "a b a"),
  explicacion: "{0} and {1} are positions: the first argument is number 0. A numbered placeholder can be repeated, which is why the “a” appears twice.",
  pistas: ("Count from zero.",))

#ejercicio("pp-e1", "A greeting with formatting",
  enunciado: "Complete `saludo` so that it returns the text `Hola, <nombre>!`. For example, saludo(\"Ana\") must return \"Hola, Ana!\". (The greeting stays in Spanish because the tests compare the text exactly.) Use `format!`, which works like `println!` but returns a `String` instead of printing.",
  pistas: ("`format!` takes the same arguments as `println!`.", "`format!(\"Hola, {nombre}!\")`. Notice that the last expression of the function has no semicolon."))

#dialogo(
  ("baby", "contento", [In JavaScript I put whatever I want in a template, `${user.name}`, and done.]),
  ("rust", "serio", [And if you type `user.nmae`, you print "undefined" and nobody notices until a customer sees it. Here, if you put a variable that does not exist in `println!`, it does not compile.]),
  ("baby", "duda", [It will not even let me try?]),
  ("rust", "contento", [It lets you try as many times as you like. What it does not let you do is get it _wrong_ without noticing.]),
)

#comparacion("pp-k1", "Formatting what you print", ```rust
fn main() {
    let name = "Ana";
    let points = 30;
    println!("{name}: {points} points");
    println!("{:.2}", 3.14159);
    println!("[{:>5}]", 42);
}
```,
  salida: "Ana: 30 points\n3.14\n[   42]\n",
  python: (```python
name = "Ana"
points = 30
print(f"{name}: {points} points")
print(f"{3.14159:.2f}")
print(f"[{42:>5}]")
```, "Ana: 30 points\n3.14\n[   42]\n"),
  javascript: (```javascript
const name = "Ana";
const points = 30;
console.log(`${name}: ${points} points`);
console.log((3.14159).toFixed(2));
console.log(`[${String(42).padStart(5)}]`);
```, "Ana: 30 points\n3.14\n[   42]\n"),
  csharp: (```csharp
var name = "Ana";
var points = 30;
Console.WriteLine($"{name}: {points} points");
Console.WriteLine($"{3.14159:F2}");
Console.WriteLine($"[{42,5}]");
```, "Ana: 30 points\n3.14\n[   42]\n"),
  java: (```java
import java.util.Locale;

public class Main {
    public static void main(String[] args) {
        String name = "Ana";
        int points = 30;
        System.out.println(name + ": " + points + " points");
        System.out.println(String.format(Locale.ROOT, "%.2f", 3.14159));
        System.out.println(String.format("[%5d]", 42));
    }
}
```, "Ana: 30 points\n3.14\n[   42]\n"),
  trampa: "In Rust the format is checked at compile time: a `{}` without an argument, or a `{name}` that does not exist, is a compile error. In JavaScript, a misspelled name inside `${}` fails only when it runs, and in C# or Java the decimal separator depends on the system language (`3,14` on a Spanish computer) unless you fix it.")

== A project with `cargo`

For anything more than a single file we use *Cargo*: project manager, dependency manager and build tool. Create a project:

```bash
cargo new hola_cargo
cd hola_cargo
```

Cargo leaves this structure, already prepared for Git:

```text
hola_cargo/
├── Cargo.toml     # manifiesto: nombre, versión, edición y dependencias
├── .gitignore     # ignora target/
└── src/
    └── main.rs    # tu código
```

`Cargo.toml` is in TOML format and for now it is this short:

```toml
[package]
name = "hola_cargo"
version = "0.1.0"
edition = "2024"

[dependencies]
```

The commands you will use constantly:

#table(
  columns: (auto, 1fr),
  table.header([Command], [What it does]),
  [`cargo check`], [Checks that the code compiles without producing the executable. It is the fastest: use it while you type.],
  [`cargo build`], [Compiles in debug mode, into `target/debug/`.],
  [`cargo run`], [Compiles if anything changed and runs the program.],
  [`cargo build --release`], [Compiles with optimizations, into `target/release/`. It takes longer to compile and the result is much faster.],
  [`cargo test`], [Runs the tests. The exercises in this course are checked with tests.],
  [`cargo fmt` and `cargo clippy`], [Format the code with the standard style and analyze it for bad practices.],
)

== Compiler errors are your allies

Rust is strict, and in exchange its error messages are among the best there are: they say what happened, point to the line and column, and often propose the fix. Learning to read them is the most useful skill in the whole course. See what happens if you forget the `!` of a macro:

#reto("pp-r2", "predecir", "Does this program compile?",
  codigo: ```rust
fn main() {
    println("Hola");
}
```,
  respuesta: (compila: false),
  explicacion: "`println` without the `!` is not the macro: Rust looks for a function with that name and does not find it. The compiler's message says so and suggests adding the exclamation mark.",
  pistas: ("Review what the `!` at the end of `println!` means.",))

#reto("pp-r3", "senalar", "This program does not compile. On which line is the error the compiler points to? Write only the number.",
  codigo: ```rust
fn main() {
    let ciudad = "Málaga";
    let numero: i32 = "diez";
    println!("{ciudad} {numero}");
}
```,
  respuesta: (linea: 3),
  explicacion: "The declared type is i32 (an integer) and the value is a string: error E0308, mismatched types. Rust does not convert types on its own.",
  pistas: ("Look at the declared type and at the value it is given.",))

#reto("pp-r4", "arreglar", "This function does not compile: fix it so that it returns the greeting.")

#ejercicio("pp-e2", "A person's card",
  enunciado: "Complete `ficha` so that it returns the text `Nombre (edad años)`. For example, ficha(\"Ana\", 30) returns \"Ana (30 años)\". (The word “años” stays in Spanish because the tests compare the text exactly.)",
  pistas: ("Two placeholders in `format!`.", "`format!(\"{nombre} ({edad} años)\")`"))

#ejercicio("pp-e3", "A title with decorations",
  enunciado: "Complete `titulo` so that it returns the text between `== ` and ` ==`, in capital letters. For example, titulo(\"hola\") returns \"== HOLA ==\".",
  pistas: ("`String` and `&str` have a method to convert to uppercase.", "`to_uppercase()` returns a new `String`."))

#reto("pp-r5", "explicar", "Explain in your own words the difference between `cargo check` and `cargo build`, and when you would use each one.",
  explicacion: "`check` only checks that the code compiles (types and borrowing rules) and does not produce the executable, so it is much faster: it is for use while you type. `build` produces the binary and is used when you want to run or distribute it; with `--release` it also optimizes.")

With this, your environment is ready. In the next chapter you will write a real program: a guessing game with user input, random numbers and loops.
