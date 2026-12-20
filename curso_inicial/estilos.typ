// ============================================================================
// Curso Completo de Rust en Español — Hoja de Estilos y Componentes Visuales
// Compatible con Typst 0.15.1 (sin dependencias externas)
// ============================================================================

// Paleta de colores inspirada en Rust
#let color-rust = rgb("#C84122")       // Naranja óxido principal
#let color-rust-oscuro = rgb("#8F2913")
#let color-rust-suave = rgb("#FDF2EE")
#let color-tinta = rgb("#1E242B")      // Texto principal (gris pizarra oscuro)
#let color-gris = rgb("#52606D")       // Texto secundario
#let color-borde = rgb("#D9E2EC")      // Bordes sutiles
#let color-fondo-codigo = rgb("#F6F8FA")
#let color-fondo-suave = rgb("#F8FAFC")

// Colores semánticos (cajas y permisos R/W/O/F estilo Aquascope/Brown)
#let color-azul = rgb("#1D5FA7")
#let color-azul-suave = rgb("#EEF5FC")
#let color-verde = rgb("#1B7A4E")
#let color-verde-suave = rgb("#ECF8F2")
#let color-ambar = rgb("#B45309")
#let color-ambar-suave = rgb("#FEF6E7")
#let color-rojo = rgb("#B91C1C")
#let color-rojo-suave = rgb("#FEF0F0")
#let color-morado = rgb("#6D28D9")
#let color-morado-suave = rgb("#F4F0FD")

// Familias tipográficas verificadas en el sistema
#let fuente-cuerpo = ("Libertinus Serif", "Charter", "Georgia")
#let fuente-sans = ("Avenir Next", "Helvetica Neue", "Arial")
#let fuente-mono = ("DejaVu Sans Mono", "Menlo", "SF NS Mono")

