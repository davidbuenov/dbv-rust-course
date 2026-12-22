#import "/comun/bloques.typ": *
#show: base

#capitulo("cargo", "Cargo and crates.io", numero: 15)

`cargo` is Rust's project manager: it creates, builds, tests, documents and publishes. Here you learn the essentials for working with it and, above all, for deciding which dependencies to accept, which is the part of chapter 5 that prevents the most security problems.

#atribucion("rust-book", "capítulo 14, «More about Cargo and Crates.io»")

== Build profiles

#codigo("ca-c1", ejecutable: false, ```toml
[profile.dev]
opt-level = 0          # compila rápido, sin optimizar

[profile.release]
opt-level = 3          # optimiza al máximo
overflow-checks = true # opcional: mantiene la comprobación de desbordamiento
```)

Two profiles: `cargo build` uses `dev` and `cargo build --release` uses `release`. A difference that matters: *by default, integer overflows only stop the program in `dev`*; in `release` the number wraps around without warning (chapter 5). You can change it with `overflow-checks = true`, or always use `checked_*`.

#reto("ca-r1", "predecir", "What does this program print?",
  codigo: ```rust
fn main() {
    let a: u8 = 255;
    println!("{}", a.wrapping_add(1));
}
```,
  respuesta: (imprime: "0"),
  explicacion: "`wrapping_add` wraps around explicitly: 255 + 1 = 256 = 0 in a `u8`. It is what would happen _without warning_ with `+` in `--release` if the checks are not enabled.")

#dialogo(
  ("baby", "contento", [Built with `--release`, my `255 + 1` on a `u8` gives 0 and does not complain! Faster and quieter!]),
  ("rust", "serio", [In development that same `+` panics. And if it wraps around in `--release`, it had better be because you asked.]),
  ("baby", "duda", [And how do I ask?]),
  ("rust", [By saying so: `wrapping_add` if you want the wrap, `checked_add` if you want to know whether it fits. So that what you meant can be read.]),
)

#comparacion("ca-k1", "Overflowing an integer", ```rust
fn main() {
    let x: u8 = 255;
    println!("{}", x.wrapping_add(1));
    println!("{:?}", x.checked_add(1));
}
```,
  salida: "0\nNone\n",
  python: (```python
x = 255
print(x + 1)
print(2**64 + 1)
```, "256\n18446744073709551617\n"),
  javascript: (```javascript
console.log(255 + 1);
console.log(2 ** 53 + 1);
```, "256\n9007199254740992\n"),
  csharp: (```csharp
int x = int.MaxValue;
Console.WriteLine(x + 1);
```, "-2147483648\n"),
  java: (```java
public class Main {
    public static void main(String[] args) {
        int x = Integer.MAX_VALUE;
        System.out.println(x + 1);
    }
}
```, "-2147483648\n"),
  cpp: (```cpp
#include <iostream>

int main() {
    unsigned char x = 255;
    x = x + 1;
    std::cout << static_cast<int>(x) << "\n";
}
```, "0\n"),
  trampa: "In Rust, overflowing with `+` panics in the development profile (`cargo build`) and wraps in `--release`; that is why, if wrapping is what you want, you say so with `wrapping_add`, and if you want to know whether it fits, with `checked_add`. Java and C# wrap silently; Python has no limit; JavaScript loses precision past 2^53 (notice the `+ 1` that disappears).")

== Documenting and publishing

Comments with three slashes (`///`) are documentation: `cargo doc` turns them into a website, and the examples they contain are run as tests (_doctests_). To publish on crates.io you have to describe the package in `Cargo.toml` (name, version, license).

#codigo("ca-c2", ejecutable: true, ````rust
/// Adds two numbers.
///
/// # Examples
///
/// ```
/// assert_eq!(sumar(2, 3), 5);
/// ```
fn sumar(a: i32, b: i32) -> i32 {
    a + b
}

fn main() {
    println!("{}", sumar(2, 3));
}
````)

The version follows _semantic versioning_: `MAJOR.MINOR.PATCH`. A patch change fixes bugs; a minor one adds without breaking; a major one may break compatibility. In `Cargo.toml`, `serde = "1.0"` means “any compatible 1.x, starting from 1.0.0”.

#reto("ca-r2", "explicar", "An AI adds to `Cargo.toml` the dependency `fast-json-utils = \"0.3\"`, which you do not know. What do you check before accepting it?",
  explicacion: "That it exists on crates.io with that exact name (models suggest nonexistent or badly referenced names: 22% in a study with six models, although almost half were real standard library modules used as crates), who publishes it, downloads, date of the latest version, repository and license; whether it is really needed or the standard library already does it; and what it runs when compiling (`build.rs`, procedural macros). Then `cargo audit` and `cargo deny`. If you cannot verify it, reject it.")

== Workspaces and tools

A _workspace_ groups several packages that share `Cargo.lock` and the `target` folder. `cargo install nombre` installs binaries from crates.io: treat them like any dependency (installing compiles code that will run on your machine). The tools you will use with AI are `cargo fmt`, `cargo clippy`, `cargo test`, `cargo audit` and `cargo deny`.

#reto("ca-r3", "arreglar", "`compatible` must say whether a version `1.4.2` is compatible with a requirement `^1.2` according to semantic versioning (same major version and minor equal or greater). Today it compares wrongly.")

#ejercicio("ca-e1", "Reading a version",
  enunciado: "Complete `version(&str) -> Option<(u32, u32, u32)>` for texts like `\"1.4.2\"`. `None` if it does not have exactly three numbers.",
  pistas: ("`split('.')` and check that there are three parts.",))

#ejercicio("ca-e2", "Reading a dependency",
  enunciado: "Complete `dependencia(&str) -> Option<(String, String)>` for `Cargo.toml` lines like `serde = \"1.0\"`: it returns (name, version) without the quotes. `None` if the line does not have that format.",
  pistas: ("`split_once('=')` and `trim_matches('\"')`.",))

#ejercicio("ca-e3", "Is it compatible?",
  enunciado: "Complete `compatible(instalada: (u32, u32, u32), requisito: (u32, u32)) -> bool`: same major version and minor equal to or greater than the requirement.",
  pistas: ("Compare the major and the minor separately.",))
