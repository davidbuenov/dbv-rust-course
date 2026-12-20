# Backlog - Curso de Rust

## Contexto del Proyecto (Context Snapshot)
* **Objetivo**: App de escritorio (Tauri v2) para aprender Rust en español, con teoría, diagramas de memoria, cuestionarios y ejercicios que se compilan de verdad. Público y alcance, por concretar en `/spec`
* **Estado actual**: arranque terminado; la app todavía es la demo de la plantilla
* **Última decisión técnica**: ver `memory.md`
* **Próximo paso**: ejecutar `/spec`, partiendo de `analisis.md` y `curso_inicial/`

## Checklist de Tareas

- [ ] **`/spec`** — rellenar `docs/SPECIFICATIONS.md`, `docs/ARCHITECTURE.md` y `docs/DESIGN.md`. Decisiones abiertas:
  - Cómo se ejecutan los ejercicios: `rustc` local, Rust Playground o ambos, y con qué aislamiento.
  - Cómo se generan los diagramas de Aquascope y en qué máquina o CI.
  - Formato de los capítulos (Typst, Markdown/mdBook u otro) y qué se conserva de `curso_inicial/`.
  - Identificadores del código de los ejemplos: en inglés o en español.
  - Para quién es el curso y dónde se publica.
- [ ] **Sustituir la demo de la plantilla** por la app real (`src/index.html`, `src/main.js`, `src-tauri/src/lib.rs`).

## 📚 Ciclos cerrados
*Índice: una línea por ciclo entregado. El detalle (tareas hechas, notas) vive en `dbv-specs-ops/tasks/` y solo se abre si el tema coincide con la petición. Lo archiva `/ship`.*

- [Aún no hay ciclos cerrados]
- *Formato: `- (AAAA-MM-DD) <título>: <resultado en una línea> → tasks/AAAA-MM-DD-<tema>.md`. Borra esta línea al crear la primera entrada real.*

## Deuda Técnica
*Mejoras detectadas fuera del foco de la tarea actual, para abordarlas después.*

- `TAURI_TUTORIAL.md`, las imágenes de `docs/assets/` y la sección propia de `docs/IA.md` e `IA.en.md` describen la plantilla: revisarlos al quitar la demo.
- `sync-dbv-specs-ops.yml` está sin programar: usa `git subtree` y este repositorio no tiene ese historial. Decidir si se elimina.

---

## 🔄 Context Snapshot / Snapshot de Contexto

> **Last update / Última actualización:** 2026-12-20
> **Exact point / Punto exacto:** identidad, documentación y repositorio git preparados
> **Pending / Pendiente:** especificación de la app
> **Next step / Próximo paso:** `/spec`