// ----------------------------------------------------------------------------
// Función principal de estilo del documento
// ----------------------------------------------------------------------------
#let estilo(doc) = {
  set document(
    title: "Curso Completo de Rust — De cero a producción (Edición 2024)",
    author: "Curso de Rust en Español",
  )

  set page(
    paper: "a4",
    margin: (top: 2.4cm, bottom: 2.4cm, left: 2.3cm, right: 2.3cm),
    header: context {
      let pag = counter(page).get().first()
      if pag > 1 {
        let caps = query(selector(heading.where(level: 1)).before(here()))
        let titulo-cap = if caps.len() > 0 { caps.last().body } else { [Curso de Rust] }
        set text(font: fuente-sans, size: 8.5pt, fill: color-gris)
        grid(
          columns: (1fr, auto),
          align: (left, right),
          [Curso Completo de Rust · Edición 2024],
          emph(titulo-cap),
        )
        v(-4pt)
        line(length: 100%, stroke: 0.5pt + color-borde)
      }
    },
    footer: context {
      let pag = counter(page).get().first()
      if pag > 1 {
        set text(font: fuente-sans, size: 8.5pt, fill: color-gris)
        line(length: 100%, stroke: 0.5pt + color-borde)
        v(-4pt)
        grid(
          columns: (1fr, auto),
          align: (left, right),
          [Rust Edition 2024 · Referencia TRPL + Brown University],
          strong[#pag],
        )
      }
    },
  )

  set text(
    font: fuente-cuerpo,
    size: 10.5pt,
    fill: color-tinta,
    lang: "es",
    region: "ES",
  )

  set par(
    justify: true,
    leading: 0.68em,
    spacing: 0.9em,
  )

  set list(indent: 1.1em, body-indent: 0.5em, marker: text(fill: color-rust)[•])
  set enum(indent: 1.1em, body-indent: 0.5em)

  set heading(numbering: "1.1")

  // Encabezado nivel 1: Capítulo
  show heading.where(level: 1): it => {
    pagebreak(weak: true)
    v(0.3em)
    block(width: 100%, breakable: false, sticky: true)[
      #if it.numbering != none {
        text(
          font: fuente-sans,
          size: 9.5pt,
          weight: "bold",
          fill: color-rust,
          tracking: 0.1em,
        )[CAPÍTULO #context counter(heading).display(it.numbering)]
        v(0.15em)
      }
      #text(
        font: fuente-sans,
        size: 19.5pt,
        weight: "bold",
        fill: color-tinta,
      )[#it.body]
      #v(0.35em)
      #line(length: 100%, stroke: 1.5pt + color-rust)
    ]
    v(0.85em)
  }

  // Encabezado nivel 2: Sección
  show heading.where(level: 2): it => {
    v(1.05em)
    block(breakable: false, sticky: true)[
      #set text(font: fuente-sans, size: 13pt, weight: "bold", fill: color-tinta)
      #if it.numbering != none {
        text(fill: color-rust)[#context counter(heading).display(it.numbering) ]
      }
      #it.body
    ]
    v(0.3em)
  }

  // Encabezado nivel 3: Subsección
  show heading.where(level: 3): it => {
    v(0.75em)
    block(breakable: false, sticky: true)[
      #set text(font: fuente-sans, size: 11pt, weight: "semibold", fill: color-rust-oscuro)
      #if it.numbering != none {
        text(fill: color-gris)[#context counter(heading).display(it.numbering) ]
      }
      #it.body
    ]
    v(0.2em)
  }

  // Código en línea
  show raw.where(block: false): it => box(
    fill: color-fondo-codigo,
    stroke: 0.4pt + color-borde,
    inset: (x: 3.5pt, y: 1.2pt),
    outset: (y: 1.2pt),
    radius: 3pt,
    text(font: fuente-mono, size: 8.7pt, fill: color-rust-oscuro, it),
  )

  // Bloques de código
  show raw.where(block: true): it => {
    v(0.35em)
    block(
      width: 100%,
      fill: color-fondo-codigo,
      stroke: (left: 3pt + color-rust, rest: 0.5pt + color-borde),
      inset: (x: 11pt, y: 8pt),
      radius: (right: 4pt, left: 0pt),
      breakable: true,
    )[
      #if it.lang != none {
        align(right)[
          #box(
            fill: color-borde,
            inset: (x: 5pt, y: 1.5pt),
            radius: 2pt,
            text(font: fuente-sans, size: 6.8pt, weight: "bold", fill: color-gris)[#upper(it.lang)],
          )
        ]
        v(-0.6em)
      }
      #set text(font: fuente-mono, size: 8.5pt, fill: color-tinta)
      #set par(leading: 0.55em, justify: false)
      #it
    ]
    v(0.35em)
  }

  // Enlaces
  show link: it => text(fill: color-azul, underline(stroke: 0.4pt + color-azul, offset: 2pt, it))

  // Tablas
  set table(
    stroke: (x, y) => (
      bottom: if y == 0 { 1.2pt + color-rust } else { 0.4pt + color-borde },
      top: if y == 0 { 1.2pt + color-rust } else { none },
      left: none,
      right: none,
    ),
    inset: (x: 8pt, y: 5.5pt),
    fill: (x, y) => if y == 0 { color-rust-suave } else if calc.odd(y) { white } else { color-fondo-suave },
  )
  show table.cell.where(y: 0): set text(font: fuente-sans, size: 8.8pt, weight: "bold", fill: color-tinta)

  // Índice (reglas show-set nativas de Typst 0.15)
  show outline.entry.where(level: 1): set block(above: 0.9em)
  show outline.entry.where(level: 1): set text(font: fuente-sans, weight: "bold", fill: color-tinta)
  show outline.entry.where(level: 2): set text(font: fuente-sans, size: 9.2pt, fill: color-gris)

  doc
}

// Envuelve secciones sin numeración (Introducción, Apéndices, Referencias)
#let sin-numerar(cuerpo) = {
  set heading(numbering: none)
  cuerpo
}

