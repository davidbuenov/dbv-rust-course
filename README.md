# Curso de Rust

**Español** · [English](./README.en.md)

> Curso interactivo de Rust en español, como aplicación de escritorio.

## Estado

En preparación. La aplicación ya muestra los capítulos que construye `npm run curso` (teoría en SVG con su texto alternativo, retos y ejercicios como tarjetas todavía sin interacción); el contenido real de la v1 se está escribiendo.

La idea es reunir en una app la teoría, diagramas de memoria paso a paso, cuestionarios y ejercicios que se compilan de verdad. El punto de partida está en [analisis.md](./analisis.md), que se escribió antes de decidir que fuera una app de escritorio.

## Requisitos

- [Rust](https://www.rust-lang.org/tools/install) estable y las [dependencias de Tauri v2](https://v2.tauri.app/start/prerequisites/) de tu sistema.
- Node.js 20 o posterior.
- Python 3.8 o posterior, para las comprobaciones previas a cada commit.
- [Typst](https://typst.app), solo para generar el PDF del prototipo.

## Desarrollo

```bash
npm install
git config core.hooksPath .githooks   # comprobaciones antes de cada commit
npm run tauri dev
```

| Comando | Qué hace |
| --- | --- |
| `npm run evals:tutor -- --proveedor ollama --modelo <modelo>` | Pasa las 10 evals del tutor (`evals/tutor/casos.json`) a un modelo real (`ollama` o `anthropic` con `ANTHROPIC_API_KEY`); no forma parte de CI porque necesita un modelo |
| `npm run verificar` | Comprueba con `rustc` los ejercicios y retos del curso ya construido (necesita `npm run curso` antes) |
| `npm run vendor:editor` | Regenera `src/vendor/editor.js` (el editor de código) tras cambiar `scripts/editor/` o las versiones de CodeMirror |
| `npm run curso` | Construye el contenido del curso (Typst → SVG) en `src/curso/`; hace falta [Typst](https://typst.app) 0.15 y hay que ejecutarlo antes de `npm run tauri dev` |
| `npm test` | Tests de Rust |
| `npm run test:ai` | Tests de la interfaz (Vitest) |
| `npm run test:e2e` | Recorrido de la interfaz en Edge o Chromium (necesita Typst 0.15 para construir el capítulo de prueba) |
| `npm run tauri build` | Genera los instaladores en `src-tauri/target/release/bundle/` |
| `typst compile curso_inicial/curso-rust.typ curso-rust.pdf` | Genera el PDF del prototipo |

## Estructura

| Ruta | Contenido |
| --- | --- |
| `src/` | Interfaz: HTML, CSS y JavaScript sin bundler |
| `src-tauri/` | Backend en Rust y configuración de Tauri v2 |
| `curso_inicial/` | Prototipo del curso en Typst |
| `docs/IA.md` | Cómo conectar una IA (opcional) |
| `docs/ACCESIBILIDAD.md` | Qué se ha comprobado de accesibilidad y qué no |
| `docs/PUBLICACION.md` | Lista de comprobación para publicar en GitHub y en la Microsoft Store |
| `dbv-specs-ops/` | Especificaciones, arquitectura, tareas y memoria del proyecto |

## Fuentes

El curso adapta y resume material de otros autores, que conserva su licencia:

| Fuente | Autoría | Licencia |
| --- | --- | --- |
| [The Rust Programming Language](https://doc.rust-lang.org/book/) | Steve Klabnik, Carol Nichols, Chris Krycho y la comunidad Rust | MIT / Apache-2.0 |
| [Edición experimental de Brown University](https://rust-book.cs.brown.edu/) | Cognitive Engineering Lab | MIT / Apache-2.0 |
| [Aquascope](https://github.com/cognitive-engineering-lab/aquascope) | Cognitive Engineering Lab | MIT |
| [Inter](https://rsms.me/inter/) (tipografía de los títulos de la teoría, en `curso/comun/fuentes/`) | Rasmus Andersson | SIL OFL 1.1 |
| [CodeMirror 6](https://codemirror.net/) y [Lezer](https://lezer.codemirror.net/) (editor de código, en `src/vendor/editor.js`) | Marijn Haverbeke y colaboradores | MIT |

El curso es una **adaptación libre**: contenido reescrito en español, con ejercicios propios y ejemplos propios o reescritos. El detalle de lo tomado de cada fuente está en `curso_inicial/capitulos/referencias.typ`, y los avisos de copyright y licencias que exigen esas fuentes, en [`THIRD-PARTY-NOTICES.md`](./THIRD-PARTY-NOTICES.md).

## Licencia

[MIT](./LICENSE) © 2026 David Bueno Vallejo. Cambios en [CHANGELOG.md](./CHANGELOG.md).

---

> 🛠️ Construido con [dbv-tauri-starter](https://github.com/davidbuenov/dbv-tauri-starter) y [dbv-specs-ops](https://github.com/davidbuenov/dbv-specs-ops), de [David Bueno Vallejo](https://github.com/davidbuenov).
