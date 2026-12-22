# Backlog - Curso de Rust

## Contexto del Proyecto (Context Snapshot)
* **Objetivo**: app de escritorio (Tauri v2) para aprender Rust en español, para quien ya programa; v1 con los capítulos 1 a 4
* **Estado actual**: versión 0.0.1 entregada (28 capítulos publicados en español e inglés, MCP, portada con progreso); tag `v0.0.1`
* **Última decisión técnica**: ver `memory.md`
* **v2**: olas A, B y C hechas; ola D (REQ-27, certificados) en pausa. REQ-30 (sandbox real) y REQ-31 (temas nuevos) aplazados.
* **Próximo paso**: comprobar los workflows con el tag `v0.0.1`; publicar el Release como *Latest* (`release-notes.py v0.0.1 --publish`) con el CI acabado; cask y tap de Homebrew; después Windows (MSIX, Store) y la 0.1.0

## Checklist de Tareas

- [x] **`/spec`**, **`/plan`** y **`/build`** de la v1 y la v2 (olas A a C); la demo de la plantilla ya está sustituida.
- [ ] **Pruebas previas** (ver `SPECIFICATIONS.md` §4): falta solo probar `rustc` dentro de un MSIX en Windows.
- [ ] **Publicar el Release 0.0.1** como *Latest* cuando acabe el CI (hoy se crea como borrador).
- [ ] **Homebrew:** generar el cask con el .dmg real (`npm run cask`) y subirlo a un repositorio `homebrew-<nombre>`.
- [ ] **Windows:** MSIX, Microsoft Store y la 0.1.0.
- [x] **`/spec` de la 0.1.0** (`SPECIFICATIONS.md` §10, REQ-32 a REQ-41 y RNF-06): validado el 2026-12-22.
- [ ] **`/plan` de la 0.1.0** (`implementation_plan.md`), aprobado el 2026-12-22; en `/build`:
  - [x] Ola 1 · Personajes (REQ-39, REQ-41, RNF-06): T40 preparar GLB · T41 empaquetar three · T42 módulo de personajes · T43 bocadillo · T44 preferencias · T45 poses fijas · T46 logo · T47 créditos. Queda para la ola 2: el evento `pista-error` (con T48), el `hito` (con T51) y la mirada con los huesos de los ojos
  - [x] Ola 2 · Práctica: T48 errores pulsables (REQ-32) · T49 clippy (REQ-33) · T50 comparar solución (REQ-34) · T51 repaso y progreso v2 (REQ-36) · T52 exportar/importar (REQ-35) · T53 `proponer_ejercicio` (REQ-37) · T54 tutor Profesor Rust (REQ-42, caso de tono en las evals). Pendiente menor: marcar «defectuoso» un ejercicio de la IA (REQ-37) y que «Borrar mi progreso» mencione el repaso
  - [x] Petición del autor (2026-12-22): Baby Rust pícaro con su propio bocadillo, guion con variaciones (`src/personajes/guion.js`) y REQ-43 (`conocer_personajes`, `animar_personaje`)
  - [x] Ola 3 · Bloques: T55 `#comparacion` · T56 pestañas y «Vengo de…» (portada y Preferencias) · T57 `verificar --comparaciones [--sin-omitir]` y CI con Python, .NET 10, Java 21 y g++ · T58 `#dialogo` y cara en la nota del profe (REQ-38, REQ-40)
  - [x] Ola 4 · Contenido (borrador de la IA, verificado): diálogo en los 28 capítulos y comparación en los 23 de lenguaje (0-22), en español e inglés; `verificar --comparaciones --sin-omitir` en verde con los cinco lenguajes. Sin push hasta cerrar la 0.1.0.
  - [ ] **Revisión del autor** de los diálogos y comparaciones (REQ-40: «la IA escribe borradores… y el autor los revisa y aprueba»)

## 📚 Ciclos cerrados
*Índice: una línea por ciclo entregado. El detalle (tareas hechas, notas) vive en `dbv-specs-ops/tasks/` y solo se abre si el tema coincide con la petición. Lo archiva `/ship`.*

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

> **Last update / Última actualización:** 2026-12-22 (Windows): ola 1 de la 0.1.0 (personajes, logo, créditos) hecha y en commit local, sin push
> **Exact point / Punto exacto:** `/build` de la 0.1.0, ola 2 (práctica)
> **Pending / Pendiente:** olas 2, 3 y 4; push al cerrar la 0.1.0; antes, CI de los tres sistemas, Release, Homebrew
> **Next step / Próximo paso:** /test y /code-simplify hechos (2026-12-22: 0 Críticos; Importantes en CHANGELOG). Falta: revisión del autor de diálogos y comparaciones, REQ-37 «defectuoso», texto de «Borrar mi progreso», y después /ship (sin push hasta cerrar la 0.1.0).