// ----------------------------------------------------------------------------
// Portada del curso
// ----------------------------------------------------------------------------
#let portada(
  titulo: "Curso Completo de Rust",
  subtitulo: "De cero a producción con el modelo mental de Ownership",
  edicion: "Edición 2024 · Rust 1.85+",
  descripcion: none,
) = {
  page(margin: (top: 0cm, bottom: 2cm, left: 2.3cm, right: 2.3cm), header: none, footer: none)[
    #place(
      top + left,
      dx: -2.3cm,
      rect(width: 21cm, height: 1.4cm, fill: color-rust),
    )
    #v(3.6cm)

    #box(
      fill: color-rust-suave,
      stroke: 0.8pt + color-rust,
      inset: (x: 10pt, y: 4pt),
      radius: 3pt,
      text(font: fuente-sans, size: 9.5pt, weight: "bold", fill: color-rust, tracking: 0.08em)[
        #upper(edicion)
      ],
    )

    #v(0.85cm)
    #text(font: fuente-sans, size: 35pt, weight: "bold", fill: color-tinta, tracking: -0.02em)[
      #titulo
    ]

    #v(0.4cm)
    #text(font: fuente-sans, size: 15pt, weight: "medium", fill: color-gris)[
      #subtitulo
    ]

    #v(0.75cm)
    #line(length: 4.5cm, stroke: 3pt + color-rust)

    #v(1cm)
    #if descripcion != none {
      block(width: 94%)[
        #set text(size: 11.2pt, fill: color-tinta)
        #descripcion
      ]
    }

    #v(1.4cm)
    #block(
      width: 100%,
      fill: color-fondo-suave,
      stroke: 0.8pt + color-borde,
      radius: 6pt,
      inset: 16pt,
    )[
      #text(font: fuente-sans, size: 9.2pt, weight: "bold", fill: color-rust, tracking: 0.06em)[
        QUÉ INTEGRA ESTE CURSO
      ]
      #v(0.55em)
      #grid(
        columns: (1fr, 1fr),
        gutter: 14pt,
        [
          #text(font: fuente-sans, weight: "bold", size: 10pt)[The Rust Programming Language (Oficial)] \
          #text(size: 9.4pt, fill: color-gris)[
            Recorrido completo de 21 capítulos actualizados a Rust 2024: fundamentos, `async`/`await`, concurrencia, `unsafe`, macros y 3 proyectos completos paso a paso.
          ]
        ],
        [
          #text(font: fuente-sans, weight: "bold", size: 10pt)[Edición Experimental de Brown University] \
          #text(size: 9.4pt, fill: color-gris)[
            Modelo mental de permisos #strong[R/W/O/F], diagramas de memoria Stack y Heap, guía sistemática para corregir errores de Ownership, inventarios y autoevaluaciones.
          ]
        ],
      )
    ]

    #v(1fr)
    #line(length: 100%, stroke: 0.6pt + color-borde)
    #v(0.4em)
    #grid(
      columns: (1fr, auto),
      text(font: fuente-sans, size: 9pt, fill: color-gris)[
        Material formativo en español · Referencias, fuentes y licencias en el apartado final
      ],
      text(font: fuente-sans, size: 9pt, weight: "bold", fill: color-rust)[
        Typst · Rust Edition 2024
      ],
    )
  ]
}

// ----------------------------------------------------------------------------
// Portadilla de Módulo / Parte
// ----------------------------------------------------------------------------
#let parte(numero, titulo, capitulos, descripcion) = {
  pagebreak(weak: true)
  v(2.8cm)
  block(
    width: 100%,
    fill: color-rust-suave,
    stroke: (left: 4.5pt + color-rust, rest: 0.5pt + color-borde),
    inset: (x: 20pt, y: 20pt),
    radius: (right: 6pt),
  )[
    #text(font: fuente-sans, size: 10pt, weight: "bold", fill: color-rust, tracking: 0.14em)[
      MÓDULO #numero
    ]
    #v(0.35em)
    #text(font: fuente-sans, size: 24pt, weight: "bold", fill: color-tinta)[#titulo]
    #v(0.35em)
    #text(font: fuente-sans, size: 10pt, weight: "semibold", fill: color-rust-oscuro)[#capitulos]
    #v(0.6em)
    #line(length: 3.5cm, stroke: 1.5pt + color-rust)
    #v(0.6em)
    #text(size: 10.6pt, fill: color-tinta)[#descripcion]
  ]
}

// ----------------------------------------------------------------------------
// Cajas pedagógicas (Callouts)
// ----------------------------------------------------------------------------
#let _caja(titulo, icono, color-borde-izq, color-fondo, cuerpo) = {
  v(0.45em)
  block(
    width: 100%,
    fill: color-fondo,
    stroke: (left: 3.5pt + color-borde-izq, rest: 0.4pt + color-borde),
    inset: (x: 12pt, y: 9pt),
    radius: (right: 4pt),
    breakable: true,
  )[
    #text(font: fuente-sans, size: 9.4pt, weight: "bold", fill: color-borde-izq)[
      #icono #h(0.3em) #titulo
    ]
    #v(0.3em)
    #set text(size: 9.8pt)
    #cuerpo
  ]
  v(0.45em)
}

