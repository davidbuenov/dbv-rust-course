#import "../estilos.typ": *

#heading(level: 1, numbering: none)[Referencias, fuentes utilizadas y créditos]

Este curso en español ha sido diseñado y redactado tomando como base y sintetizando lo mejor de las referencias oficiales y académicas más reconocidas de la comunidad Rust. En este apartado se documentan explícitamente todas las fuentes consultadas, los aportes concretos tomados de cada una y sus respectivas licencias.

== Fuentes principales del curso

#table(
  columns: (auto, 1fr, auto),
  table.header([Fuente], [Qué se ha tomado e integrado en este curso], [Licencia]),
  [
    *The Rust Programming Language (Oficial)* \
    Steve Klabnik, Carol Nichols y Chris Krycho, con contribuciones de la comunidad Rust. \
    #link("https://doc.rust-lang.org/book/")
  ],
  [
    - Estructura completa de los 21 capítulos y Apéndices A–E.
    - Actualización a *Rust Edition 2024* (`edition = "2024"`, `let...else`, `unsafe extern`, resolutor Cargo v3).
    - Capítulo 17 completo sobre programación asíncrona (`async`/`await`, `Future`, `Stream`, `Pin`/`Unpin`).
    - Los tres proyectos prácticos completos: *Juego de adivinanza* (Cap. 2), *`minigrep`* (Caps. 12–13) y *Servidor web multihilo* con `ThreadPool` y `Drop` (Cap. 21).
  ],
  [MIT / Apache-2.0],
  [
    *The Rust Programming Language: Experimental Edition (Brown University)* \
    Cognitive Engineering Lab, Brown University (Will Crichton, Gavin Gray, Shriram Krishnamurthi). \
    #link("https://rust-book.cs.brown.edu/")
  ],
  [
    - *Modelo conceptual de permisos `R / W / O / F`* para explicar el funcionamiento interno del *borrow checker* en el Capítulo 4.
    - *Principio de Seguridad de Punteros* (*Pointer Safety Principle*) y *Principio de Liberación de Cajas* (*Box Deallocation Principle*).
    - *Visualizaciones de memoria Stack y Heap* adaptadas a formato editorial a partir de la herramienta interactiva *Aquascope*.
    - Sección dedicada a *Corregir errores de Ownership* (Cap. 4.3) y *Resumen de Ownership* comparando Recolección de Basura frente a Rust (Cap. 4.5).
    - *Inventarios de Ownership \#1–\#4* y *Compromisos de diseño* (Caps. 6, 8, 10 y 18).
    - *Autoevaluaciones (Quizzes)* enfocadas en errores conceptuales reales al final de los capítulos, acompañadas de su solucionario razonado en el Apéndice F.
  ],
  [MIT / Apache-2.0],
  [
    *Repositorio fuente de la Edición Experimental de Brown* \
    `cognitive-engineering-lab/rust-book` \
    #link("https://github.com/cognitive-engineering-lab/rust-book")
  ],
  [
    - Estructura exacta del índice `SUMMARY.md` sincronizado con TRPL 2024.
    - Casos de estudio de errores de Ownership (devolución de referencias a pila, mutación de referencias inmutables, realojamiento de `Vec` con alias activos, movimiento desde colecciones y mutación de campos disjuntos).
  ],
  [MIT / Apache-2.0],
)

== Publicaciones científicas y herramientas de referencia

La base pedagógica del Capítulo 4, los inventarios de Ownership y las autoevaluaciones de este curso se apoya en las siguientes investigaciones de acceso abierto del *Cognitive Engineering Lab* de la Universidad de Brown:

+ *Crichton, W., Gray, G., y Krishnamurthi, S. (2023).* *«A Grounded Conceptual Model for Ownership Types in Rust».* Proceedings of the ACM on Programming Languages (OOPSLA 2023), SIGPLAN Research Highlight y Communications of the ACM Research Highlight. DOI: #link("https://dl.acm.org/doi/10.1145/3622841").
+ *Crichton, W., y Krishnamurthi, S. (2024).* *«Profiling Programming Language Learning».* Proceedings of the ACM on Programming Languages (OOPSLA 2024), Distinguished Paper. DOI: #link("https://dl.acm.org/doi/10.1145/3649812").
+ *Aquascope (Cognitive Engineering Lab).* Herramienta interactiva de visualización de ejecución y permisos de Ownership en Rust: #link("https://cognitive-engineering-lab.github.io/aquascope/").

== Personajes del curso

Los personajes *Profesor Rust* y *Baby Rust* (modelos 3D, esqueleto y animaciones) los ha generado el autor con *Tripo AI* (#link("https://www.tripo3d.ai/")) bajo licencia Pro, y se distribuyen con la licencia MIT del curso. La app los anima con *three.js* (#link("https://threejs.org/"), licencia MIT).

== Documentación oficial complementaria de Rust

Para profundizar tras completar este curso, se recomienda consultar la documentación oficial del proyecto Rust:

- *The Rust Edition Guide (Edition 2024):* #link("https://doc.rust-lang.org/edition-guide/rust-2024/")
- *Documentación de la Biblioteca Estándar (`std`):* #link("https://doc.rust-lang.org/std/") (accesible offline mediante `rustup doc --std`).
- *Rust by Example:* colección de ejemplos ejecutables comentados en #link("https://doc.rust-lang.org/rust-by-example/").
- *The Cargo Book:* guía completa del gestor de paquetes en #link("https://doc.rust-lang.org/cargo/").
- *The Rustonomicon:* referencia avanzada sobre Rust `unsafe` y sus invariantes en #link("https://doc.rust-lang.org/nomicon/").
- *Rustlings:* ejercicios prácticos interactivos en terminal para fijar cada capítulo en #link("https://github.com/rust-lang/rustlings").

== Aviso de atribución y licencias

Tanto *The Rust Programming Language* oficial (`rust-lang/book`) como la edición experimental de la Universidad de Brown (`cognitive-engineering-lab/rust-book`) se distribuyen bajo licencia dual *Apache License, Version 2.0* y *MIT License*. Este curso en español es una obra formativa de síntesis y adaptación pedagógica que reconoce expresamente el trabajo original de Steve Klabnik, Carol Nichols, Chris Krycho, Will Crichton, Gavin Gray, Shriram Krishnamurthi y toda la comunidad Rust.
