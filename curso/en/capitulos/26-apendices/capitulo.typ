#import "/comun/bloques.typ": *
#show: base

#capitulo("apendices", "Appendices")

Reference material to keep at hand while you read the course. Adapted from the appendices of #emph[The Rust Programming Language] and brought up to date for the 2024 edition.

#atribucion("rust-book", "apéndices A, B, C y D, resumidos y reordenados")

// dialogo-26-apendices

#dialogo(
  ("baby", "duda", [Do I have to read the appendices too?]),
  ("rust", [Not in one go. They are for coming back to: keywords, operators, derivable traits, editions.]),
  ("baby", "contento", [Like a dictionary.]),
  ("rust", "contento", [Like a dictionary that does not bite. The compiler already bites for both of us.]),
)

== A. Keywords

*Active:* `as`, `async`, `await`, `break`, `const`, `continue`, `crate`, `dyn`, `else`, `enum`, `extern`, `false`, `fn`, `for`, `if`, `impl`, `in`, `let`, `loop`, `match`, `mod`, `move`, `mut`, `pub`, `ref`, `return`, `self`, `Self`, `static`, `struct`, `super`, `trait`, `true`, `type`, `unsafe`, `use`, `where`, `while`.

*Reserved for future use:* `abstract`, `become`, `box`, `do`, `final`, `gen` (reserved since the 2024 edition), `macro`, `override`, `priv`, `try`, `typeof`, `unsized`, `virtual`, `yield`.

If you need a keyword as an identifier (for example, to call code written in another edition), use a *raw identifier*: `r#match`.

== B. Common operators and symbols

#table(
  columns: (auto, 1fr, auto),
  table.header([Symbol], [Main meaning], [Example]),
  [`&` / `&mut`], [Shared reference / mutable reference (borrow)], [`&x`, `&mut v`],
  [`*`], [Dereference (or multiply)], [`*r += 1`],
  [`?`], [Propagate the error of a `Result` or the absence of an `Option`], [`File::open(p)?`],
  [`::`], [Path of modules, types and associated functions], [`String::from`],
  [`::<T>`], [“Turbofish”: specify generics in an expression], [`"42".parse::<u32>()`],
  [`->` and `=>`], [Return type of a function / arm of a `match`], [`fn f() -> i32`],
  [`..` and `..=`], [Exclusive / inclusive range, or “the rest” in a pattern], [`1..=10`, `P { x, .. }`],
  [`'a`], [Lifetime parameter or loop label], [`&'a str`, `'ext: loop`],
  [`#[...]`], [Attribute on the next item], [`#[derive(Debug)]`],
)

== C. Derivable traits

With `#[derive(...)]` the compiler writes the standard implementation of these traits for you:

- `Debug`: debug formatting (`{:?}`, `{:#?}`, `dbg!`).
- `PartialEq` and `Eq`: equality (`==`, `!=`). `f64` is only `PartialEq` because `NaN` is not equal to itself.
- `PartialOrd` and `Ord`: ordering (`<`, `>`, `sort`).
- `Clone` and `Copy`: duplicate explicitly (`.clone()`) or copy implicitly bit by bit.
- `Hash`: being able to use the type as the key of a `HashMap` or `HashSet`.
- `Default`: a default value, `T::default()`.

== D. Ecosystem tools

#table(
  columns: (auto, 1fr),
  table.header([Tool], [What it is for]),
  [`cargo fmt` (rustfmt)], [Formats the code with the official style.],
  [`cargo clippy`], [Warns about logic errors, non-idiomatic code and possible improvements. In chapter 5 it is used for specific rules against AI code.],
  [`rust-analyzer`], [Language server: autocompletion, inferred types and diagnostics in your editor.],
  [`cargo doc`], [Generates the HTML documentation of your project and its dependencies.],
  [`miri`], [Interpreter that detects undefined behavior in `unsafe` code.],
  [`cargo audit`], [Looks for known vulnerabilities in the dependencies.],
)

== E. Editions

Editions let the language evolve every few years without breaking old code: a crate of the 2024 edition can depend on another written in 2015. It is chosen in `Cargo.toml` with `edition = "2024"`.

Among the changes in the 2024 edition are:
- Precise lifetime capture in `impl Trait` (`use<...>`).
- `unsafe extern` and `#[unsafe(no_mangle)]`: marking as `unsafe` what is unsafe.
- `gen` becomes a reserved keyword.
- Cargo's dependency resolver moves to version 3 (it takes into account the minimum Rust version declared by each crate).
- `Future` and `IntoFuture` enter the prelude.

To migrate a project: `cargo fix --edition`.

== F. References and credits

This course is a work of synthesis and adaptation, written in Spanish and translated into English with AI. It acknowledges the original work of Steve Klabnik, Carol Nichols and Chris Krycho (#emph[The Rust Programming Language]) and of the Cognitive Engineering Lab team at Brown University (Will Crichton, Gavin Gray and Shriram Krishnamurthi). Both works are distributed under the MIT or Apache-2.0 license.

#atribucion("brown", "modelo de permisos R / W / O del capítulo 4")
#atribucion("aquascope", "visualizaciones de memoria del capítulo 4")

*Publications cited in chapter 4:*
+ Crichton, Gray and Krishnamurthi (2023). #emph[A Grounded Conceptual Model for Ownership Types in Rust.] OOPSLA 2023.
+ Crichton and Krishnamurthi (2024). #emph[Profiling Programming Language Learning.] OOPSLA 2024.

*To keep learning:* the 2024 edition in #emph[The Rust Edition Guide]; the standard library at #emph[doc.rust-lang.org/std] (offline with `rustup doc --std`); #emph[Rust by Example]; #emph[The Cargo Book]; #emph[The Rustonomicon] (for `unsafe`) and #emph[Rustlings] (exercises in the terminal).

*Comparisons with other languages ("If you come from…"):* the Python, JavaScript and TypeScript, C\#, Java and C++ examples are written from scratch for this course and are run with their interpreter or compiler before publishing. They are checked against each language's official documentation: #emph[docs.python.org] (Python Software Foundation), #emph[MDN Web Docs] and the ECMAScript specification (Ecma International), #emph[Microsoft Learn] for C\#, Oracle's Java documentation and the #emph[Java Language Specification], and #emph[cppreference.com] for C++.

*Characters:* Professor Rust and Baby Rust were created by the course author with Tripo AI (Pro license, which grants ownership of what is generated) and are distributed under the same MIT license as the code. The app draws them with three.js (MIT).
