// =============================================================================
// dbv-rust-course — Bloques semánticos del curso (Typst)
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// El contenido del curso se escribe con estas funciones. Cada elemento interactivo (reto, ejercicio)
// corta la página y deja un `metadata` etiquetado: `scripts/curso/construir.mjs` convierte cada
// página en un bloque de teoría (SVG) y cada `metadata` en un componente de la app.
//
// Entradas (`--input`): tema = claro | oscuro, escala = normal | ampliada.
//
// @spec REQ-02, REQ-03, REQ-04, REQ-05

#let _tema = sys.inputs.at("tema", default: "claro")
#let _escala = sys.inputs.at("escala", default: "normal")

// Una sola fuente de verdad de las medidas: la ampliada es la de «texto grande» (16 pt, ancho estrecho)
// para poder agrandar sin desplazamiento horizontal.
#let _medidas = if _escala == "ampliada" { (tam: 16pt, ancho: 90mm) } else { (tam: 11pt, ancho: 160mm) }
#let _colores = if _tema == "oscuro" {
  (fondo: rgb("#0d1117"), texto: rgb("#e6edf3"), acento: rgb("#58a6ff"), nota: rgb("#d29922"))
} else {
  (fondo: white, texto: rgb("#1f2328"), acento: rgb("#0969da"), nota: rgb("#9a6700"))
}

/// Ajustes comunes: página de altura automática (un SVG por bloque), tema y tamaño.
#let base(doc) = {
  set page(width: _medidas.ancho, height: auto, margin: (x: 4mm, y: 3mm), fill: _colores.fondo)
  set text(size: _medidas.tam, fill: _colores.texto, lang: "es")
  show raw.where(block: true): it => block(fill: rgb("#8883"), inset: 6pt, radius: 4pt, width: 100%, it)
  doc
}

/// Marca para la alternativa textual: solo existe en la exportación a HTML.
#let _marca(id) = context if target() == "html" { html.elem("hr", attrs: (data-bloque: id)) }

/// Un cuerpo mínimo: si un reto o ejercicio es lo último del capítulo, su página existe (sin él, Typst no crearía
/// la página de después y la posición del `metadata` sería la de la teoría anterior).
#let _ancla = block(height: 0.1pt, width: 100%)

/// Datos del capítulo (identificador estable, igual en todos los idiomas).
#let capitulo(id, titulo) = {
  [#metadata((clase: "capitulo", id: id, titulo: titulo)) <bloque>]
  heading(level: 1, titulo)
}

/// Reto: `tipo` es predecir, senalar, arreglar o explicar (REQ-13). Según el tipo:
/// - predecir: `codigo` y `respuesta: (compila: true|false)` o `(imprime: "texto")`.
/// - senalar: `codigo` (no compila) y `respuesta: (linea: N)`, la línea que rechaza el compilador.
/// - arreglar: sus ficheros `inicial.rs`, `solucion.rs` y `tests.rs` van en `ejercicios/<id>/`, como un ejercicio.
/// - explicar: solo el enunciado.
/// `explicacion` se enseña después de responder; `pistas` es una lista de textos, de la más sutil a la más clara.
#let reto(id, tipo, enunciado, codigo: none, respuesta: none, explicacion: none, pistas: ()) = {
  _marca(id)
  pagebreak(weak: true)
  _ancla
  [#metadata((
    clase: "reto", id: id, tipo: tipo, enunciado: enunciado,
    codigo: if codigo == none { none } else { codigo.text },
    respuesta: respuesta, explicacion: explicacion, pistas: pistas,
  )) <bloque>]
}

/// Ejercicio con tests: el código vive en `ejercicios/<id>/{inicial,solucion,tests}.rs` junto al capítulo (REQ-12).
#let ejercicio(id, titulo, enunciado: "", pistas: ()) = {
  _marca(id)
  pagebreak(weak: true)
  _ancla
  [#metadata((clase: "ejercicio", id: id, titulo: titulo, enunciado: enunciado, pistas: pistas)) <bloque>]
}

