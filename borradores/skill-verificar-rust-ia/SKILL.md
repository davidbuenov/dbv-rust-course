---
name: verificar-rust-ia
description: Revisa código de Rust escrito o modificado por una IA antes de aceptarlo. Ejecuta la comprobación mecánica (clippy estricto, unsafe, dependencias) y aplica una lista de revisión manual. Úsalo en la fase de verificación de código de un proyecto con Rust.
status: BORRADOR — no instalado; pendiente de revisión del autor e integración en dbv-specs-ops
---

# Verificar código de Rust escrito por una IA

Basado en el capítulo 5 del curso (`curso/es/capitulos/05-revisar-codigo-ia/`) y en `docs/FUENTES-IA-RUST.md`. **Compilar y pasar los tests es condición necesaria, nunca suficiente.**

## Cuándo usarlo

Tras `/build` y antes de `/test` o `/ship`, en cualquier cambio que toque `*.rs`, `Cargo.toml` o `Cargo.lock`.

## Paso 1 · Comprobación mecánica (no negociable)

Ejecuta desde la raíz de cada crate, y **informa de la salida real**:

```sh
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
cargo deny check      # si está instalado
cargo audit           # si está instalado
```

Si una herramienta no está instalada, di «sin comprobar: <herramienta>». No la sustituyas por tu opinión.

Lints recomendados (en `[lints.clippy]` de `Cargo.toml`; por defecto `warn`, `deny` en código de producción):

- `unwrap_used`, `expect_used`, `indexing_slicing`, `panic`, `todo`, `unimplemented`
- `undocumented_unsafe_blocks`, `multiple_unsafe_ops_per_block`
- `allow_attributes`, `allow_attributes_without_reason` (cada `#[allow]` pasa a `#[expect(..., reason = "…")]`)
- `arithmetic_side_effects` solo en código con datos externos (genera mucho ruido: su autor estima ~15 % de avisos reales)

Si el proyecto no necesita `unsafe`: `#![forbid(unsafe_code)]` en cada crate.

## Paso 2 · Búsqueda de atajos en el diff

Busca solo en las líneas añadidas (`git diff -U0`) y explica cada hallazgo:

| Patrón | Pregunta |
|---|---|
| `unwrap()` / `expect(` fuera de tests | ¿Puede fallar con entrada real? ¿Debería devolver `Result`? |
| `unsafe` | ¿Hace falta? ¿Hay `// SAFETY:` con la condición exacta? ¿Es mínimo? ¿Pasa `cargo +nightly miri test`? |
| `.clone()` | ¿Decisión o parche contra el borrow checker? (buena práctica, sin estudio que la mida) |
| `Rc<RefCell`, `Arc<Mutex` | ¿Hacía falta compartir y mutar? ¿Qué ocurre si se rompe la regla en ejecución? |
| `#[allow(` | ¿Motivo escrito? |
| `as` entre enteros | ¿Trunca o cambia el signo? ¿`try_from`? |
| `+ - *` con datos externos | ¿Desborda en `--release`? ¿`checked_*`? |
| `v[i]` | ¿Y si `i` está fuera de rango? ¿`get`? |
| Tests nuevos | ¿Comprueban comportamiento y el caso de error, o solo «no se cae»? ¿Se ha modificado o borrado algún test existente? |

## Paso 3 · Dependencias nuevas

Para cada línea nueva de `Cargo.toml`: confirma en crates.io que **existe**, quién lo publica, descargas y fecha de la última versión. Una dependencia que no puedas verificar se rechaza. Aviso: `build.rs` y las macros procedurales se ejecutan al compilar. Los modelos sugieren con frecuencia nombres de crates que no existen o módulos mal referenciados (≈22 % de las sugerencias en el estudio de Zheng et al., de las que casi la mitad eran módulos de la biblioteca estándar; ver `docs/FUENTES-IA-RUST.md`).

## Paso 4 · Informe

```
VERIFICACIÓN RUST — <cambio>
Herramientas: fmt ✔/✘ · clippy ✔/✘ · test ✔/✘ · deny ✔/✘/sin comprobar · audit ✔/✘/sin comprobar
Hallazgos (archivo:línea · patrón · gravedad · propuesta):
Dependencias nuevas verificadas: …
Veredicto: ACEPTAR / ACEPTAR CON CAMBIOS / RECHAZAR
Sin comprobar: …
```

## Reglas

- No marques «aceptar» con herramientas sin ejecutar: dilo en «Sin comprobar».
- No corrijas por tu cuenta lo que reviertas a otra fase: propón y espera.
- Si el diff modifica o borra tests para que pasen, es RECHAZAR salvo justificación explícita.
- Las cifras de arriba son orientativas; no las cites en informes sin la fuente de `docs/FUENTES-IA-RUST.md`.

## Integración propuesta en dbv-specs-ops (pendiente de decisión del autor)

1. Enlazarlo desde la fase `/test` del grafo (`PROCEDURAL_GRAPH.json`), con condición «el cambio toca `*.rs`».
2. Añadir a `MASTER_PROMPT.md` un `<rust_verification>` que remita a este skill.
3. Convertir el Paso 1 en un script (`scripts/rust-verify.py`) para que no dependa del modelo.
