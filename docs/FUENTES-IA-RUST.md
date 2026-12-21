# Fuentes del capítulo 5 (REQ-17): evidencia y su grado de verificación

Actualizado el 2026-12-21 tras contrastar cada cifra con el **texto completo** de cada trabajo. Importante: se contrastó con la versión HTML de arXiv (`arxiv.org/html/...`), descargada entera y buscada con un script; **no con el PDF**, porque la máquina no tiene lector de PDF. Las versiones HTML y PDF salen del mismo fuente LaTeX, pero conviene que el autor abra el PDF de cada una para confirmar lo más citado (marcado ★ en `Revisiondavid.md`).

Leyenda: **✔** = comprobado en el texto completo · **✔c** = comprobado, con matiz que el capítulo ya recoge · **△** = cálculo propio a partir de cifras publicadas.

## Correcciones respecto al primer borrador

| Qué decía el borrador | Qué dice el trabajo | Dónde se corrigió |
|---|---|---|
| «El analizador encontró vulnerabilidades en el 57 % de lo compilado» (sin matiz) | Los 32 de 56 (57,1 %) son `unwrap()`/`expect()` sobre operaciones criptográficas: severidad **media**. Los **críticos** son 2 de 56 (3,6 %). | Capítulo 5 |
| «El 22 % de los crates sugeridos no existía» | El 22,23 % son nombres que no están en crates.io **ni** en la biblioteca estándar; pero el 45,47 % de ellos son módulos reales de la estándar tratados como crates (p. ej. `HashMap` sin `use`). | Capítulo 5, 15, skill |
| «RAG y autorrefinamiento no lo redujeron de forma eficaz» | La introducción dice «cannot effectively reduce», pero la Tabla 4 muestra reducciones **modestas**: autorrefinamiento −2,2 a −3,3 puntos; RAG de −1,92 a **+0,34** (en un modelo empeora). Solo 3 modelos abiertos. | Capítulo 5 |
| «Los autores no publican cuántas muestras hay por lenguaje» | El conjunto (PROBE) tiene el mismo número por lenguaje por diseño (1.651 problemas × 5 soluciones por modelo y estrategia = 396.240). El recuento publicado suma dos estrategias de petición, y la de CoT no usa realimentación, así que el cociente es aproximado. | Capítulo 5 |
| «El `unsafe` aparece poco» | Cierto (0,89–4,4 %), pero **se les pidió expresamente código seguro**; no mide qué pasaría sin esa instrucción. | Capítulo 5 |

## Cifras usadas (todas con su origen)

