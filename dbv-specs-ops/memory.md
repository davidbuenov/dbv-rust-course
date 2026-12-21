# 🧠 Memory & Context

> **Frontera de uso (Memory vs. Tasks):**
> - `task.md` → progreso **operativo**: checklist de tareas, Snapshot de Contexto (el paso exacto siguiente), y estado de la sesión.
> - `memory.md` → contexto **cualitativo y temático**: conocimiento persistente, decisiones técnicas profundas, lecciones, y el área del producto en foco (no el paso específico).
> Si hay info que sirva para los dos, prioriza: datos con fecha/paso exacto → `task.md`; razonamiento/por-qué/lecciones → `memory.md`.
>
> *Instrucción para la IA: Consulta este archivo al inicio de cada sesión para recuperar el hilo técnico. Actualiza las secciones correspondientes cuando el workflow lo indique (triggers en `/plan`, `/build`, `/test` y gate en `/ship`).*

## 🎯 Contexto Activo
- **Estado actual del desarrollo:** plantilla `dbv-tauri-starter` con la identidad del curso; sin funcionalidad propia
- **Foco inmediato:** validar la especificación y hacer las pruebas previas

## 🏗️ Log de Decisiones Técnicas (ADR Ligero)
*Registro de por qué se tomaron ciertas rutas (ej. cambios en librerías, arquitectura o patrones). Formato: `- **AAAA-MM-DD - Título:** decisión y motivo.`*

- **2026-12-20 - App de escritorio, no web:** el curso se hace con Tauri v2 a partir de `dbv-tauri-starter`. `analisis.md` comparaba opciones web (mdBook, app web, Typst) y es anterior a esta decisión: sirve como análisis de partida, no como plan.
- **2026-12-20 - Licencia MIT con atribución:** los dos libros de referencia son MIT/Apache-2.0 y Aquascope es MIT. Lo que se adapte de ellos conserva su atribución (README, «Fuentes»).
- **2026-12-20 - Asistente de IA: sí, opcional:** se mantiene el de la plantilla, pensado como tutor del alumno.
- **2026-12-20 - IDs de requisitos:** los requisitos propios usan `REQ-NN`. Las etiquetas `@spec RF-NN` del código heredado son del starter y no están en `SPECIFICATIONS.md`.
- **2026-12-20 - Alcance de la v1:** capítulos 1 a 4, para quien ya programa en otro lenguaje.
- **2026-12-20 - Contenido en Typst a SVG por bloques:** se descarta exportar a HTML por experimental; RNF-03 (accesibilidad) puede reabrirlo tras la prueba P3.
- **2026-12-20 - Ejecución:** `rustc` local y Rust Playground en la v1.
- **2026-12-20 - Retos, no test:** predecir, señalar, arreglar y explicar; no se usa `mdbook-quiz`.
- **2026-12-20 - Riesgo aceptado, Playground:** su API no está documentada para terceros; se usa solo al pulsar Ejecutar y la ejecución local no depende de él.
- **2026-12-20 - Ejercicios solo con `std`:** así el ejecutor local es `rustc --test`, sin `cargo` ni red.
- **2026-12-20 - Ejecutor local (T10):** `rustc` directo (sin `cargo`), con `env_clear`, stdin nulo, carpeta temporal por ejecución y límites de tiempo y salida; una ejecución a la vez. Límites conocidos: solo se mata el proceso, no su árbol, y no hay aislamiento del sistema de ficheros; es código que el alumno escribe y pulsa ejecutar en su propio equipo. Pendiente de comprobar en MSIX (la carpeta temporal puede estar virtualizada).
- **2026-12-20 - Retos y ejercicios (T12 a T15):** los ficheros `.rs` de ejercicios y de retos «arreglar» viven en `ejercicios/<id>/` junto al capítulo (el constructor los mete en el manifiesto); los fragmentos cortos de predecir y señalar van en el propio `.typ`. Las respuestas están en el manifiesto, en local: no se pretende evitar trampas, y `verificar.mjs` las contrasta con `rustc` en CI. Los bloques de código de la teoría no se verifican (pueden mostrar errores a propósito); los retos de predecir cubren ese caso.
- **2026-12-20 - Progreso en `localStorage` (T16):** basta para REQ-14 (sobrevive a cerrar y actualizar) y evita comandos de Rust y permisos; si la Store virtualiza la carpeta de datos de la ventana (MSIX) se comprobará en T27. Los ids de capítulos y retos son iguales en todos los idiomas, así que el progreso se comparte. `guardarCodigo` no avisa al visor a cada tecla.
- **2026-12-20 - Diagramas de memoria (T17):** cada paso es una página de Typst con el dibujo y su `metadata` en la misma página; `ensamblar` ya no empareja widgets y páginas por posición sino por la página real del `metadata` (con `_ancla`, un bloque de 0,1 pt, para que un reto último del capítulo tenga página propia). La leyenda es el texto accesible; el dibujo va oculto a los lectores. Las flechas pila→montón no se dibujan: se indica el puntero con su valor (`ptr`) y la marca textual «nuevo»/«movido».
- **2026-12-20 - Tutor sin tocar `src/ai/` (T20):** se usan los ganchos del host `promptDomain` y `contextNotes` (ver `docs/IA.md`, punto 11). Los niveles viven en las instrucciones del sistema y el modelo los sigue mirando la conversación; no hay una máquina de estados en la app. El tutor no recibe la solución de los ejercicios (el editor solo conoce el código inicial y los tests) para que no pueda soltarla.
- **2026-12-20 - CSP y release (T26):** la CSP deja `style-src 'unsafe-inline'` porque CodeMirror inyecta hojas de estilo y los SVG de Typst llevan atributos `style`; scripts solo `'self'`. `connect-src` incluye `play.rust-lang.org` (el Playground) y el IPC de Tauri; la IA habla con los modelos desde Rust, no desde la ventana. El banco e2e sirve `src/` con la misma CSP que `tauri.conf.json` para que una violación sea un fallo. En CI el curso se construye y verifica antes de `tauri build` (`src/curso/` no se versiona).

