#import "/comun/bloques.typ": *
#show: base

#capitulo("revisar-codigo-ia", "Reviewing Rust code written by an AI", numero: 5)

More and more Rust code is written by an AI, and a person accepts it. This chapter is about that person: about what to look at when the code _compiles_, the tests are green and it can still be wrong. It is the skill that justifies the whole course: it is not about typing Rust faster than an AI, but about knowing whether what it wrote is correct, safe and reasonable to maintain.

#atribucion("rust-book", "secciones sobre gestión de errores y «Unsafe Rust»")

The previous four chapters are enough to follow this one. The few new things that appear (`Option`, `Result`, `unsafe`) are explained here, and studied in depth when the course reaches them.

== What the data says

Before the list of tricks, it is worth separating what has been measured from what gets repeated in blogs. This is what we have been able to check in the literature (the numbered references are in the “Sources” section at the end of the chapter, together with their limits):

#table(
  columns: (1fr, 2fr),
  table.header([Claim], [Evidence]),
  [What the AI writes often does not compile], [In a study with 240 samples of cryptographic code in Rust and three models, only 23.3% compiled (56 out of 240) [1]. In another, with seven models and contest-style problems, the design splits the samples equally among C, C++, Java and Rust, and yet Rust accumulated more compilation failures: 23,416, against 12,304 in C, 9,953 in C++ and 6,996 in Java [2] (ratio calculated by us: about 1.9 times those of C and 3.3 times those of Java; the figures add up two kinds of request and are not a published rate). The authors attribute it to Rust checking more things at compile time [2].],
  [What compiles can have flaws], [In the cryptographic study, its analyzer flagged 32 of the 56 samples that compiled (57.1%) for using `unwrap()` or `expect()` on cryptographic operations (CWE-252, medium severity: a malformed ciphertext can bring the program down). The _critical_ flaws were 2 out of 56 (3.6%): a key written in the code and a nonce reuse [1]. CodeQL, with its `rust-security-extended` suite, raised 2 warnings and both were false positives [1]. Caveat: the analyzer belongs to the authors themselves, is based on regular expressions and was validated with 26 cases [1].],
  [It invents dependencies or misuses them], [22.23% of the “crate” names suggested by six models did not correspond to any real crate (10,779 out of 48,494); depending on the model, from 16.18% to 26.90% [3]. But almost half (45.47%) were real modules of the standard library treated as if they were crates (for example, using `HashMap` without its `use`), and 86.48% were five edits or fewer away from a real crate, which makes a malicious “look-alike” name easier [3]. Asking the model to correct itself reduced the rate by between 2.2 and 3.3 points, and context retrieved from documents (RAG), from a reduction of 1.9 points to an increase of 0.3 depending on the model: modest and uneven improvements, measured on three open models [3].],
  [`unsafe` is not the most frequent flaw], [When translating C to Rust, and explicitly asking them for safe code, only from 0.89% to 4.4% of the translations contained `unsafe`, depending on the model [4]. It is classic automatic translation (`c2rust`, without AI) that leaves a lot of `unsafe` and raw pointers [5]; the model that tries to rewrite them only removed 18.57% of the local pointers [5].],
  [Arithmetic overflows are rarely handled], [Only 0.15% of the correct translations from C to Rust used `checked_add` or `checked_sub` [4]; the authors verify that the arithmetic overflow of the C programs persists in the translated Rust [4]. In the error study, 44.0% of Rust's run-time failures (2,508 cases, with the base prompt) were numeric overflows, which Rust detects and turns into a `panic` in debug builds; in C, C++ and Java they happen silently [2]. In addition, about 70% of the original C programs did not pass formal verification (ESBMC), with about five potential failures per program [4].],
  [Too much `clone()`], [We have not found any study that measures it. It is a good review practice (chapter 4 explains why), but not a measured fact.],
)

The lesson is twofold. *First*: the best-documented problem is not that the AI “bypasses” safety with `unsafe`, but that it hands over code that does not compile, that compiles with fragile error handling (`unwrap`, unhandled overflows) or that depends on badly referenced dependencies or modules. *Second*: automatic tools help, but they are not enough: in the cryptographic study, CodeQL did not see what a specific analyzer did see [1].

