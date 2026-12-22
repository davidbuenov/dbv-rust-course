# 🏗 Arquitectura Técnica: DBV Rust desde Cero

> **Fase:** propuesta de `/spec`; se detalla en `/plan`
> **Estado:** Borrador (depende de las pruebas previas P1 a P4)
> **Última Revisión:** 2026-12-20

## 🛠 Stack

| Capa | Tecnología | Motivo |
| --- | --- | --- |
| App | Tauri v2 (Rust) | Plantilla `dbv-tauri-starter`; Windows, macOS y Linux |
| Interfaz | HTML, CSS y JS sin bundler (IIFE) | Patrón de las apps DBV |
| Contenido | Typst 0.15.1 → SVG + manifiesto JSON | REQ-02, REQ-03 |
| Ejecución | `rustc` local o Rust Playground | REQ-10, REQ-11 |
| Editor | CodeMirror 6 empaquetado como IIFE en `src/vendor/` | REQ-09 |
| Persistencia | Ficheros en la carpeta de datos de la app | REQ-14 |
| IA | Módulo de la plantilla (`src/ai/`, `src-tauri/src/ai/`) | RF-IA |
| CI/CD | GitHub Actions (ya en `.github/workflows/`) | RNF-01 |

## 📂 Estructura propuesta

```text
curso/
  comun/            estilos y bloques semánticos (.typ)
  es/capitulos/NN-nombre/
    capitulo.typ    teoría, retos y metadatos
    ejercicios/     inicial.rs, solucion.rs, tests.rs
scripts/            construcción y verificación del contenido
src/                interfaz; src/curso/ generado al construir
src-tauri/src/      runner local, Playground, progreso, IA
curso_inicial/      prototipo, solo como referencia
```

## 🔑 Decisiones

- **Flujo de contenido:** `typst` genera los SVG por bloque y la alternativa textual; `typst query`/`eval` extrae los metadatos al manifiesto. La app solo lee el resultado.
- **Alternativa textual:** la misma fuente exportada a HTML (con una marca por widget) se guarda por bloque en el manifiesto y se coloca oculta junto a cada SVG; los glifos se comparten entre bloques. Variantes: tema (claro y oscuro) por escala de texto.
- **Verificación en CI:** compila soluciones, comprueba que el código inicial falla y contrasta las respuestas de los retos (REQ-12, REQ-13).
- **Ejecutor:** una interfaz común con dos implementaciones (local y Playground). La llamada al Playground se hace desde Rust, no desde el WebView.
- **Errores:** los comandos Tauri devuelven `Result<T, String>`; sin `unwrap` en ejecución.
- **Seguridad:** ejecución local solo por acción del usuario, en carpeta propia, con límite de tiempo y de salida. Definir CSP (la plantilla la tiene a `null`).
- **Identificadores estables:** `capitulo/ejercicio` sin idioma; el progreso se indexa por ellos.

## 🤖 Arnés del agente

- **Contexto estático:** `CLAUDE.md`, `MASTER_PROMPT.md`, `memory.md`.
- **MCP o Agent Plugin:** no se necesitan en la v1.
- **Guardarraíles:** pre-commit y CI ya activos.

## ⚠️ Riesgos técnicos

Ver `SPECIFICATIONS.md` §4 (pruebas previas) y §6.
