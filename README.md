# DBV Rust desde Cero

**Español** · [English](./README.en.md)

> Curso interactivo de Rust en español e inglés, como aplicación de escritorio. Dentro de la app se llama «Rust desde Cero».

**Web del proyecto:** [davidbuenov.github.io/dbv-rust-course](https://davidbuenov.github.io/dbv-rust-course/), con capturas de todo lo que hace el tutor.

## Estado

**Versión 0.1.2:** en macOS, los menús «Herramientas» y «Preferencias» van en la barra del sistema. **Versión 0.1.1:** nombre nuevo, «DBV Rust desde Cero», y corregida la letra gigante al abrir la IA o reducir el zoom.

**Versión 0.1.0: el curso con tutor.** Añade el Profesor Rust y Baby Rust, «Vengo de…» (Python, JavaScript/TypeScript, C#, Java y C++), errores del compilador que se pulsan, clippy y comparar con la solución, repaso espaciado y ejercicios extra de la IA comprobados con `rustc`. Es la primera versión preparada para la Microsoft Store; el detalle está en el [CHANGELOG](./CHANGELOG.md).

El curso tiene 28 capítulos (del 0 al 27), en español y en inglés (la traducción al inglés está hecha con IA y se marca como tal), con 199 retos y ejercicios que se comprueban con `rustc`. La aplicación incluye:

- **Teoría visual** en SVG (variantes clara y oscura, con alternativa textual), diagramas de memoria paso a paso y glosario buscable.
- **Retos** de cuatro tipos (predecir, señalar, arreglar y explicar) y **ejercicios con tests** en un editor con la salida real del compilador; se ejecutan con tu Rust local o, si no lo tienes, en el Playground oficial.
- **Progreso local** (sin cuentas ni servidor), con barras de temas vistos y desafíos resueltos en la portada.
- **Profesor Rust y Baby Rust**, dos personajes en 3D que reaccionan a lo que haces y charlan en cada tema; **«Vengo de…»**, tu lenguaje al lado de Rust con la salida real; **repaso espaciado** de los retos fallados; errores del compilador que se pulsan y **clippy** al resolver un ejercicio.
- **Tutor de IA opcional** que da pistas sin regalar la solución (y te explica el código cuando ya funciona), y un **servidor MCP** propio con el que un agente de IA (Claude Code, Gemini…) puede abrir capítulos, mostrar un programa en el editor o comprobarlo con `rustc` y `clippy`, **sin ejecutar nada**: solo el alumno pulsa «Ejecutar». Ver [docs/IA.md](./docs/IA.md).

**Comprobado en macOS:** la 0.1.0, instalada con Homebrew y probada por el autor.

**Comprobado en Windows 11:** la app registrada como paquete MSIX, con Rust instalado: compila, ejecuta y detiene programas, pasa los tests, conserva el progreso y habla con un agente de IA real (Antigravity) por MCP.

**Lo que aún no está comprobado:** la instalación desde la Microsoft Store, el paquete en un equipo sin Rust, el uso con lector de pantalla y el motor de ventana de Linux (WebKitGTK). La accesibilidad solo se ha medido con axe (WCAG 2.2 AA); ver [docs/ACCESIBILIDAD.md](./docs/ACCESIBILIDAD.md).

El curso es una **adaptación libre**: contenido reescrito en español, con ejercicios propios y ejemplos propios o reescritos (ver «Fuentes» más abajo). El punto de partida está en [analisis.md](./analisis.md).

## Instalar

- **Windows:** solo desde la Microsoft Store, como «DBV Rust desde Cero» (en preparación).
- **macOS y Linux:** descarga el instalador de la [última versión](https://github.com/davidbuenov/dbv-rust-course/releases/latest).
- **macOS con Homebrew:**

  ```bash
  brew install --cask davidbuenov/dbv-rust-course/dbv-rust-course
  ```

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
| `npm run evals:tutor -- --proveedor ollama --modelo <modelo>` | Pasa las 10 evals del tutor (`evals/tutor/casos.json`) a un modelo real (`ollama`, `anthropic` con `ANTHROPIC_API_KEY`, o `claude-cli` con el CLI de Claude ya autenticado); no forma parte de CI porque necesita un modelo |
| `npm run verificar` | Comprueba con `rustc` los ejercicios y retos del curso ya construido (necesita `npm run curso` antes) |
| `npm run vendor:editor` | Regenera `src/vendor/editor.js` (el editor de código) tras cambiar `scripts/editor/` o las versiones de CodeMirror |
| `npm run curso` | Construye el contenido del curso (Typst → SVG) en `src/curso/`; hace falta [Typst](https://typst.app) 0.15 y hay que ejecutarlo antes de `npm run tauri dev` |
| `npm test` | Tests de Rust |
| `npm run test:ai` | Tests de la interfaz (Vitest) |
| `npm run test:e2e` | Recorrido de la interfaz en Edge o Chromium (necesita Typst 0.15 para construir el capítulo de prueba) |
| `npm run capturas` | Regenera las capturas de la web y de la Microsoft Store en `docs/screenshots/` (1920×1080, español e inglés; `-- --solo 05` para una, `-- --idioma en` para un idioma). Necesita `npm run curso` antes, Edge o Chromium y Rust con clippy |
| `npm run tauri build` | Genera los instaladores en `src-tauri/target/release/bundle/` |
| `npm run tauri:windows:build` | Genera el paquete de la Microsoft Store (`.msixbundle`) en `src-tauri/target/msix/`, con la versión en el nombre. Necesita Windows con su SDK; ver [docs/PUBLICACION.md](./docs/PUBLICACION.md) |
| `typst compile curso_inicial/curso-rust.typ curso-rust.pdf` | Genera el PDF del prototipo |

## Estructura

| Ruta | Contenido |
| --- | --- |
| `src/` | Interfaz: HTML, CSS y JavaScript sin bundler |
| `src-tauri/` | Backend en Rust y configuración de Tauri v2 |
| `curso_inicial/` | Prototipo del curso en Typst |
| `docs/IA.md` | Cómo conectar una IA (opcional) |
| `docs/index.html` | Web del proyecto (GitHub Pages), en español; `docs/en/` en inglés, con su política de privacidad y las capturas |
| `docs/ACCESIBILIDAD.md` | Qué se ha comprobado de accesibilidad y qué no |
| `docs/PUBLICACION.md` | Lista de comprobación para publicar en GitHub y en la Microsoft Store |
| `store/` | Ficha de la Microsoft Store y notas para la certificación, en español e inglés |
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
| [three.js](https://threejs.org/) (motor 3D de los personajes, en `src/vendor/personajes.js`) | three.js authors | MIT |
| Profesor Rust y Baby Rust (modelos y animaciones en `src/personajes/`, generados con [Tripo AI](https://www.tripo3d.ai/) con licencia Pro; ver [docs/PERSONAJES.md](./docs/PERSONAJES.md)) | David Bueno Vallejo | MIT |

El curso es una **adaptación libre**: contenido reescrito en español, con ejercicios propios y ejemplos propios o reescritos. El detalle de lo tomado de cada fuente está en `curso_inicial/capitulos/referencias.typ`, y los avisos de copyright y licencias que exigen esas fuentes, en [`THIRD-PARTY-NOTICES.md`](./THIRD-PARTY-NOTICES.md).

## Licencia

[MIT](./LICENSE) © 2026 David Bueno Vallejo. Cambios en [CHANGELOG.md](./CHANGELOG.md).

---

> 🛠️ Construido con [dbv-tauri-starter](https://github.com/davidbuenov/dbv-tauri-starter) y [dbv-specs-ops](https://github.com/davidbuenov/dbv-specs-ops), de [David Bueno Vallejo](https://github.com/davidbuenov).