== Compiles does not mean correct

The Rust compiler is very demanding, and that is why it is easy to trust it too much. It is worth being clear about what it guarantees and what it does not:

#table(
  columns: (1fr, 1fr),
  table.header([What the compiler guarantees (`safe` code)], [What nobody guarantees for you]),
  [No accesses to memory already freed and no double frees], [That the program does what was asked (the logic)],
  [No data races between threads], [That there is no `panic` (an `unwrap` on an error, an index out of range)],
  [No unchecked out-of-range reads (they stop the program)], [That a number does not overflow in `--release`],
  [No uninitialized values], [That the dependencies are reliable and up to date],
  [All cases of a `match` covered], [That the `unsafe` block really delivers what it promises],
)

The right-hand column is where problems slip in. And almost all the tricks that make something _compile_ that should not pass are in the same place: in how an error is handled or in `unsafe`.

== The shortcuts that make it compile

When an AI (or a person in a hurry) runs into the compiler, there are legitimate ways out and ways out that only silence the problem. Learn to recognize them:

The following five shortcuts are the ones that appear most in review guides and in strict `clippy` configurations designed for agent code [6]. Only `unwrap`/`expect` and arithmetic have measured backing (above); for the rest, the evidence is professional practice.

=== `unwrap` and `expect`

A `Result` or an `Option` say “this can fail”. `unwrap()` and `expect()` answer “it will not fail” and, if they are wrong, stop the program with a `panic`. In a classroom example it is convenient; in production, a foreseeable failure becomes a crash.

```rust
fn main() {
    let n: i32 = "x".parse().unwrap(); // it compiles... and crashes when run
    println!("{n}");
}
```

#reto("ia-r1", "predecir", "Does this program compile?",
  codigo: ```rust
fn main() {
    let n: i32 = "x".parse().unwrap();
    println!("{n}");
}
```,
  respuesta: (compila: true),
  explicacion: "It compiles without any warning: `unwrap` is a valid method. The problem appears at run time, because “x” is not a number and the program stops with a `panic`. The compiler does not tell a safe `unwrap` from one that is not: you have to do that when reviewing.",
  pistas: ("Ask yourself whether the compiler knows what text will arrive at run time.",))

The alternative is to return the error to the caller, with `Result` and the `?` operator, and decide in a single place what to do with it:

#codigo("ia-c1", ejecutable: true, ```rust
fn leer_edad(texto: &str) -> Result<u8, String> {
    let n: u8 = texto
        .trim()
        .parse()
        .map_err(|_| format!("«{}» no es una edad", texto.trim()))?;
    if n > 150 {
        return Err(format!("{n} no es una edad creíble"));
    }
    Ok(n)
}

fn main() {
    for texto in ["34", "abc", "200"] {
        match leer_edad(texto) {
            Ok(edad) => println!("edad: {edad}"),
            Err(motivo) => println!("error: {motivo}"),
        }
    }
}
```)

The function does not crash with a strange input: it says so in its type (`Result<u8, String>`), and whoever calls it is obliged to look at what happened.

#reto("ia-r2", "arreglar", "This function crashes with any text that is not a number. The tests expect it to warn without stopping the program: change its return type so that it can fail.")

=== `clone()` to dodge the borrow

If the compiler complains about a borrow and the fix is `.clone()` on every line, the code compiles, but “understanding who the owner is” has been traded for “copying”. Sometimes it is right (passing a copy to another thread); many times it hides a design that could borrow instead of copy. When reviewing, ask yourself: _is this copy a decision, or a patch?_ It is the criterion of chapter 4.

=== `Rc<RefCell<…>>` and `Arc<Mutex<…>>` where they were not needed

These types allow mutating something shared, but they _move the borrow check from compile time to run time_. If the rule is broken (“many readers, or one writer”), it is no longer a compile error: it is a `panic`.

#codigo("ia-c2", ejecutable: true, ```rust
use std::cell::RefCell;

