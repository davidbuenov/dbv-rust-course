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
  [#metadata((clase: "ejercicio", id: id, titulo: titulo, enunciado: enunciado, pistas: pistas)) <bloque>]
}

/// Bloque de código de la teoría (REQ-04): se ve igual que un `raw`, pero además deja su texto en el manifiesto para
/// poder copiarlo y, si `ejecutable`, abrirlo en el editor. El código va como argumento: `#codigo("id", ```rust ... ```)`.
#let codigo(id, bloque, ejecutable: false) = {
  bloque
  [#metadata((clase: "codigo", id: id, ejecutable: ejecutable, codigo: bloque.text)) <bloque>]
}

/// Nota del profe (REQ-05): se queda dentro de la teoría, con borde y rótulo propios.
#let nota-profe(cuerpo) = block(
  width: 100%, inset: (left: 8pt, y: 4pt), stroke: (left: 2pt + _colores.nota),
  [#text(weight: "bold", fill: _colores.nota)[Nota del profe] \ #cuerpo],
)
