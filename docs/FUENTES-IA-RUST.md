# Fuentes del capítulo 5 (REQ-17): evidencia y su grado de verificación

Recopilado el 2026-12-21. Las páginas de arXiv se leyeron mediante una herramienta de lectura web que **truncó** los textos largos (≈40.000 caracteres); lo que sigue distingue lo leído literalmente de lo recibido como resumen de modelo. **Ninguna cifra se ha contrastado todavía con el PDF.** El autor debe hacerlo antes de publicar.

Leyenda: **L** = texto literal leído · **R** = resumen de un modelo, por verificar.

| Ref. | Dato usado en el capítulo | Origen | Estado |
|---|---|---|---|
| [1] arXiv:2604.27001 | 240 muestras, 3 modelos, 4 prompts; compilan 56 (23,3 %) | §4.1.1, Tablas 3–4 | L |
| [1] | Analizador propio: vulnerabilidades en el 57 % de lo compilado, 0 falsos positivos | Resumen del artículo | L |
| [1] | `unwrap`/`expect` en operaciones cripto (CWE-252): 32 de 56 (57,1 %) | Tabla 6 | **R** |
| [1] | CodeQL (`rust-security-extended`, 38 consultas): 2 hallazgos, ambos falsos positivos | §1 y resumen | L |
| [1] | Clippy se usó solo para compilar; no se reportan lints | §3.2.3 | L |
| [2] arXiv:2608.00661 | Fallos de compilación absolutos en Rust: 23.416 de 52.669 | §III-A1 | L |
| [2] | Fallos de ejecución en Rust: 11.038 de 34.057 | §III-A1 | L |
| [2] | Sin muestras por lenguaje, por tanto sin tasa; problemas de concurso; sin retroalimentación del compilador | §III-A1, Introducción | L |
| [2] | Cifras por categoría (ownership 16,7 %, desbordamiento 44,0 %…) **no usadas**: el resumen y el texto se contradicen | §IV, Tablas VI y X | R, descartadas |
| [3] arXiv:2606.08444 | Tasa de crates alucinados 22,23 % (10.779 de 48.494); rango 16,18 %–26,90 % | §4.2 | L |
| [3] | RAG y autorrefinamiento «cannot effectively reduce» | Introducción | L |
| [3] | Referenciar un crate en `.rs` no lo descarga; `build.rs` y macros procedurales se ejecutan al compilar | Introducción, §2 | L |
| [3] | Tabla 4 de mitigaciones (cifras exactas) **no usada** | §6.2 | R, posible error de extracción |
| [4] arXiv:2505.10708 | `unsafe` en 0,89 %–4,4 % de traducciones, según el modelo | §6.2 | L |
| [4] | Solo 0,15 % de las traducciones correctas usa `checked_add`/`checked_sub` | §6.2 | L |
| [4] | ≈70 % de los programas C fallan ESBMC (10.375 fallos potenciales en 2.653 programas) | §6.1, Tabla 2 | L |
| [4] | Reparación guiada de violaciones del borrow checker: 74,2 % de media | Introducción | L |
| [5] arXiv:2505.04852 | La salida de C2Rust «often rely heavily on unsafe constructs, particularly raw pointers» | Resumen | L |
| [6] emschwartz.me | `allow_attributes`, `allow_attributes_without_reason`, `unwrap_used`, `indexing_slicing`, `undocumented_unsafe_blocks`, `multiple_unsafe_ops_per_block` | Entrada de blog | L (opinión) |

## Lo que NO se ha encontrado (y por tanto no se afirma como medido)

- Frecuencia de `.clone()` excesivo en Rust generado por IA.
- Frecuencia de `Rc<RefCell>` / `Arc<Mutex>` injustificados.
- Frecuencia de `#[allow]` añadido por agentes para callar avisos en Rust.
- La cifra «3 a 5 veces más `unsafe` que en código humano» (blog sin fuente primaria).
- Estudios de `unsafe` escrito por IA en código nuevo (no traducción). Trabajos relacionados hallados pero no leídos: arXiv:2611.31813 (agentes que auditan *bindings*, 269 hallazgos), MDPI Future Internet 18(9):471 (porte de cJSON, 0 bloques `unsafe`).
- Trabajos sobre trampas generales de agentes (modificar tests, casos especiales): arXiv:2606.28430, 2605.21384, 2611.23335. No son específicos de Rust y no se han leído.

## Siguiente paso del autor

Abrir los PDF de [1]–[4] y confirmar las filas marcadas **R**; borrar del capítulo lo que no se confirme.
