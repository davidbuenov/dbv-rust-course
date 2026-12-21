# Reflexiones: por qué este curso

*Conversación del 2026-12-21 entre el autor y Claude, resumida en primera persona.*

## El punto de partida

He hecho con una IA varias aplicaciones en Rust y Tauri sabiendo poco del lenguaje. Funcionan. Y eso es justo lo que me inquieta: **no sé distinguir con criterio propio si el código es bueno**. Cuando un experto tiene que revisar lo que escribe una IA, hace falta formar a esos expertos.

## Ideas

1. **Revisar no es escribir.** Con una IA que escribe cada vez más, la habilidad escasa es leer código ajeno y decidir si se acepta. Un curso para quien ya programa, y que trabaja con IA, debe entrenar eso.
2. **El compilador garantiza menos de lo que parece.** En código seguro evita accesos a memoria inválida y carreras de datos. No garantiza que la lógica sea correcta, que no haya `panic`, que un entero no se desborde en `--release`, ni que las dependencias sean de fiar.
3. **`unsafe` no apaga el comprobador de préstamos**, pero permite cinco cosas (desreferenciar punteros crudos, llamar a funciones `unsafe`, `static mut`, rasgos `unsafe`, `union`) cuya corrección ya no comprueba nadie. Un bloque `unsafe` es una promesa; hay que exigir el comentario `SAFETY:`.
4. **Los atajos que hacen compilar**: `unwrap`/`expect` (convierten un error previsto en una caída), `.clone()` por todas partes, `Rc<RefCell>`/`Arc<Mutex>` (pasan la comprobación de préstamos a la ejecución), `#[allow(...)]` sin motivo, aritmética que se desborda. Una IA con prisa los usa para que el compilador calle; una persona que revisa tiene que reconocerlos.
5. **Honestidad sobre el origen.** Este curso lo ha escrito una IA y lo verifica `rustc` (cada bloque de código se compila y cada respuesta se comprueba), no mi criterio de experto. Lo digo tal cual, y cada capítulo pasa por mi revisión antes de publicarse.
6. **El hueco de la v1.** Los capítulos 1 a 4 enseñan a leer Rust y el *ownership*, pero no cubren dónde más falla una IA. De ahí el capítulo 5, «Revisar código de Rust escrito por una IA» (REQ-17), con la lista de revisión y las herramientas: `clippy` con `unwrap_used`, `expect_used`, `undocumented_unsafe_blocks` e `indexing_slicing`; `#![forbid(unsafe_code)]`; `miri`; `cargo geiger`; `cargo audit` y `cargo deny`.

## Conclusión

El proyecto merece la pena **si su meta es formar a quien revisa**, no solo a quien escribe. Por eso el capítulo 5 entra en la v1: sin él, el curso se quedaría a medias respecto al propósito.

## Límites que conviene recordar

- Que un código pase los tests y clippy no lo hace correcto; las herramientas reducen el riesgo, no lo eliminan.
- Mi dominio de Rust es limitado: el curso me obliga a aprender lo que enseño, y las notas del profesor (`#nota-profe`) las escribo yo.