#let nota(titulo: "Nota", cuerpo) = _caja(titulo, "ℹ", color-azul, color-azul-suave, cuerpo)
#let consejo(titulo: "Buena práctica", cuerpo) = _caja(titulo, "✓", color-verde, color-verde-suave, cuerpo)
#let atencion(titulo: "Atención", cuerpo) = _caja(titulo, "⚠", color-ambar, color-ambar-suave, cuerpo)
#let principio(titulo, cuerpo) = _caja(titulo, "◆", color-rust, color-rust-suave, cuerpo)

// Etiquetas visuales para bloques que compilan / no compilan
#let etiqueta-compila(ok: true, texto: auto) = {
  let c = if ok { color-verde } else { color-rojo }
  let bg = if ok { color-verde-suave } else { color-rojo-suave }
  let t = if texto != auto { texto } else if ok { "Compila correctamente" } else { "No compila (rechazado por rustc)" }
  v(0.3em)
  box(
    fill: bg,
    stroke: 0.6pt + c,
    inset: (x: 6pt, y: 2pt),
    radius: 3pt,
    text(font: fuente-sans, size: 8pt, weight: "bold", fill: c)[
      #(if ok { "✓ " } else { "✗ " })#t
    ],
  )
  v(-0.25em)
}

// ----------------------------------------------------------------------------
// Modelo de Permisos R / W / O / F (inspirado en Brown University / Aquascope)
// ----------------------------------------------------------------------------
#let _badge-perm(letra, activo, color-activo, cambio: none) = {
  let prefijo = if cambio == "+" { "+" } else if cambio == "-" { "−" } else if cambio == "r" { "↺" } else { "" }
  box(
    fill: if activo { color-activo } else { color-fondo-suave },
    stroke: if activo { 0.6pt + color-activo } else { 0.5pt + color-borde },
    inset: (x: 4pt, y: 1.5pt),
    radius: 2.5pt,
    text(
      font: fuente-mono,
      size: 7.8pt,
      weight: "bold",
      fill: if activo { white } else { color-borde },
    )[#prefijo#letra],
  )
}

#let perm(r: false, w: false, o: false, f: none, cr: none, cw: none, co: none, cf: none) = {
  box[
    #_badge-perm("R", r, color-azul, cambio: cr)#h(2pt)#_badge-perm("W", w, color-ambar, cambio: cw)#h(2pt)#_badge-perm("O", o, color-rust, cambio: co)#if f != none [#h(2pt)#_badge-perm("F", f, color-morado, cambio: cf)]
  ]
}

#let tabla-permisos(titulo: "Trazado de permisos (modelo R / W / O)", filas) = {
  v(0.45em)
  block(
    width: 100%,
    stroke: 0.6pt + color-borde,
    radius: 4pt,
    inset: 0pt,
    breakable: true,
  )[
    #block(
      width: 100%,
      fill: color-tinta,
      inset: (x: 10pt, y: 5pt),
      radius: (top: 4pt),
    )[
      #text(font: fuente-sans, size: 8.5pt, weight: "bold", fill: white)[#titulo]
    ]
    #table(
      columns: (auto, auto, auto, 1fr),
      align: (left, left, center, left),
      table.header([Paso / Código], [Lugar (Place)], [Permisos], [Qué ocurre en el borrow checker]),
      ..filas.flatten(),
    )
  ]
  v(0.45em)
}

