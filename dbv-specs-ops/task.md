# Backlog - Curso de Rust

## Contexto del Proyecto (Context Snapshot)
* **Objetivo**: app de escritorio (Tauri v2) para aprender Rust en español, para quien ya programa; v1 con los capítulos 1 a 4
* **Estado actual**: arranque terminado; la app todavía es la demo de la plantilla
* **Última decisión técnica**: ver `memory.md`
* **v2**: `/spec` validado el 2026-12-21 (SPECIFICATIONS §9; REQ-25 y REQ-26 descartados, REQ-27 en pausa). Ola A hecha (commit 0c080cf). Ola B hecha (commit 608781f). Ola C (inglés, REQ-21) hecha, pendiente de commit. Ola D (REQ-27) en pausa. Sin push.
* **Próximo paso**: el autor revisa y completa los borradores de los capítulos 0 a 4 (T22 a T25, con su `#nota-profe`); después, pruebas con Tauri real, MSIX y release con tag de prueba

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

- `npm audit` marca una vulnerabilidad crítica en `vite` (dependencia indirecta de `vitest`, solo de desarrollo, y no se usa su servidor): revisar con `npm audit fix` cuando convenga.
- Los colores del código (`.tok-*` en `src/styles.css`) salen de las variables del tema para heredar su contraste (axe pasa en los 11 temas); si se quiere un resaltado más rico habrá que definir paletas propias por tema.
- `setDirty` y el aviso «¿Cerrar sin guardar?» de `src/main.js` siguen sin uso hasta que haya progreso o ejercicios guardados (T16).
- No se ha generado ningún MSIX (el empaquetado de Tauri no lo produce y hace falta Windows): ver `docs/PUBLICACION.md` §2.
- El ejecutor local no mata el árbol de procesos del programa del alumno ni aísla el sistema de ficheros (ver ADR de T10); no probado con MSIX en Windows.
- Las evals del tutor (`npm run evals:tutor`) no se han pasado todavía a ningún modelo real (no hay uno disponible en esta máquina): ejecutarlas con el modelo local y el de nube que se vayan a recomendar y anotar el resultado en `memory.md`.
- El visor no se ha probado dentro de la ventana real de Tauri (`npm run tauri dev`), solo en Chromium con Tauri simulado.
- Los workflows de release (Typst, `npm run curso`, `npm run verificar`) no se han ejecutado en GitHub Actions: comprobarlos con un tag de prueba antes de publicar. La CSP está probada en Chromium, no en WebView2/WKWebView/WebKitGTK (en la app real Tauri puede añadir sus propios nonces).

- Interfaz probada en Chromium con Tauri simulado: los paneles usan `:has()` y `overflow: clip` (WebView2, WKWebView 16+ y WebKitGTK 2.40+); comprobarlo en las tres ventanas reales.
- El zoom del contenido ensancha la página (se desplaza en horizontal si no cabe) y escala las tarjetas con la propiedad `zoom` de CSS; el del editor, el índice y la IA, con `font-size`/`zoom`. Sin comprobar con lector de pantalla.
- Typst resalta el código con su tema claro también en la variante oscura: los colores de la sintaxis se leen peor ahí.
- `TAURI_TUTORIAL.md`, las imágenes de `docs/assets/` y la sección propia de `docs/IA.md` e `IA.en.md` describen la plantilla: revisarlos al quitar la demo.
- `sync-dbv-specs-ops.yml` está sin programar: usa `git subtree` y este repositorio no tiene ese historial. Decidir si se elimina.

---

## 🔄 Context Snapshot / Snapshot de Contexto

> **Last update / Última actualización:** 2026-12-20
> **Exact point / Punto exacto:** plan redactado
> **Pending / Pendiente:** aprobación del autor
> **Next step / Próximo paso:** `/build` de T01
