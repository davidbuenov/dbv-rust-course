#import "/comun/bloques.typ": *
#show: base

#capitulo("apendices", "Apéndices")

Material de consulta para tener a mano mientras lees el curso. Adaptado de los apéndices de #emph[The Rust Programming Language] y puesto al día para la edición 2024.

#atribucion("rust-book", "apéndices A, B, C y D, resumidos y reordenados")

// dialogo-26-apendices

#dialogo(
  ("baby", "duda", [¿Los apéndices también hay que leerlos?]),
  ("rust", [No de un tirón. Son para volver: palabras clave, operadores, rasgos que se derivan, ediciones.]),
  ("baby", "contento", [Como un diccionario.]),
  ("rust", "contento", [Como un diccionario que no muerde. El compilador ya muerde por los dos.]),
)

== A. Palabras clave

*Activas:* `as`, `async`, `await`, `break`, `const`, `continue`, `crate`, `dyn`, `else`, `enum`, `extern`, `false`, `fn`, `for`, `if`, `impl`, `in`, `let`, `loop`, `match`, `mod`, `move`, `mut`, `pub`, `ref`, `return`, `self`, `Self`, `static`, `struct`, `super`, `trait`, `true`, `type`, `unsafe`, `use`, `where`, `while`.

*Reservadas para uso futuro:* `abstract`, `become`, `box`, `do`, `final`, `gen` (reservada desde la edición 2024), `macro`, `override`, `priv`, `try`, `typeof`, `unsized`, `virtual`, `yield`.

Si necesitas una palabra clave como identificador (por ejemplo, para llamar a código escrito en otra edición), usa un *identificador crudo*: `r#match`.

== B. Operadores y símbolos frecuentes

#table(
  columns: (auto, 1fr, auto),
  table.header([Símbolo], [Significado principal], [Ejemplo]),
  [`&` / `&mut`], [Referencia compartida / referencia mutable (préstamo)], [`&x`, `&mut v`],
  [`*`], [Desreferenciar (o multiplicar)], [`*r += 1`],
  [`?`], [Propagar el error de un `Result` o la ausencia de un `Option`], [`File::open(p)?`],
  [`::`], [Ruta de módulos, tipos y funciones asociadas], [`String::from`],
  [`::<T>`], [«Turbofish»: indicar los genéricos en una expresión], [`"42".parse::<u32>()`],
  [`->` y `=>`], [Tipo de retorno de una función / brazo de un `match`], [`fn f() -> i32`],
  [`..` y `..=`], [Rango exclusivo / inclusivo, o «el resto» en un patrón], [`1..=10`, `P { x, .. }`],
  [`'a`], [Parámetro de vida (lifetime) o etiqueta de bucle], [`&'a str`, `'ext: loop`],
  [`#[...]`], [Atributo sobre el elemento siguiente], [`#[derive(Debug)]`],
)

== C. Rasgos que se pueden derivar

Con `#[derive(...)]` el compilador escribe por ti la implementación estándar de estos rasgos:

- `Debug`: formato de depuración (`{:?}`, `{:#?}`, `dbg!`).
- `PartialEq` y `Eq`: igualdad (`==`, `!=`). `f64` solo es `PartialEq` porque `NaN` no es igual a sí mismo.
- `PartialOrd` y `Ord`: orden (`<`, `>`, `sort`).
- `Clone` y `Copy`: duplicar de forma explícita (`.clone()`) o copiar implícitamente bit a bit.
- `Hash`: poder usar el tipo como clave de un `HashMap` o `HashSet`.
- `Default`: un valor por defecto, `T::default()`.

== D. Herramientas del ecosistema

#table(
  columns: (auto, 1fr),
  table.header([Herramienta], [Para qué sirve]),
  [`cargo fmt` (rustfmt)], [Formatea el código con el estilo oficial.],
  [`cargo clippy`], [Avisa de errores de lógica, código poco idiomático y mejoras posibles. En el capítulo 5 se usa para reglas concretas contra el código de una IA.],
  [`rust-analyzer`], [Servidor de lenguaje: autocompletado, tipos inferidos y diagnósticos en tu editor.],
  [`cargo doc`], [Genera la documentación HTML de tu proyecto y de sus dependencias.],
  [`miri`], [Intérprete que detecta comportamiento indefinido en código `unsafe`.],
  [`cargo audit`], [Busca vulnerabilidades conocidas en las dependencias.],
)

== E. Ediciones

Las ediciones permiten que el lenguaje evolucione cada pocos años sin romper el código antiguo: un crate de la edición 2024 puede depender de otro escrito en la 2015. Se elige en `Cargo.toml` con `edition = "2024"`.

Entre los cambios de la edición 2024 están:
- Captura precisa de vidas en `impl Trait` (`use<...>`).
- `unsafe extern` y `#[unsafe(no_mangle)]`: marcar como `unsafe` lo que lo es.
- `gen` pasa a ser palabra reservada.
- El resolutor de dependencias de Cargo pasa a la versión 3 (tiene en cuenta la versión mínima de Rust que declara cada crate).
- `Future` e `IntoFuture` entran en el preludio.

Para migrar un proyecto: `cargo fix --edition`.

== F. Referencias y créditos

Este curso en español es una obra de síntesis y adaptación. Reconoce el trabajo original de Steve Klabnik, Carol Nichols y Chris Krycho (#emph[The Rust Programming Language]) y del equipo del Cognitive Engineering Lab de la Universidad de Brown (Will Crichton, Gavin Gray y Shriram Krishnamurthi). Ambas obras se distribuyen con licencia MIT o Apache-2.0.

#atribucion("brown", "modelo de permisos R / W / O del capítulo 4")
#atribucion("aquascope", "visualizaciones de memoria del capítulo 4")

*Publicaciones citadas en el capítulo 4:*
+ Crichton, Gray y Krishnamurthi (2023). #emph[A Grounded Conceptual Model for Ownership Types in Rust.] OOPSLA 2023.
+ Crichton y Krishnamurthi (2024). #emph[Profiling Programming Language Learning.] OOPSLA 2024.

*Para seguir aprendiendo:* la edición 2024 en #emph[The Rust Edition Guide]; la biblioteca estándar en #emph[doc.rust-lang.org/std] (sin conexión con `rustup doc --std`); #emph[Rust by Example]; #emph[The Cargo Book]; #emph[The Rustonomicon] (para `unsafe`) y #emph[Rustlings] (ejercicios en terminal).

*Comparaciones con otros lenguajes («Si vienes de…»):* los ejemplos de Python, JavaScript y TypeScript, C\#, Java y C++ están escritos desde cero para este curso y se ejecutan con su intérprete o compilador antes de publicarse. Se contrastan con la documentación oficial de cada lenguaje: #emph[docs.python.org] (Python Software Foundation), #emph[MDN Web Docs] y la especificación ECMAScript (Ecma International), #emph[Microsoft Learn] para C\#, la documentación de Java de Oracle y la #emph[Java Language Specification], y #emph[cppreference.com] para C++.

*Personajes:* el Profesor Rust y Baby Rust los creó el autor del curso con Tripo AI (licencia Pro, que le da la propiedad de lo generado) y se distribuyen con la misma licencia MIT que el código. Se dibujan en la app con three.js (MIT).