/// Bloque de código de la teoría (REQ-04): se ve igual que un `raw`, pero además deja su texto en el manifiesto para
/// poder copiarlo y, si `ejecutable`, abrirlo en el editor. El código va como argumento: `#codigo("id", ```rust ... ```)`.
#let codigo(id, bloque, ejecutable: false) = {
  bloque
  [#metadata((clase: "codigo", id: id, ejecutable: ejecutable, codigo: bloque.text)) <bloque>]
}

/// Diagrama de memoria de un instante (REQ-08): pila a la izquierda, montón a la derecha. Cada elemento es
/// `(nombre, valor)` o `(nombre, valor, marca)`; la marca ("nuevo", "movido"…) se escribe además de colorearse.
#let diagrama-memoria(stack: (), heap: ()) = {
  let celda(item, color) = block(
    width: 100%, fill: _colores.fondo, stroke: 0.6pt + color, radius: 3pt, inset: (x: 7pt, y: 4pt), below: 4pt,
    grid(
      columns: (auto, 1fr), gutter: 6pt,
      text(font: "DejaVu Sans Mono", size: 0.8em, weight: "bold", fill: color)[#item.at(0)],
      align(right, text(font: "DejaVu Sans Mono", size: 0.8em)[#item.at(1)#if item.len() > 2 [ #text(weight: "bold", fill: color)[ [#item.at(2)]]]]),
    ),
  )
  let columna(titulo, color, items, vacio) = block(
    width: 100%, stroke: 0.8pt + color, radius: 4pt, inset: 8pt,
    [#text(weight: "bold", fill: color, size: 0.85em)[#titulo]
     #v(0.3em)
     #if items.len() == 0 { text(style: "italic", size: 0.85em)[#vacio] } else { for it in items { celda(it, color) } }],
  )
  block(breakable: false, grid(
    columns: (1fr, 1fr), gutter: 8pt, align: top,
    columna("Pila (stack)", _colores.acento, stack, "(vacía)"),
    columna("Montón (heap)", _colores.nota, heap, "(sin asignaciones)"),
  ))
}

/// Diagrama paso a paso (REQ-08): cada paso es un SVG; la app los recorre con «Anterior» y «Siguiente».
/// `pasos` es una lista de `(leyenda: "…", stack: (…), heap: (…))`. La `leyenda` es el texto que leen los lectores
/// de pantalla, así que debe describir lo que se ve (qué hay en cada zona y qué cambió).
#let diagrama(id, titulo, pasos) = {
  for (i, p) in pasos.enumerate() {
    _marca(id + "-" + str(i + 1))
    pagebreak(weak: true)
    diagrama-memoria(stack: p.at("stack", default: ()), heap: p.at("heap", default: ()))
    [#metadata((clase: "paso", id: id, titulo: titulo, n: i + 1, total: pasos.len(), leyenda: p.leyenda)) <bloque>]
  }
  _marca(id + "-fin")
  pagebreak(weak: true)
}

/// Fuentes adaptadas (REQ-06): la misma lista que `src/fuentes/fuentes.js` y la tabla del README.
#let _fuentes = (
  "rust-book": (nombre: "The Rust Programming Language", licencia: "MIT / Apache-2.0"),
  "brown": (nombre: "The Rust Programming Language: Experimental Edition (Brown University)", licencia: "MIT / Apache-2.0"),
  "aquascope": (nombre: "Aquascope", licencia: "MIT"),
)

/// Atribución de un texto, diagrama o ejemplo adaptado de otra fuente: `#atribucion("brown", "modelo de permisos R/W/O")`.
/// Si la fuente no está en `_fuentes`, la compilación falla: así no se puede adaptar algo sin citarlo.
#let atribucion(fuente, detalle) = {
  let f = _fuentes.at(fuente)
  block(width: 100%, inset: (y: 2pt), text(size: 0.8em, style: "italic")[Adaptado de #f.nombre (#f.licencia): #detalle.])
}

/// Nota del profe (REQ-05): se queda dentro de la teoría, con borde y rótulo propios.
#let nota-profe(cuerpo) = block(
  width: 100%, inset: (left: 8pt, y: 4pt), stroke: (left: 2pt + _colores.nota),
  [#text(weight: "bold", fill: _colores.nota)[Nota del profe] \ #cuerpo],
)