fn main() {
    let caja = RefCell::new(vec![1, 2, 3]);
    let lectura = caja.borrow();

    match caja.try_borrow_mut() {
        Ok(_) => println!("pude escribir"),
        Err(_) => println!("ya está prestada: con borrow_mut() esto habría sido un panic"),
    }
    println!("{} elementos", lectura.len());
}
```)

#reto("ia-r3", "predecir", "What does this program print?",
  codigo: ```rust
use std::cell::RefCell;

fn main() {
    let c = RefCell::new(1);
    let a = c.borrow_mut();
    let b = c.try_borrow_mut();
    println!("{}", b.is_ok());
    drop(a);
}
```,
  respuesta: (imprime: "false"),
  explicacion: "While `a` (a mutable borrow) is still alive, there cannot be another. `try_borrow_mut` does not crash: it returns an error, and `is_ok()` gives `false`. With `borrow_mut()` in its place, this same line would have been a `panic`.",
  pistas: ("`a` stays alive until the `drop`.",))

=== Silencing warnings

`#[allow(...)]` switches off a compiler or `clippy` warning. Sometimes it is justified and comes with a comment that explains it; when it appears without explanation, someone preferred to keep the warning quiet instead of attending to it.

=== Arithmetic that overflows

In a debug build, an overflow stops the program. In `--release`, the number wraps around silently. A calculation that passes the tests in debug can give an absurd result in production. The explicit operations say what is wanted:

#codigo("ia-c3", ejecutable: true, ```rust
fn main() {
    let a: u8 = 250;
    match a.checked_add(10) {
        Some(n) => println!("suma: {n}"),
        None => println!("la suma desbordaría un u8"),
    }
    println!("dando la vuelta: {}", a.wrapping_add(10));
    println!("topando en el máximo: {}", a.saturating_add(10));
}
```)

#reto("ia-r4", "predecir", "What does this program print?",
  codigo: ```rust
fn main() {
    let a: u8 = 200;
    println!("{}", a.wrapping_add(100));
}
```,
  respuesta: (imprime: "44"),
  explicacion: "200 + 100 = 300, and a `u8` only reaches 255. `wrapping_add` wraps around: 300 - 256 = 44. It is what would happen _silently_ with a normal `+` in a `--release` build.",
  pistas: ("A `u8` has 256 possible values (0 to 255).",))

#ejercicio("ia-e1", "A sum that does not overflow",
  enunciado: "Complete `sumar_seguro` so that it returns `Some(suma)` if it fits in a `u8` and `None` if it would overflow. Do not use `wrapping_add` or `saturating_add`: we want to know _whether_ there was an overflow.",
  pistas: ("Integers have a `checked_add` method.", "It already returns the `Option` you need: nothing else is required."))

#ejercicio("ia-e2", "Dividing without crashing",
  enunciado: "Complete `dividir` so that it returns `Ok(cociente)` or an `Err` with a message if the division cannot be done: dividing by zero, and also `i32::MIN / -1`, which overflows. No `panic`.",
  pistas: ("`checked_div` returns `None` in both problematic cases.", "`Option::ok_or_else` turns a `None` into an `Err` with the message you want."))

#ejercicio("ia-e3", "A real age",
  enunciado: "Complete `parsear_edad`: it receives a text and returns `Ok(edad)` if, not counting spaces, it is a number from 0 to 150, or an `Err` with a message if it is not a number or is out of range. No `unwrap`.",
  pistas: ("Start from the `leer_edad` function in the theory.", "With `u8`, a text like “-1” already fails when converting; the maximum is left to check."))

#dialogo(
  ("baby", "contento", [`v.get(10)` gave me an error and the AI fixed it: it changed it to `v[10]` and now it compiles. We are an unstoppable team!]),
  ("rust", "serio", [It compiles, yes. And as soon as the list has fewer than eleven elements, it panics. Compiling does not mean it is right.]),
  ("baby", "duda", [So what do I ask it for?]),
  ("rust", [To keep the `get`, which returns an `Option`, and handle the case where it does not exist. That case is exactly the one the AI skips.]),
)

#comparacion("ia-k1", "Asking for an element that does not exist", ```rust
fn main() {
    let v = vec![1, 2, 3];
    match v.get(10) {
        Some(x) => println!("{x}"),
        None => println!("there is no element 10"),
    }
}
```,
  salida: "there is no element 10\n",
  python: (```python
