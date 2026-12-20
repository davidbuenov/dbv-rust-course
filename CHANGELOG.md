# Changelog

Cambios relevantes de **Curso de Rust**. Sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [versionado semántico](https://semver.org/lang/es/).

## [Sin publicar]

### Cambiado

- El comando de Rust de la demo (`get_greeting_name`, `demo_workspace`) se sustituye por `exercise_workspace`, la carpeta de ejercicios del alumno.

### Añadido

- Visor de capítulos (`src/visor/`): índice, teoría en SVG con la alternativa textual para lectores de pantalla, variante según el tema y el ancho, y tarjetas para retos y ejercicios. Sustituye a la pantalla de demostración.
- `npm run curso`, que construye el contenido en `src/curso/` (no se versiona), y el banco `visor.e2e.mjs`.
- La IA conoce el capítulo abierto en solo lectura: puede explicarlo, pero no proponer cambios en él.
- Contenido del curso en Typst: bloques semánticos (`curso/comun/bloques.typ`) y `scripts/curso/construir.mjs`, que genera los SVG de la teoría en cuatro variantes (claro y oscuro, texto normal y ampliado) con glifos compartidos, la alternativa textual y el manifiesto de cada capítulo.
- Proyecto creado desde [dbv-tauri-starter](https://github.com/davidbuenov/dbv-tauri-starter) `template-v0.9.0`, con dbv-specs-ops 3.4.0.
- Prototipo del curso en Typst (`curso_inicial/`) y análisis de partida (`analisis.md`).
