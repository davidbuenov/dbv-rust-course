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
// `construir.mjs` compila una vez más a HTML para sacar la alternativa textual (lectores de pantalla): ahí no se
// aplica el estilo visual, solo importa la estructura (títulos, párrafos, listas).
#let _esHtml = sys.inputs.at("salida", default: "") == "html"

/// Idioma del capítulo (REQ-21): lo fija `construir.mjs` con `--input idioma=<código>`. Los rótulos que pone este
/// fichero (no los del capítulo) salen en ese idioma; un idioma sin rótulos propios usa los del español.
#let _idioma = sys.inputs.at("idioma", default: "es")
#let _rotulos = (
  es: (capitulo: "Capítulo", adaptado: "Adaptado de", nota: "Nota del profe", columnas: ("Pila (stack)", "Montón (heap)"), vacios: ("(vacía)", "(sin asignaciones)")),
  en: (capitulo: "Chapter", adaptado: "Adapted from", nota: "Teacher's note", columnas: ("Stack", "Heap"), vacios: ("(empty)", "(no allocations)")),
)
#let _r = _rotulos.at(_idioma, default: _rotulos.es)
#let _colores = if _tema == "oscuro" {
  (fondo: rgb("#0d1117"), texto: rgb("#e6edf3"), acento: rgb("#58a6ff"), nota: rgb("#d29922"),
   marca: rgb("#f0875b"), marca-oscura: rgb("#f4a98a"), gris: rgb("#9aa7b4"), borde: rgb("#30363d"), codigo: rgb("#161b22"), enlace: rgb("#79b8ff"))
} else {
  (fondo: white, texto: rgb("#1f2328"), acento: rgb("#0969da"), nota: rgb("#9a6700"),
   marca: rgb("#c84122"), marca-oscura: rgb("#8f2913"), gris: rgb("#52606d"), borde: rgb("#d9e2ec"), codigo: rgb("#f6f8fa"), enlace: rgb("#1d5fa7"))
}

// Familias: solo las que lleva Typst por dentro más Inter (OFL, `curso/comun/fuentes/`), para que el resultado sea
// idéntico en cualquier equipo. Se compila con `--ignore-system-fonts`. Cuerpo en serif; títulos, rótulos y
// cabeceras en Inter; el título del capítulo, además, con el espaciado apretado de la portada.
#let _serif = ("Libertinus Serif",)
#let _sans = ("Inter",)
#let _titulo = ("Inter",)
#let _mono = ("DejaVu Sans Mono",)

/// Número del capítulo en curso (lo fija `capitulo`) y contador de sus secciones: «1.1», «1.2»…
#let _numero = state("capitulo-numero", none)
#let _seccion = counter("capitulo-seccion")

/// Ajustes comunes: página de altura automática (un SVG por bloque) y sin fondo propio (se ve el del tema de la app: blanco, negro, sepia…), tema, tipografía y tamaño.
#let base(doc) = {
  set page(width: _medidas.ancho, height: auto, margin: (x: 4mm, y: 3mm), fill: none)
  set text(size: _medidas.tam, fill: _colores.texto, lang: _idioma, font: _serif)
  if _esHtml {
    show raw.where(block: true): it => block(fill: rgb("#8883"), inset: 6pt, radius: 4pt, width: 100%, it)
    doc
  } else {
    set par(justify: _escala == "normal", leading: 0.66em, spacing: 1em)
    set text(hyphenate: true)
    set list(indent: 0.9em, body-indent: 0.5em, marker: text(fill: _colores.marca)[•])
    set enum(indent: 0.9em, body-indent: 0.5em)

    // Título del capítulo: filete de color debajo, como en el libro compilado.
    show heading.where(level: 1): it => block(width: 100%, breakable: false, below: 0.9em)[
      #set text(font: _titulo, size: 1.75em, weight: "bold", fill: _colores.texto, tracking: -0.03em)
      #set par(justify: false, leading: 0.4em)
      #it.body
      #v(0.35em, weak: true)
      #line(length: 100%, stroke: 1.6pt + _colores.marca)
    ]
    show heading.where(level: 2): it => {
      _seccion.step()
      block(above: 1.5em, below: 0.6em, breakable: false, sticky: true)[
        #set text(font: _sans, size: 1.22em, weight: "bold", fill: _colores.texto)
        #set par(justify: false)
        #context {
          let n = _numero.get()
          if n != none { text(fill: _colores.marca)[#(str(n) + "." + str(_seccion.get().first()))#h(0.45em)] }
        }#it.body
        #v(0.55em)
      ]
    }
    show heading.where(level: 3): it => block(above: 1.1em, below: 0.4em, breakable: false, sticky: true)[
      #set text(font: _sans, size: 1.02em, weight: "semibold", fill: _colores.marca-oscura)
      #set par(justify: false)
      #it.body
      #v(0.3em)
    ]

    show raw.where(block: false): it => box(
      fill: _colores.codigo, stroke: 0.4pt + _colores.borde,
      inset: (x: 3pt, y: 0pt), outset: (y: 2.4pt), radius: 3pt,
      text(font: _mono, size: 0.82em, fill: _colores.marca-oscura, it),
    )
    show raw.where(block: true): it => block(
      width: 100%, above: 0.9em, below: 1em,
      fill: _colores.codigo,
      stroke: (left: 3pt + _colores.marca, rest: 0.5pt + _colores.borde),
      inset: (x: 10pt, y: 7pt), radius: (right: 5pt, left: 0pt),
    )[
      #if it.lang != none {
        align(right, box(
          fill: _colores.borde, inset: (x: 4pt, y: 1.5pt), radius: 2pt,
          text(font: _sans, size: 0.55em, weight: "bold", fill: _colores.gris, tracking: 0.05em)[#upper(it.lang)],
        ))
        v(-0.9em)
      }
      #set text(font: _mono, size: 0.8em, fill: _colores.texto)
      #set par(leading: 0.55em, justify: false)
      #it
    ]
    show link: it => text(fill: _colores.enlace, underline(stroke: 0.4pt + _colores.enlace, offset: 2pt, it))
    set table(
      stroke: (x, y) => (
        top: if y == 0 { 1.2pt + _colores.marca } else { none },
        bottom: if y == 0 { 1.2pt + _colores.marca } else { 0.4pt + _colores.borde },
      ),
      inset: (x: 6pt, y: 4.5pt),
    )
    show table.cell.where(y: 0): set text(font: _sans, weight: "semibold", size: 0.85em)
    doc
  }
}

