# Backlog - Curso de Rust

## Contexto del Proyecto (Context Snapshot)
* **Objetivo**: app de escritorio (Tauri v2) para aprender Rust en español, para quien ya programa; v1 con los capítulos 1 a 4
* **Estado actual**: arranque terminado; la app todavía es la demo de la plantilla
* **Última decisión técnica**: ver `memory.md`
* **Próximo paso**: aprobar `implementation_plan.md` y empezar la Fase 0 (T01)

## Checklist de Tareas

- [x] **`/spec`** — validada.
- [ ] **Pruebas previas** (ver `SPECIFICATIONS.md` §4): Fase 0 hecha (T01 a T04); falta solo probar `rustc` dentro de un MSIX en Windows.
- [ ] **`/plan`** de la v1: en `implementation_plan.md` (T01 a T28), pendiente de aprobación.
- [ ] **Sustituir la demo de la plantilla** por la app real (`src/index.html`, `src/main.js`, `src-tauri/src/lib.rs`).

## 📚 Ciclos cerrados
*Índice: una línea por ciclo entregado. El detalle (tareas hechas, notas) vive en `dbv-specs-ops/tasks/` y solo se abre si el tema coincide con la petición. Lo archiva `/ship`.*

- [Aún no hay ciclos cerrados]
- *Formato: `- (AAAA-MM-DD) <título>: <resultado en una línea> → tasks/AAAA-MM-DD-<tema>.md`. Borra esta línea al crear la primera entrada real.*

## Deuda Técnica
*Mejoras detectadas fuera del foco de la tarea actual, para abordarlas después.*

- `setDirty` y el aviso «¿Cerrar sin guardar?» de `src/main.js` quedan sin uso hasta que haya editor (T09).
- El visor no se ha probado dentro de la ventana real de Tauri (`npm run tauri dev`), solo en Chromium con Tauri simulado.
- `fetch()` del contenido y el CSP (`"csp": null` en `tauri.conf.json`): definirlo en `/plan` de seguridad (T26).

- `TAURI_TUTORIAL.md`, las imágenes de `docs/assets/` y la sección propia de `docs/IA.md` e `IA.en.md` describen la plantilla: revisarlos al quitar la demo.
- `sync-dbv-specs-ops.yml` está sin programar: usa `git subtree` y este repositorio no tiene ese historial. Decidir si se elimina.

---

## 🔄 Context Snapshot / Snapshot de Contexto

> **Last update / Última actualización:** 2026-12-20
> **Exact point / Punto exacto:** plan redactado
> **Pending / Pendiente:** aprobación del autor
> **Next step / Próximo paso:** `/build` de T01