## ⚠️ Lecciones Aprendidas / Errores Evitados
*Notas sobre bugs específicos, configuraciones que fallaron o refactors intentados para no repetirlos.*

- **[2026-12-20] Las lecciones de Tauri del starter no se han copiado aquí:** están en su [memory.md](https://github.com/davidbuenov/dbv-tauri-starter/blob/master/dbv-specs-ops/memory.md) (scripts clásicos sin IIFE, BOM en `index.html`, MSIX y subprocesos, AppImage). Consultarlo ante un fallo de empaquetado o de arranque.
- **[2026-12-20] Aquascope fija su toolchain:** su `rust-toolchain.toml` pide `nightly-2026-05-01` con `rust-src`, `rustc-dev`, `llvm-tools-preview` y `miri`; `analisis.md` cita una de 2024. Necesita `rustup`; con solo el Rust de Homebrew no se puede instalar.
- **[2026-12-20] T01, teoría en SVG: sirve, con condiciones.** Cada widget (`#reto`, `#ejercicio`) corta la página y deja un `metadata`; con página de altura automática salen N+1 SVG para N widgets (el widget k queda entre el SVG k y el k+1). Tema y tamaño de texto se pasan con `--input`: claro y oscuro, y variantes de 11 pt y 16 pt (esta última a 80 mm de ancho reflowa bien; el código no se parte, como permite WCAG 1.4.10). **El SVG no contiene texto, solo trazados**: un lector de pantalla no lee nada. El texto alternativo sale de exportar la misma fuente a HTML con `--features html` y una marca `<hr data-bloque="id">` por widget para trocearlo por bloques (la exportación es experimental: fijar Typst 0.15.1). **Pesa:** 190 KB en bruto para tres bloques cortos (38 KB comprimidos), el 70 % son definiciones de glifos repetidas por página; los identificadores de glifo son hashes y coinciden entre páginas, así que en `construir.mjs` se compartirán en un solo bloque. **Sin comprobar:** lectura con VoiceOver o NVDA, contraste automatizado y la inserción real en la app. `typst query` está obsoleto: usar `typst eval 'query(<etiqueta>)...'`.
- **[2026-12-20] T02, Playground:** `POST /execute` con `channel`, `mode`, `edition: "2024"`, `crateType: "bin"`, `tests` y `code` responde en 1 a 2 s con `success`, `exitDetail`, `stdout` y `stderr`. Un error de compilación y un test fallido dan los dos `success: false` y estado 101: se distinguen por el texto (`could not compile` frente a `test ... FAILED`). La entrada por teclado llega vacía (lee 0 bytes, no se cuelga). Un bucle infinito tarda 10 s y devuelve HTTP 500 con `{"error":"The operation timed out..."}` y sin los campos habituales. El crate `rand` parece disponible (el fallo de mi prueba fue de nombre, no de crate). Sigue sin haber condiciones de uso publicadas para terceros.
- **[2026-12-20] T03, `rustc` en Mac:** una app lanzada desde Finder tiene `PATH=/usr/bin:/bin:/usr/sbin:/sbin` y **no encuentra `rustc`**; por ruta absoluta (`/opt/homebrew/bin`, `~/.cargo/bin`, `/usr/local/bin`) compila y ejecuta con entorno mínimo, también con `--test`, y el enlazador `cc` está en `/usr/bin`. Solo he simulado el entorno, no probado dentro de un `.app`. **Sin comprobar:** MSIX en Windows (necesita un Windows).
- **[2026-12-20] T04, Aquascope:** el visor es una app React con CodeMirror dentro de un monorepo pnpm; el paquete `aquascope-embed` se compila a IIFE y lee `<div class="aquascope-embed">` con datos en atributos, que genera `mdbook-aquascope` (hace falta `mdbook` y el nightly 2026-05-01 en CI). Sin su botón de permisos (que llama a un servidor) los diagramas son de solo lectura. Es viable pero añade una segunda cadena de construcción, sin texto alternativo comprobado ni tema propio. No se ha instalado `rustup` en el equipo.
- **[2026-12-20] Editor:** CodeMirror 6 (6.0.2) con `lang-rust`, empaquetado con esbuild a un script clásico en `src/vendor/editor.js` (493 KB, se carga al abrir el primer código). Sin `indentWithTab` para que Tab no sea una trampa de teclado. Las dependencias se instalaron con `--ignore-scripts`. El código de la teoría no está en los SVG (solo trazados), por eso `#codigo` lo deja como `metadata`.
- **[2026-12-21] Resto del temario como borradores (REQ-18):** por petición del autor se redactan los capítulos 6 a 22 del prototipo, desplazados una posición por el nuevo capítulo 5. No amplían la v1: son borradores sin revisar. Los ejercicios que necesitan `cargo`, red, hilos de larga duración o `async` (que exige un ejecutor externo) se plantean con `std` o como lectura, y lo que no se pueda ejecutar en la app se marca como no ejecutable.
- **[2026-12-21] Capítulo 5 «Revisar código escrito por una IA» entra en la v1 (REQ-17):** el autor lo decide tras una reflexión (`reflexiones.md`): el curso solo sirve a su propósito si forma a quien revisa código de Rust que genera una IA, y los capítulos 1 a 4 no cubren dónde más falla (`unwrap`, `unsafe`, `clone`, `Rc<RefCell>`, desbordamientos). Los lints citados (`unwrap_used`, `expect_used`, `undocumented_unsafe_blocks`, `indexing_slicing`) se comprobaron con clippy; no se nombra `redundant_clone` (está en `nursery`).
- **[2026-12-21] Interfaz por paneles:** cada panel es `.panel[data-panel]` con barra (título y zoom), separador propio y un `.panel-cuerpo`; quien lo abre o cierra solo añade `hidden` al cuerpo y el CSS (`.panel:has(> .panel-cuerpo.hidden)`) oculta el panel entero al instante (con un `MutationObserver` el foco llegaba antes de que el panel fuese visible). El asistente de IA se reubica en un panel con `position: static` sobre las reglas de `ai.css`, sin tocar los ficheros canónicos. Las zonas son `<aside aria-label>` y `<main>` para que axe no vea contenido fuera de landmarks; no se anidan landmarks (`main` dentro de `region` falla `landmark-main-is-top-level`). `body` usa `overflow: clip` porque `hidden` no impide que `scrollIntoView` mueva la ventana entera.
- **[2026-12-21] Zoom por panel:** contenido = ancho de la página (`calc(min(100%, 820px) * --z)`) y `zoom` CSS en las tarjetas; índice y editor = `font-size: calc(13px * --z)` (CodeMirror con `zoom` falla al mapear el ratón); IA = `zoom`. El botón ↔ restablece; Ctrl + rueda amplía solo el panel bajo el puntero.
- **[2026-12-21] Tipografía de la teoría:** Typst se compila con `--ignore-system-fonts --font-path curso/comun/fuentes` (Inter Bold y SemiBold, OFL) más las fuentes que lleva Typst (Libertinus Serif, DejaVu Sans Mono): resultado idéntico en cualquier equipo. La alternativa textual se saca con `--input salida=html` y sin el estilo visual (solo estructura).
- **[2026-12-21] Los ejemplos de entrada y de `rand` no se pueden ejecutar en la app:** el ejecutor cierra la entrada estándar y solo usa `std`. El capítulo 2 simula las jugadas con una lista fija en los ejemplos ejecutables, y el programa con `stdin` y `rand = "0.10"` (`rand::random_range`, comprobado con cargo) es para `cargo` en el equipo.

## 🚫 Rejection Memory (Caminos Descartados)
*Enfoques probados o evaluados y descartados (una arquitectura que no superó el Architect Review, un arreglo o un refactor que hubo que revertir). La IA la lee antes de proponer un enfoque en `/plan`, `/test`, `/code-simplify` y `/maintain` para no repetirlos. Es evidencia, no una orden: si el contexto cambia, se reabre explicándolo. El número es el máximo + 1 y nunca se reutiliza; una entrada que deja de aplicar se tacha y se anota por qué. Formato: `- **REJECTED-NN** (AAAA-MM-DD) · Ámbito: <dónde aplica> — Intento: <qué se probó> → Motivo: <evidencia del fallo> → En su lugar: <alternativa>`.*

- **REJECTED-01** (2026-12-20) · Ámbito: diagramas de memoria de la v1 (REQ-08) — Intento: integrar Aquascope (`aquascope-embed` + `mdbook-aquascope`) → Motivo: segunda cadena de construcción (mdbook, nightly fijo, monorepo React), sin accesibilidad ni tema comprobados (ver T04) → En su lugar: diagramas propios en Typst, un SVG por paso. Se puede reabrir para una versión posterior.

## 🗺️ Mapa de Relaciones
*Breve descripción de cómo interactúan los módulos actuales para ayudar a la IA a navegar el código.*

- **`src/main.js`:** interfaz (IIFE, sin bundler); `buildAiHost` es el puente con la IA.
- **`src-tauri/src/lib.rs`:** comandos de Tauri. `src-tauri/src/ai/` y `src/ai/`: IA opcional, con ficheros canónicos comunes a las apps DBV.
- **`src/theme/`, `src/a11y/`:** comunes a las apps DBV; lo propio va en `themeConfig.js`.
- **`curso_inicial/`:** prototipo del curso en Typst (21 capítulos, apéndices y referencias).

---

## 🧹 Política de Mantenimiento

*Aplicar en cada `/ship` de tipo Major, o cuando este fichero supere las 200 líneas activas **o ~16 KB** (Hot/Warm/Cold, ver `<context_management>` de `MASTER_PROMPT.md`):*

- **Consolida** decisiones relacionadas en una sola entrada.
- **Archiva** los ADRs antiguos y las lecciones ya internalizadas en el código: muévelos a `memory.archive.md` (créalo si no existe) y deja en este fichero una línea por ADR: `- (AAAA-MM-DD) <título>: decisión → motivo clave (detalle en memory.archive.md)`.
- **Elimina** entradas que describan decisiones revertidas o ya obsoletas.
- **Objetivo:** mantener `memory.md` por debajo de ~200 líneas y ~16 KB activos para que la IA pueda leerlo íntegramente en cada sesión sin pérdida de atención.