v = [1, 2, 3]
try:
    print(v[10])
except IndexError:
    print("there is no element 10")
```, "there is no element 10\n"),
  javascript: (```javascript
const v = [1, 2, 3];
console.log(v[10]);
```, "undefined\n"),
  csharp: (```csharp
var v = new List<int> { 1, 2, 3 };
try
{
    Console.WriteLine(v[10]);
}
catch (ArgumentOutOfRangeException)
{
    Console.WriteLine("there is no element 10");
}
```, "there is no element 10\n"),
  java: (```java
import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> v = List.of(1, 2, 3);
        try {
            System.out.println(v.get(10));
        } catch (IndexOutOfBoundsException e) {
            System.out.println("there is no element 10");
        }
    }
}
```, "there is no element 10\n"),
  cpp: (```cpp
#include <iostream>
#include <stdexcept>
#include <vector>

int main() {
    std::vector<int> v{1, 2, 3};
    try {
        std::cout << v.at(10) << "\n";
    } catch (const std::out_of_range&) {
        std::cout << "there is no element 10\n";
    }
}
```, "there is no element 10\n"),
  trampa: "With `get`, Rust returns an `Option` and makes you handle the case where it does not exist. `v[10]` also compiles, but panics at run time: it is one of the shortcuts the AI uses to \"make it compile\". In JavaScript it does not even fail: it returns `undefined`. And in C++, `v[10]` (without `at`) is undefined behaviour.")

== `unsafe`: what the one who writes it promises

Outside an `unsafe` block the compiler protects you. Inside, it does what it cannot check and _trusts you_. An `unsafe` block allows exactly five more things:

+ Dereferencing a raw pointer (`*const T`, `*mut T`).
+ Calling an `unsafe` function or method.
+ Reading or modifying a `static mut` variable.
+ Implementing an `unsafe` trait.
+ Accessing the fields of a `union`.

Two important clarifications: `unsafe` does _not switch off_ the borrow checker (it stays active for everything else), and it is not bad in itself: the standard library is full of it, well used. But each block is a promise (“these conditions hold here”) that the compiler cannot verify. If it is broken, the behavior is _undefined_: it may fail instantly, give wrong results or keep working for years.

A well-written block does three things: *it is small*, *it explains why it is correct* in a `// SAFETY:` comment and *it cannot be done with safe code* (or doing it this way has a measured reason):

#codigo("ia-c4", ejecutable: true, ```rust
fn primero(v: &[i32]) -> Option<i32> {
    if v.is_empty() {
        None
    } else {
        // SAFETY: we have just checked that there is at least one element,
        // so index 0 is within range.
        Some(unsafe { *v.get_unchecked(0) })
    }
}

fn main() {
    println!("{:?}", primero(&[7, 8, 9]));
    println!("{:?}", primero(&[]));
}
```)

This example is correct, but also unnecessary: `v.first().copied()` does the same without `unsafe`. That is the first question when reviewing any block: _is it needed?_

#reto("ia-r5", "senalar", "This program does not compile. On which line is the error? Write only the number.",
  codigo: ```rust
