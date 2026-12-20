# 🧠 Memory & Context

> **Frontera de uso (Memory vs. Tasks):**
> - `task.md` → progreso **operativo**: checklist de tareas, Snapshot de Contexto (el paso exacto siguiente), y estado de la sesión.
> - `memory.md` → contexto **cualitativo y temático**: conocimiento persistente, decisiones técnicas profundas, lecciones, y el área del producto en foco (no el paso específico).
> Si hay info que sirva para los dos, prioriza: datos con fecha/paso exacto → `task.md`; razonamiento/por-qué/lecciones → `memory.md`.
>
> *Instrucción para la IA: Consulta este archivo al inicio de cada sesión para recuperar el hilo técnico. Actualiza las secciones correspondientes cuando el workflow lo indique (triggers en `/plan`, `/build`, `/test` y gate en `/ship`).*

## 🎯 Contexto Activo
- **Estado actual del desarrollo:** plantilla `dbv-tauri-starter` con la identidad del curso; sin funcionalidad propia
- **Foco inmediato:** especificación (`/spec`)

## 🏗️ Log de Decisiones Técnicas (ADR Ligero)
*Registro de por qué se tomaron ciertas rutas (ej. cambios en librerías, arquitectura o patrones). Formato: `- **AAAA-MM-DD - Título:** decisión y motivo.`*

- **2026-12-20 - App de escritorio, no web:** el curso se hace con Tauri v2 a partir de `dbv-tauri-starter`. `analisis.md` comparaba opciones web (mdBook, app web, Typst) y es anterior a esta decisión: sirve como análisis de partida, no como plan.
- **2026-12-20 - Licencia MIT con atribución:** los dos libros de referencia son MIT/Apache-2.0 y Aquascope es MIT. Lo que se adapte de ellos conserva su atribución (README, «Fuentes»).
- **2026-12-20 - Asistente de IA: sí, opcional:** se mantiene el de la plantilla, pensado como tutor del alumno.
- **2026-12-20 - IDs de requisitos:** los requisitos propios usan `REQ-NN`. Las etiquetas `@spec RF-NN` del código heredado son del starter y no están en `SPECIFICATIONS.md`.

## ⚠️ Lecciones Aprendidas / Errores Evitados
*Notas sobre bugs específicos, configuraciones que fallaron o refactors intentados para no repetirlos.*

- **[2026-12-20] Las lecciones de Tauri del starter no se han copiado aquí:** están en su [memory.md](https://github.com/davidbuenov/dbv-tauri-starter/blob/master/dbv-specs-ops/memory.md) (scripts clásicos sin IIFE, BOM en `index.html`, MSIX y subprocesos, AppImage). Consultarlo ante un fallo de empaquetado o de arranque.
- **[2026-12-20] Aquascope fija su toolchain:** su `rust-toolchain.toml` pide `nightly-2026-05-01` con `rust-src`, `rustc-dev`, `llvm-tools-preview` y `miri`; `analisis.md` cita una de 2024. Necesita `rustup`; con solo el Rust de Homebrew no se puede instalar.

## 🚫 Rejection Memory (Caminos Descartados)
*Enfoques probados o evaluados y descartados (una arquitectura que no superó el Architect Review, un arreglo o un refactor que hubo que revertir). La IA la lee antes de proponer un enfoque en `/plan`, `/test`, `/code-simplify` y `/maintain` para no repetirlos. Es evidencia, no una orden: si el contexto cambia, se reabre explicándolo. El número es el máximo + 1 y nunca se reutiliza; una entrada que deja de aplicar se tacha y se anota por qué. Formato: `- **REJECTED-NN** (AAAA-MM-DD) · Ámbito: <dónde aplica> — Intento: <qué se probó> → Motivo: <evidencia del fallo> → En su lugar: <alternativa>`.*

- [Aún no hay enfoques descartados]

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