// ----------------------------------------------------------------------------
// Diagrama visual de Memoria: Stack y Heap (inspirado en Aquascope)
// ----------------------------------------------------------------------------
#let diagrama-memoria(titulo: "Estado de memoria: Stack y Heap", stack: (), heap: (), nota-pie: none) = {
  v(0.45em)
  block(
    width: 100%,
    fill: white,
    stroke: 0.7pt + color-borde,
    radius: 5pt,
    inset: 10pt,
    breakable: false,
  )[
    #text(font: fuente-sans, size: 9pt, weight: "bold", fill: color-rust)[#titulo]
    #v(0.5em)
    #grid(
      columns: (1fr, auto, 1fr),
      gutter: 10pt,
      align: (top, horizon, top),
      block(
        width: 100%,
        fill: color-azul-suave,
        stroke: 0.7pt + color-azul,
        radius: 4pt,
        inset: 8pt,
      )[
        #text(font: fuente-sans, size: 8.5pt, weight: "bold", fill: color-azul)[STACK (Pila)]
        #v(0.35em)
        #for item in stack {
          block(
            width: 100%,
            fill: white,
            stroke: 0.5pt + color-borde,
            radius: 3pt,
            inset: (x: 7pt, y: 4pt),
            below: 4pt,
          )[
            #grid(
              columns: (auto, 1fr),
              gutter: 6pt,
              text(font: fuente-mono, size: 8.2pt, weight: "bold", fill: color-tinta)[#item.at(0)],
              align(right, text(font: fuente-mono, size: 8.2pt, fill: color-gris)[#item.at(1)]),
            )
          ]
        }
      ],
      text(font: fuente-sans, size: 14pt, weight: "bold", fill: color-rust)[→],
      block(
        width: 100%,
        fill: color-ambar-suave,
        stroke: 0.7pt + color-ambar,
        radius: 4pt,
        inset: 8pt,
      )[
        #text(font: fuente-sans, size: 8.5pt, weight: "bold", fill: color-ambar)[HEAP (Montículo)]
        #v(0.35em)
        #if heap.len() == 0 {
          text(size: 8.5pt, style: "italic", fill: color-gris)[(sin asignaciones en el heap)]
        } else {
          for item in heap {
            block(
              width: 100%,
              fill: white,
              stroke: 0.5pt + color-borde,
              radius: 3pt,
              inset: (x: 7pt, y: 4pt),
              below: 4pt,
            )[
              #grid(
                columns: (auto, 1fr),
                gutter: 6pt,
                text(font: fuente-mono, size: 8pt, weight: "bold", fill: color-ambar)[#item.at(0)],
                align(right, text(font: fuente-mono, size: 8.2pt, fill: color-tinta)[#item.at(1)]),
              )
            ]
          }
        }
      ],
    )
    #if nota-pie != none {
      v(0.4em)
      text(size: 8.5pt, style: "italic", fill: color-gris)[#nota-pie]
    }
  ]
  v(0.45em)
}

// ----------------------------------------------------------------------------
// Autoevaluación (Quiz estilo Brown University)
// ----------------------------------------------------------------------------
#let quiz(titulo: "Autoevaluación del capítulo", ref-solucion: "Apéndice F", cuerpo) = {
  v(0.6em)
  block(
    width: 100%,
    fill: color-morado-suave,
    stroke: (left: 3.5pt + color-morado, rest: 0.5pt + color-borde),
    inset: (x: 12pt, y: 10pt),
    radius: (right: 4pt),
    breakable: true,
  )[
    #grid(
      columns: (1fr, auto),
      text(font: fuente-sans, size: 10pt, weight: "bold", fill: color-morado)[
        ? #h(0.3em) #titulo
      ],
      text(font: fuente-sans, size: 8pt, fill: color-gris)[
        Soluciones en #ref-solucion
      ],
    )
    #v(0.4em)
    #set text(size: 9.6pt)
    #cuerpo
  ]
  v(0.5em)
}

// ----------------------------------------------------------------------------
// Ejercicio práctico
// ----------------------------------------------------------------------------
#let ejercicio(titulo: "Ejercicios propuestos", cuerpo) = {
  _caja(titulo, "✎", color-verde, color-verde-suave, cuerpo)
}

// ----------------------------------------------------------------------------
// Inventario de Ownership (estilo Brown University)
// ----------------------------------------------------------------------------
#let inventario(numero, titulo, cuerpo) = {
  v(0.6em)
  block(
    width: 100%,
    fill: color-rust-suave,
    stroke: 1pt + color-rust,
    inset: 12pt,
    radius: 5pt,
    breakable: true,
  )[
    #text(font: fuente-sans, size: 8.5pt, weight: "bold", fill: color-rust, tracking: 0.08em)[
      INVENTARIO DE OWNERSHIP \##numero
    ]
    #v(0.15em)
    #text(font: fuente-sans, size: 11.5pt, weight: "bold", fill: color-tinta)[#titulo]
    #v(0.4em)
    #set text(size: 9.7pt)
    #cuerpo
  ]
  v(0.5em)
}