fn main() {
    let x = 5;
    let p = &x as *const i32;
    let y = *p;
    println!("{y}");
}
```,
  respuesta: (linea: 4),
  explicacion: "Creating a raw pointer is safe, but _reading_ it is not: the compiler cannot know whether it points to anything valid. An `unsafe` block is needed, and with it you would have to justify why that pointer is valid.",
  pistas: ("Creating the pointer is not the problem; look at what is done with it.",))

#ejercicio("ia-e4", "Removing an unnecessary `unsafe`",
  enunciado: "The function `obtener` below skips the index check. With an index out of range the behavior is undefined. Rewrite it without `unsafe`: it should return `Some(valor)` if the index exists and `None` if not.",
  pistas: ("Lists and slices have a `get` method that returns an `Option<&T>`.", "`copied()` turns `Option<&i32>` into `Option<i32>`."))

#reto("ia-r6", "explicar", "An AI hands you a ten-line `unsafe` block that “works”. Write the questions you would ask it before accepting it.",
  explicacion: "Useful questions: is `unsafe` needed or is there a safe alternative? What exact condition has to hold for it to be correct, and where is it guaranteed? Is there a `SAFETY:` comment that explains it? Is the block as small as possible? Are there tests, and have they been run with `miri`? What happens if the caller breaks the condition: does it stop, or is it undefined behavior?")

== Let the compiler watch for you

You do not have to trust your eye. There are tools that turn these review rules into errors:

#table(
  columns: (auto, 1fr),
  table.header([Tool], [What it gives you]),
  [`cargo clippy`], [Detects many bad habits. With `#![deny(clippy::unwrap_used, clippy::expect_used)]` it forbids `unwrap`/`expect`; with `clippy::undocumented_unsafe_blocks`, `unsafe` without a `SAFETY:` comment; with `clippy::indexing_slicing`, indices that can fail.],
  [`#![forbid(unsafe_code)]`], [Forbids `unsafe` in the whole crate, with no exceptions. For a project that does not need it, it is the simplest and strongest rule.],
  [`clippy::allow_attributes` and `clippy::allow_attributes_without_reason`], [Turn every `#[allow(...)]` into `#[expect(..., reason = "...")]` with a mandatory reason. It is how an agent cannot silence a warning without leaving written why [6].],
  [`cargo test`], [The tests, which an AI can also write… and which must be reviewed just the same: a test that checks nothing always passes.],
  [`cargo +nightly miri test`], [Runs the tests in an interpreter that detects undefined behavior in `unsafe` code (out-of-range accesses, dangling pointers…).],
  [`cargo geiger`], [Counts how much `unsafe` there is in your crate and in your dependencies.],
  [`cargo audit` and `cargo deny`], [Warn about dependencies with known vulnerabilities (RustSec), problematic licenses or duplicated versions.],
)

#reto("ia-r7", "predecir", "Does this program compile?",
  codigo: ```rust
#![forbid(unsafe_code)]

fn main() {
    let x = 5;
    let p = &x as *const i32;
    let y = unsafe { *p };
    println!("{y}");
}
```,
  respuesta: (compila: false),
  explicacion: "`#![forbid(unsafe_code)]` turns any `unsafe` block into a compile error, even if the block was correct. It is a barrier that no AI can skip without it showing in the diff: it would have to remove that line.",
  pistas: ("Read the first line.",))

== A checklist for review

When you receive code from an AI (or from anyone), go through this list before accepting it. Almost everything is a text search:

#table(
  columns: (auto, 1fr),
  table.header([Search for], [Ask yourself]),
  [`unwrap()`, `expect(`], [Can it fail with a real input? Should it return the error instead?],
  [`unsafe`], [Is it needed? Does it have `SAFETY:`? Is it minimal? Does it pass `miri`?],
  [`.clone()`], [Is it a decision or a patch against the compiler?],
  [`Rc<RefCell`, `Arc<Mutex`], [Did it really need to share and mutate, or was borrowing enough? What happens if the rule is broken at run time?],
  [`#[allow(`], [Is the reason explained?],
  [`as` between numbers], [Can it truncate or change the sign? Would `try_from` be better?],
  [`+`, `-`, `*` with external data], [What if it overflows in `--release`?],
  [Indices `v[i]`], [What if `i` is out of range? Better `get`?],
  [New dependencies in `Cargo.toml`], [Do they really exist, are they maintained, are they needed? (AIs invent library names.)],
  [Tests], [Do they check the behavior or only that it “does not crash”? Do they cover the error case?],
)

