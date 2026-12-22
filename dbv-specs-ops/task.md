# Backlog - Curso de Rust

## Contexto del Proyecto (Context Snapshot)
* **Objetivo**: app de escritorio (Tauri v2) para aprender Rust en español, para quien ya programa; v1 con los capítulos 1 a 4
* **Estado actual**: versión 0.1.0 publicada (Release *Latest*, web en GitHub Pages, tap de Homebrew); la 0.0.1 tiene tag `v0.0.1` y su Release sigue en borrador
* **Última decisión técnica**: ver `memory.md`
* **v2**: olas A, B y C hechas; ola D (REQ-27, certificados) en pausa. REQ-30 (sandbox real) y REQ-31 (temas nuevos) aplazados.
* **Próximo paso**: envío a la Microsoft Store (reservar nombre e identidad) y página en davidbuenov.com

## Checklist de Tareas

- [x] **`/spec`**, **`/plan`** y **`/build`** de la v1 y la v2 (olas A a C); la demo de la plantilla ya está sustituida.
- [ ] **Pruebas previas** (ver `SPECIFICATIONS.md` §4): falta solo probar `rustc` dentro de un MSIX en Windows.
- [ ] **Publicar el Release 0.0.1** como *Latest* cuando acabe el CI (hoy se crea como borrador).
- [x] **Homebrew:** tap `davidbuenov/homebrew-dbv-rust-course` con el cask de la 0.1.0 (2026-12-22). Falta probar `brew install` en un Mac; cada versión hay que regenerarlo con `npm run cask`.
- [ ] **Revisión del autor** de los diálogos y comparaciones de la 0.1.0 (REQ-40: «la IA escribe borradores… y el autor los revisa y aprueba»).
- [ ] **Pendientes menores de la 0.1.0:** marcar «defectuoso» un ejercicio de la IA cuya solución no pasa sus tests (REQ-37) y que «Borrar mi progreso» mencione el repaso.
- [x] **Push y Release de la 0.1.0** (2026-12-22): Release publicado como *Latest*; GitHub Pages activo (`master`, `docs/`). El Release de la 0.0.1 sigue en borrador.
- [ ] **Microsoft Store:** reservar el nombre, copiar la identidad a las variables del repositorio, lanzar `release-windows-msix.yml`, probar el MSIX instalado (P2), WACK y enviar con `store/ficha.*.md` (ver `docs/PUBLICACION.md` §2).
- [ ] **Página en davidbuenov.com** (`web/_projects/dbv-rust-course.md`), pedida por el autor el 2026-12-22.

## 📚 Ciclos cerrados
*Índice: una línea por ciclo entregado. El detalle (tareas hechas, notas) vive en `dbv-specs-ops/tasks/` y solo se abre si el tema coincide con la petición. Lo archiva `/ship`.*

- (2026-12-22) Versión 0.1.0: el curso con tutor (personajes, «Vengo de…», errores pulsables, clippy, repaso, ejercicios de la IA), web y ficha de la Store; tag local sin push → tasks/2026-12-22-v0-1-0.md
- (2026-12-21) Versión 0.0.1: curso completo de 28 capítulos, MCP propio y portada con progreso; Release en borrador pendiente de publicar → tasks/2026-12-21-v0-0-1.md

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

> **Last update / Última actualización:** 2026-12-22 (Windows): `/ship` de la 0.1.0 en local (versión, CHANGELOG, README, web, ficha de la Store)
> **Exact point / Punto exacto:** 0.1.0 entregada en local, sin push
> **Pending / Pendiente:** push (decisión del autor), Release como *Latest*, GitHub Pages, envío a la Store, página en davidbuenov.com, revisión del autor de diálogos y comparaciones
> **Next step / Próximo paso:** reservar el nombre en Partner Center y lanzar `release-windows-msix.yml` con la identidad real