| Ref. | Dato | Sección | Estado |
|---|---|---|---|
| [1] arXiv:2604.27001 (Elsayed, Fulton, Yang; EASE 2026) | 240 muestras = 3 modelos × 2 algoritmos × 4 prompts × 10; compilan 56 (23,3 %, IC 95 % 18,4–29,1) | §4.1, Tabla 3 | ✔ |
| [1] | Compilación por prompt: zero-shot 35,0 %, seguridad 28,3 %, restricciones 23,3 %, CoT 6,7 % (4/60); p = 0,002 | Tabla 4 | ✔ |
| [1] | `unwrap`/`expect` en operaciones cripto (CWE-252, MEDIA): 32 de 56 = 57,1 % | Tabla 6, §4.2.2 | ✔ |
| [1] | Críticos: 2 de 56 = 3,6 % (1 nonce reutilizado, 1 secreto fijo) | Tabla 6 | ✔ |
| [1] | CodeQL (`rust-security-extended`, 38 consultas): 2 avisos, ambos falsos positivos (0 % verdaderos positivos) | §3, §4.2 | ✔ |
| [1] | El analizador es propio, por expresiones regulares y se validó con 26 casos (6 sintéticos y 20 de CryptoAPI-Bench) | §3.3, §6 | ✔ |
| [2] arXiv:2608.00661 (Nogueira, Vieira, Campos; ISSRE 2026) | Fallos de compilación: Rust 23.416; C 12.304; C++ 9.953; Java 6.996 (total 52.669) | §III-A1 | ✔ |
| [2] | Fallos de ejecución: Rust 11.038; C 9.135; C++ 5.605; Java 8.279 (total 34.057) | §III-A1 | ✔ |
| [2] | Rust con prompt base: ownership y lifetimes 2.165 (16,7 %), traits 784 (6,1 %) de sus errores de compilación | Tabla VI | ✔ |
| [2] | Rust con prompt base: desbordamiento numérico 2.508 (44,0 %) de sus errores de ejecución; el texto lo atribuye a las comprobaciones de desbordamiento en depuración | Tabla X, §IV-B | ✔ |
| [2] | Cociente Rust/C = 1,9; Rust/Java = 3,3; Rust/C++ = 2,4 | cálculo | △ |
| [3] arXiv:2606.08444 (Zheng, Guan, Liu; Internetware) | 16.764 fragmentos; 48.494 crates; 10.779 «alucinados»; tasa 22,23 %; 6 modelos | §4.2 | ✔ |
| [3] | Mejor Gemini 2.5 Pro 16,18 %; peor Claude 4 Opus 26,90 % | §4.2 | ✔ |
| [3] | 45,47 % son módulos internos tratados como crates; 40,78 % a una o dos ediciones de un crate real; 86,48 % a cinco o menos | §5 | ✔ |
| [3] | Mitigaciones (3 modelos abiertos): sin mitigar 21,92 / 19,28 / 20,07 %; RAG 20,0 / 18,32 / 20,41 %; autorrefinamiento 18,66 / 17,06 / 17,76 % | Tabla 4 | ✔ |
| [3] | Mencionar un crate en `.rs` no lo descarga; `build.rs` y macros procedurales se ejecutan al compilar; una referencia inventada no prueba una instalación maliciosa | Intro, §2 | ✔ |
| [4] arXiv:2505.10708 (Farrukh et al.) | `unsafe` en 0,89 / 1,25 / 2,0 / 1,8 / 3,4 / 4,4 % de las traducciones, **pidiendo código seguro** | §6.2 | ✔c |
| [4] | Solo 0,15 % de las traducciones correctas usa `checked_add`/`checked_sub`; el desbordamiento persiste | §6.2 | ✔ |
| [4] | ≈70 % de los programas C originales fallan ESBMC; 10.375 fallos potenciales en 2.653 programas (≈5 por programa) | §6.1 | ✔ |
| [4] | Reparación iterativa: éxito de 54 % a 80 % (gpt-4o); borrow checker 74,2 % de media con reparación guiada | Intro | ✔ |
| [4] | Rudra, RAPx y miri no reportan vulnerabilidades en las traducciones; el análisis manual solo cubrió desbordamiento y puntero nulo | §6.2 | ✔ |
| [5] arXiv:2505.04852 (Gao et al.) | La salida de C2Rust (sin IA) «often rely heavily on unsafe constructs, particularly raw pointers»; PR2 elimina el 18,57 % de los punteros locales | Resumen | ✔ |
| [6] emschwartz.me | `allow_attributes`, `allow_attributes_without_reason`, `unwrap_used`, `indexing_slicing`, `undocumented_unsafe_blocks`, `multiple_unsafe_ops_per_block` | Blog (opinión) | ✔ (los lints se probaron con clippy 0.1.100) |

## Lo que NO se ha encontrado (y por tanto no se afirma como medido)

- Frecuencia de `.clone()` excesivo en Rust generado por IA.
- Frecuencia de `Rc<RefCell>` / `Arc<Mutex>` injustificados.
- Frecuencia de `#[allow]` añadido por agentes para callar avisos en Rust.
- La cifra «3 a 5 veces más `unsafe` que en código humano» (blog sin fuente primaria): **no usarla**.
- Estudios de `unsafe` escrito por IA en código nuevo (no traducción). Trabajos relacionados hallados pero **no leídos**: arXiv:2611.31813 (agentes que auditan *bindings*), MDPI Future Internet 18(9):471 (porte de cJSON, 0 bloques `unsafe`).
- Trampas generales de agentes de código (modificar tests, casos especiales): arXiv:2606.28430, 2605.21384, 2611.23335. No son específicos de Rust y **no se han leído**.

## Limitaciones de las propias fuentes (para citarlas con honestidad)

- Todas son **preprints en arXiv**; [1], [2] y [3] indican en sus comentarios haber sido aceptadas en congresos (EASE 2026, ISSRE 2026, Internetware), pero esa aceptación no se ha contrastado con los programas de los congresos.
- [2] usa problemas de concurso autocontenidos y no da realimentación del compilador; no representa proyectos reales.
- [1] es un caso muy específico (criptografía AEAD); no se generaliza a otro código.
- [3] mide nombres de crates, no instalaciones ni ataques reales.
- [4] y [5] son sobre traducción de C a Rust, no sobre código nuevo.