The dependencies row is no joke: an AI can propose a name that does not exist [3]. In Rust, mentioning a crate in a `.rs` file does not download it (it has to be declared in `Cargo.toml`), and the authors insist that an invented reference does not by itself prove that a malicious package will be installed [3]. The real risk appears if you add the dependency without checking it and somebody has registered that name: build scripts (`build.rs`) and procedural macros run on your machine while you compile [3]; and malicious crates have been reported in the Rust ecosystem [3]. Check every new dependency on crates.io: existence, author, downloads and date of the latest version.

== Asking the AI for better

Reviewing less is possible if the request already includes the rules:

- “No `unwrap` or `expect` outside tests: errors are returned with `Result`.”
- “No `unsafe`. If it were really needed, explain it first and do not write it.”
- “Prefer borrowing (`&`, `&mut`) to cloning; if you clone, say why.”
- “Write tests for the error case, not only the happy case.”
- “Do not add dependencies without asking me.”

And demand that they be enforced with tools, not with trust: `cargo clippy -- -D warnings` in continuous integration, `#![forbid(unsafe_code)]` if the project does not need it and `cargo test` required before accepting anything.

#reto("ia-r8", "explicar", "An AI hands you a function with `.clone()` on almost every line and green tests. What do you look at, and why is it not enough that the tests pass?",
  explicacion: "Tests only say that the behavior that was tested is the expected one: they say nothing about the cost, nor about whether the `clone`s hide a design that could borrow, nor about the cases that were not tested. You would have to look at what is cloned and how much it costs (a number or a whole `Vec` on every turn of a loop?), whether borrowing was possible, and what happens with boundary inputs. The general rule: green tests are a necessary condition for accepting the code, never a sufficient one.")

== Sources

The numbers in this chapter come from these works. They are preprints (published on arXiv unless stated otherwise) and not all of them have gone through peer review; read them as evidence, not as a verdict.

+ M. Elsayed, K. Fulton, J. Yang. _An Empirical Security Evaluation of LLM-Generated Cryptographic Rust Code_. arXiv:2604.27001, 2026 (EASE 2026). 240 samples, three models, four prompt types.
+ R. P. Nogueira, M. Vieira, J. R. Campos. _Unreliable in Practice? A Comprehensive Study of Errors in LLM-Generated Code_. arXiv:2608.00661, 2026 (accepted at IEEE ISSRE 2026). Seven models, four languages, 86,726 samples with errors.
+ J. Zheng, H. Guan, Y. Liu. _When LLMs Invent Rust Crates: An Empirical Study of Hallucination Patterns and Mitigation_. arXiv:2606.08444, 2026 (accepted at Internetware).
+ M. Farrukh, B. Coskun, T. Palit, M. Polychronakis. _SafeTrans: LLM-assisted Transpilation from C to Rust_. arXiv:2505.10708, 2025–2026.
+ Y. Gao et al. _Raw Pointer Rewriting with LLMs for Translating C to Safer Rust_. arXiv:2505.04852, 2025–2026.
+ E. Schwartz. _Your Clippy Config Should Be Stricter_. Personal blog, April 30, 2026 (a practitioner's opinion, not a study).

=== Limits of these sources

- All of them are preprints. The first three say they were accepted at conferences (EASE 2026, ISSRE 2026, Internetware), but we have not checked that acceptance against the conference programs.
- [2] uses self-contained contest problems and gives no compiler feedback: it does not represent real projects.
- [1] is a very specific case (cryptography with authenticated encryption): it does not generalize to other kinds of code.
- [3] measures crate names, not real installations or attacks.
- [4] and [5] deal with translating C to Rust, not with new code.

=== What we have not found measured

We do not state as facts, because we have found no studies measuring them: how often `.clone()` is excessive, how often `Rc<RefCell>` or `Arc<Mutex>` is unjustified, or how often `#[allow]` is added to silence compiler warnings. Nor have we used the figure “3 to 5 times more `unsafe` than in human code” that circulates on some blog: it has no primary source. These are good review practices, not experimental results.

This ends the first part of the course. With the five chapters you can read Rust, tell what the compiler guarantees from what it does not, and review other people's code with a checklist and with tools. The following topics (structs, enums, errors in depth, traits, concurrency) will make that review finer: each one adds a place to look.