/// Marca para la alternativa textual: solo existe en la exportación a HTML.
#let _marca(id) = context if target() == "html" { html.elem("hr", attrs: (data-bloque: id)) }

/// Un cuerpo mínimo: si un reto o ejercicio es lo último del capítulo, su página existe (sin él, Typst no crearía
/// la página de después y la posición del `metadata` sería la de la teoría anterior).
#let _ancla = block(height: 0.1pt, width: 100%)

/// Datos del capítulo (identificador estable, igual en todos los idiomas).
/// Con `numero` se pone el rótulo «CAPÍTULO N» encima del título y las secciones se numeran «N.1», «N.2»…
#let capitulo(id, titulo, numero: none, etiqueta: auto) = {
  let etiqueta = if etiqueta == auto { _r.capitulo } else { etiqueta }
  [#metadata((clase: "capitulo", id: id, titulo: titulo)) <bloque>]
  _numero.update(numero)
  _seccion.update(0)
  if not _esHtml and numero != none {
    block(above: 0.4em, below: 0.5em, text(font: _sans, size: 0.78em, weight: "bold", fill: _colores.marca, tracking: 0.12em)[#upper(etiqueta) #numero])
  }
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
/// `dependencias` (REQ-23): crates que necesita, por ejemplo `("rand": "0.10")`. La app los descarga con `cargo` solo
/// tras avisar al alumno; `npm run verificar -- --crates` los comprueba (necesita red).
#let codigo(id, bloque, ejecutable: false, dependencias: (:)) = {
  bloque
  [#metadata((clase: "codigo", id: id, ejecutable: ejecutable, codigo: bloque.text, dependencias: dependencias)) <bloque>]
}

/// Término del glosario (REQ-20): `definicion` es una cadena en marcado Typst. Se ve como una entrada («nombre: definición») y deja sus datos en el manifiesto.
/// `capitulo` es el identificador del capítulo donde se explica (el glosario enlaza a él); `alias` son otras formas
/// de buscarlo (por ejemplo, el nombre en el otro idioma).
#let termino(id, nombre, definicion, capitulo: none, alias: ()) = {
  block(width: 100%, above: 0.7em, below: 0.3em, breakable: false)[*#nombre*: #eval(definicion, mode: "markup")]
  [#metadata((clase: "termino", id: id, nombre: nombre, definicion: definicion, capitulo: capitulo, alias: alias)) <bloque>]
}

/// Diagrama de memoria de un instante (REQ-08): pila a la izquierda, montón a la derecha. Cada elemento es
/// `(nombre, valor)` o `(nombre, valor, marca)`; la marca ("nuevo", "movido"…) se escribe además de colorearse.
/// `columnas` rotula las dos zonas: por defecto pila y montón; con otro par sirve para, por ejemplo, variables y permisos.
#let diagrama-memoria(stack: (), heap: (), columnas: auto, vacios: auto) = {
  let columnas = if columnas == auto { _r.columnas } else { columnas }
  let vacios = if vacios == auto { _r.vacios } else { vacios }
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
    columna(columnas.at(0), _colores.acento, stack, vacios.at(0)),
    columna(columnas.at(1), _colores.nota, heap, vacios.at(1)),
  ))
}

/// Diagrama paso a paso (REQ-08): cada paso es un SVG; la app los recorre con «Anterior» y «Siguiente».
/// `pasos` es una lista de `(leyenda: "…", stack: (…), heap: (…))`. La `leyenda` es el texto que leen los lectores
/// de pantalla, así que debe describir lo que se ve (qué hay en cada zona y qué cambió).
#let diagrama(id, titulo, pasos, columnas: auto, vacios: auto) = {
  for (i, p) in pasos.enumerate() {
    _marca(id + "-" + str(i + 1))
    pagebreak(weak: true)
    diagrama-memoria(stack: p.at("stack", default: ()), heap: p.at("heap", default: ()), columnas: columnas, vacios: vacios)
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
  block(width: 100%, inset: (y: 2pt), text(size: 0.8em, style: "italic", fill: _colores.gris)[#_r.adaptado #f.nombre (#f.licencia): #detalle.])
}

/// Nota del profe (REQ-05): se queda dentro de la teoría, con borde y rótulo propios.
#let nota-profe(cuerpo) = block(
  width: 100%, inset: (left: 8pt, y: 4pt), stroke: (left: 2pt + _colores.nota),
  [#text(font: _sans, size: 0.8em, weight: "bold", fill: _colores.nota, tracking: 0.06em)[#if _esHtml [#_r.nota] else [#upper[#_r.nota]]] \ #cuerpo],
)
