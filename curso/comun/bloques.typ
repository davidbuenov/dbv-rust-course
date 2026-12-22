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
// @spec REQ-02, REQ-03, REQ-04, REQ-05, REQ-38, REQ-40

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

/// Lenguajes de las comparaciones (REQ-38), en el orden de las pestañas.
#let _lenguajes = ("python", "javascript", "csharp", "java", "cpp")

/// Un ejemplo de otro lenguaje: `(```python ...```, "salida esperada")` o `(codigo: ```python ...```, salida: "...")`.
#let _ejemplo(lenguaje, valor) = {
  let (codigo, salida) = if type(valor) == array { (valor.at(0), valor.at(1, default: none)) } else { (valor.at("codigo"), valor.at("salida", default: none)) }
  assert(type(codigo) == content and codigo.func() == raw, message: "#comparacion: el código de «" + lenguaje + "» va entre ``` ```")
  assert(salida != none, message: "#comparacion: falta la salida esperada de «" + lenguaje + "» (REQ-38: se ejecuta para comprobarla)")
  (lenguaje: lenguaje, codigo: codigo.text, salida: salida)
}

/// Comparación con otros lenguajes (REQ-38): a la izquierda el código de Rust; a la derecha una pestaña por lenguaje
/// (`python`, `javascript`, `csharp`, `java`, `cpp`; no hace falta traerlos todos) y debajo, en texto, la trampa.
/// Cada ejemplo lleva su salida esperada: `npm run verificar -- --comparaciones` los ejecuta y la compara.
/// En Rust, `compila: false` cuando el ejemplo existe para enseñar el error del compilador (entonces `salida` es none).
/// Corta la página como un reto: en la app es un componente con pestañas, no un dibujo.
#let comparacion(id, titulo, rust, trampa: none, salida: none, compila: true, python: none, javascript: none, csharp: none, java: none, cpp: none) = {
  assert(type(rust) == content and rust.func() == raw, message: "#comparacion: el código de Rust va entre ``` ```")
  assert(trampa != none, message: "#comparacion «" + id + "»: falta la trampa (la frase que explica la diferencia)")
  let dados = (python: python, javascript: javascript, csharp: csharp, java: java, cpp: cpp)
  let lenguajes = _lenguajes.filter(l => dados.at(l) != none).map(l => _ejemplo(l, dados.at(l)))
  assert(lenguajes.len() > 0, message: "#comparacion «" + id + "»: hace falta al menos un lenguaje")
  _marca(id)
  pagebreak(weak: true)
  _ancla
  [#metadata((
    clase: "comparacion", id: id, titulo: titulo,
    rust: (codigo: rust.text, salida: salida, compila: compila),
    lenguajes: lenguajes, trampa: trampa,
  )) <bloque>]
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

/// Personajes de los diálogos (REQ-40): el nombre que se lee y los gestos que tienen cara (`curso/comun/personajes/`,
/// generadas con `npm run personajes:fotos`).
#let _personajes = (
  rust: (nombre: (es: "Profesor Rust", en: "Professor Rust"), lado: left),
  baby: (nombre: (es: "Baby Rust", en: "Baby Rust"), lado: right),
)
#let _gestos = ("normal", "contento", "duda", "serio", "susto")
#let _nombre(quien) = _personajes.at(quien).nombre.at(_idioma, default: _personajes.at(quien).nombre.es)
#let _cara(quien, gesto, alto) = box(
  width: alto, height: alto, clip: true, radius: 50%, fill: _colores.codigo, stroke: 0.6pt + _colores.borde,
  image("/comun/personajes/" + quien + "-" + gesto + ".webp", width: 100%, height: 100%, fit: "cover", alt: ""),
)

/// Nota del profe (REQ-05): se queda dentro de la teoría, con borde, rótulo y la cara del Profesor Rust (REQ-40).
#let nota-profe(cuerpo) = if _esHtml {
  par[*#_r.nota:* #cuerpo]
} else {
  block(width: 100%, inset: (left: 8pt, y: 4pt), stroke: (left: 2pt + _colores.nota), grid(
    columns: (auto, 1fr), gutter: 8pt, align: (top, top),
    _cara("rust", "normal", 2.3em),
    [#text(font: _sans, size: 0.8em, weight: "bold", fill: _colores.nota, tracking: 0.06em)[#upper[#_r.nota]] \ #cuerpo],
  ))
}

/// Diálogo entre el Profesor Rust y Baby Rust (REQ-40). Cada turno es `("baby", [texto])` o `("rust", "duda", [texto])`,
/// con un gesto de `_gestos`. Se dibuja como una viñeta (el Profesor Rust a la izquierda, Baby Rust a la derecha) y en
/// la alternativa textual queda «Nombre: texto», sin imágenes: se entiende sin verlas.
///
/// Al escribir uno: (1) se entiende solo, sin el texto de alrededor: el primer turno dice el problema y, si se compara,
/// de qué lenguaje se viene; (2) Baby Rust es pícaro: chulea, pica al alumno y a su padre («papá»), y si le pillan lo
/// reconoce a regañadientes; (3) el Profesor Rust es justo, de humor seco (óxido, tuercas, café) y llama «hijo» a
/// Baby, nunca humilla; (4) lo técnico, comprobado: lo que se diga de otro lenguaje debe ser cierto (lo comprueba la
/// comparación del capítulo si la hay).
#let dialogo(..turnos) = {
  let turnos = turnos.pos().map(t => {
    assert(type(t) == array and t.len() in (2, 3), message: "#dialogo: cada turno es (\"rust\" o \"baby\", [texto]) o (quién, gesto, [texto])")
    let quien = t.at(0)
    assert(quien in _personajes, message: "#dialogo: «" + str(quien) + "» no es un personaje (rust o baby)")
    let gesto = if t.len() == 3 { t.at(1) } else { "normal" }
    assert(gesto in _gestos, message: "#dialogo: el gesto «" + str(gesto) + "» no existe; hay " + _gestos.join(", "))
    (quien: quien, gesto: gesto, cuerpo: t.last())
  })
  [#metadata((clase: "dialogo", turnos: turnos.len())) <bloque>]
  if _esHtml {
    for t in turnos { par[*#_nombre(t.quien):* #t.cuerpo] }
  } else {
    block(width: 100%, above: 1em, below: 1.1em, {
      for t in turnos {
        let izquierda = _personajes.at(t.quien).lado == left
        let color = if t.quien == "rust" { _colores.marca } else { _colores.nota }
        let bocadillo = block(
          width: 100%, inset: (x: 9pt, y: 6pt), radius: 7pt, fill: _colores.codigo, stroke: 0.6pt + color,
          [#text(font: _sans, size: 0.78em, weight: "bold", fill: color)[#_nombre(t.quien)] \ #t.cuerpo],
        )
        let cara = _cara(t.quien, t.gesto, 2.6em)
        block(breakable: false, below: 0.55em, grid(
          columns: if izquierda { (auto, 1fr, 2.2em) } else { (2.2em, 1fr, auto) }, gutter: 7pt, align: horizon,
          ..if izquierda { (cara, bocadillo, []) } else { ([], bocadillo, cara) },
        ))
      }
    })
  }
}
