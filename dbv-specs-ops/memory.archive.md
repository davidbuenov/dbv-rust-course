---
name: memory-archive
description: ADRs antiguos de dbv-rust-course movidos desde memory.md
---

# Archivo de decisiones (ADR)

Texto completo de las decisiones de 2026-12-20 que en `memory.md` quedan resumidas en una línea.

- **2026-12-20 - Ejecutor local (T10):** `rustc` directo (sin `cargo`), con `env_clear`, stdin nulo, carpeta temporal por ejecución y límites de tiempo y salida; una ejecución a la vez. Límites conocidos: solo se mata el proceso, no su árbol, y no hay aislamiento del sistema de ficheros; es código que el alumno escribe y pulsa ejecutar en su propio equipo. Pendiente de comprobar en MSIX (la carpeta temporal puede estar virtualizada).
- **2026-12-20 - Retos y ejercicios (T12 a T15):** los ficheros `.rs` de ejercicios y de retos «arreglar» viven en `ejercicios/<id>/` junto al capítulo (el constructor los mete en el manifiesto); los fragmentos cortos de predecir y señalar van en el propio `.typ`. Las respuestas están en el manifiesto, en local: no se pretende evitar trampas, y `verificar.mjs` las contrasta con `rustc` en CI. Los bloques de código de la teoría no se verifican (pueden mostrar errores a propósito); los retos de predecir cubren ese caso.
- **2026-12-20 - Diagramas de memoria (T17):** cada paso es una página de Typst con el dibujo y su `metadata` en la misma página; `ensamblar` ya no empareja widgets y páginas por posición sino por la página real del `metadata` (con `_ancla`, un bloque de 0,1 pt, para que un reto último del capítulo tenga página propia). La leyenda es el texto accesible; el dibujo va oculto a los lectores. Las flechas pila→montón no se dibujan: se indica el puntero con su valor (`ptr`) y la marca textual «nuevo»/«movido».
- **2026-12-20 - Tutor sin tocar `src/ai/` (T20):** se usan los ganchos del host `promptDomain` y `contextNotes` (ver `docs/IA.md`, punto 11). Los niveles viven en las instrucciones del sistema y el modelo los sigue mirando la conversación; no hay una máquina de estados en la app. El tutor no recibe la solución de los ejercicios (el editor solo conoce el código inicial y los tests) para que no pueda soltarla.
- **2026-12-20 - CSP y release (T26):** la CSP deja `style-src 'unsafe-inline'` porque CodeMirror inyecta hojas de estilo y los SVG de Typst llevan atributos `style`; scripts solo `'self'`. `connect-src` incluye `play.rust-lang.org` (el Playground) y el IPC de Tauri; la IA habla con los modelos desde Rust, no desde la ventana. El banco e2e sirve `src/` con la misma CSP que `tauri.conf.json` para que una violación sea un fallo. En CI el curso se construye y verifica antes de `tauri build` (`src/curso/` no se versiona).
