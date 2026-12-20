// ============================================================================
// Curso Completo de Rust en Español — Documento Principal
// Combina lo mejor de The Rust Programming Language (Edition 2024) y la
// Edición Experimental de la Universidad de Brown (Cognitive Engineering Lab).
// ============================================================================

#import "estilos.typ": *
#show: estilo

// Portada
#portada(
  titulo: "Curso Completo de Rust",
  subtitulo: "De cero a producción con el modelo mental de Ownership",
  edicion: "Edición 2024 · Rust 1.85+",
  descripcion: [
    Manual integral en español que combina la progresión oficial de *The Rust Programming Language* (Edición 2024, con programación asíncrona `async`/`await`, concurrencia y tres proyectos completos) con el modelo pedagógico de la *Universidad de Brown*: permisos visuales *R / W / O*, diagramas *Stack/Heap*, resolución sistemática de errores de *Ownership*, inventarios y autoevaluaciones resueltas.
  ],
)

// Índice general
#outline(
  title: [Índice general],
  indent: 1.4em,
  depth: 2,
)

// Introducción (sin numeración de capítulos/secciones)
#sin-numerar[
  #include "capitulos/00-introduccion.typ"
]

// ============================================================================
// MÓDULO I — FUNDAMENTOS DEL LENGUAJE
// ============================================================================
#parte(
  "I",
  "Fundamentos del Lenguaje",
  "Capítulos 1 al 3",
  [Configuración del entorno moderno con `rustup` y Cargo, construcción inmediata de tu primer proyecto real (*Juego de adivinanza*) y dominio de tipos, mutabilidad, sombreado, expresiones y control de flujo.],
)

#include "capitulos/01-primeros-pasos.typ"
#include "capitulos/02-juego-adivinanza.typ"
#include "capitulos/03-conceptos-comunes.typ"

// ============================================================================
// MÓDULO II — OWNERSHIP, TIPOS Y ESTRUCTURA DE PROYECTOS
// ============================================================================
#parte(
  "II",
  "Ownership, Tipos y Módulos",
  "Capítulos 4 al 7",
  [El núcleo conceptual de Rust: memoria Stack y Heap, modelo de permisos R/W/O de Brown University, guía práctica para corregir errores del *borrow checker*, `struct`, `enum`, `match`, `let...else` y arquitectura modular de crates.],
)

#include "capitulos/04-ownership.typ"
#include "capitulos/05-structs.typ"
#include "capitulos/06-enums-pattern-matching.typ"
#include "capitulos/07-paquetes-crates-modulos.typ"

// ============================================================================
// MÓDULO III — COLECCIONES, ERRORES, ABSTRACCIÓN Y PRUEBAS
// ============================================================================
#parte(
  "III",
  "Colecciones, Abstracción y Calidad",
  "Capítulos 8 al 12",
  [Estructuras de datos dinámicas en el *heap* (`Vec`, `String`, `HashMap`), gestión fiable de errores con `Result` y `?`, genéricos, traits, lifetimes, pruebas automatizadas y desarrollo con TDD del proyecto `minigrep`.],
)

#include "capitulos/08-colecciones.typ"
#include "capitulos/09-manejo-errores.typ"
#include "capitulos/10-genericos-traits-lifetimes.typ"
#include "capitulos/11-pruebas-automatizadas.typ"
#include "capitulos/12-proyecto-io-minigrep.typ"

// ============================================================================
// MÓDULO IV — FUNCIONAL, MEMORIA AVANZADA Y CONCURRENCIA
// ============================================================================
#parte(
  "IV",
  "Funcional, Memoria y Concurrencia",
  "Capítulos 13 al 17",
  [Closures e iteradores de coste cero, Cargo profesional y Workspaces, punteros inteligentes (`Box`, `Rc`, `RefCell`, `Weak`), concurrencia sin carreras de datos (`thread`, `mpsc`, `Arc<Mutex<T>>`) y programación asíncrona (`async`/`await`, `Future`, `Stream`, `Pin`).],
)

#include "capitulos/13-iteradores-closures.typ"
#include "capitulos/14-cargo-crates-io.typ"
#include "capitulos/15-smart-pointers.typ"
#include "capitulos/16-concurrencia.typ"
#include "capitulos/17-programacion-asincrona.typ"

// ============================================================================
// MÓDULO V — DISEÑO IDIOMÁTICO, RUST AVANZADO Y PROYECTO FINAL
// ============================================================================
#parte(
  "V",
  "Diseño Idiomático y Rust Avanzado",
  "Capítulos 18 al 21",
  [Composición, *trait objects* (`dyn Trait`) y compromisos de diseño, sintaxis completa de patrones, Rust `unsafe` y FFI 2024, traits y tipos avanzados, macros y construcción completa de un *Servidor Web Multihilo* con apagado elegante.],
)

#include "capitulos/18-poo-rust.typ"
#include "capitulos/19-patrones-matching.typ"
#include "capitulos/20-caracteristicas-avanzadas.typ"
#include "capitulos/21-proyecto-servidor-web.typ"

// ============================================================================
// APÉNDICES Y REFERENCIAS (sin numeración de capítulos/secciones)
// ============================================================================
#sin-numerar[
  #include "capitulos/apendices.typ"
  #include "capitulos/referencias.typ"
]
