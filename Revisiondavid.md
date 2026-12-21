# Revisión pendiente del autor (David)

Documento de trabajo. Recoge **todo lo que tienes que mirar, decidir y hacer tú** antes de dar por buenos los capítulos del curso. Creado el 2026-12-21. Nada de lo que aquí figura como «pendiente» lo he podido hacer yo: o requiere tu criterio como autor, o necesita una máquina o un entorno que no tengo.

Cómo leerlo: cada sección está ordenada por prioridad. Las casillas `[ ]` son tuyas. Lo marcado ★ es lo que más afecta a la credibilidad del curso si falla.

---

## 0. Estado en una frase

| | |
|---|---|
| Capítulos escritos | Introducción + capítulos 1 a 25 (26 piezas), todos **borradores sin revisar por ti** |
| Alcance de la v1 según `SPECIFICATIONS.md` | Introducción + capítulos 1 a 5 (REQ-01 y REQ-17). Los capítulos 6 a 25 son REQ-18: **fuera de la v1** hasta que los revises |
| Verificación mecánica | `npm run verificar`: todos los bloques de código y todas las respuestas comprobadas con `rustc` (229 bloques). `vitest` 443 tests y los 7 bancos e2e en verde |
| Lo que la verificación **no** cubre | Que las explicaciones sean correctas y estén bien dichas; que los retos «no compila» fallen por el motivo que se explica; el estilo; las notas del profe |
| Commits | `28ab614`, `e3c0a75`, `6bf5331`, `c64439b`. Nada subido (`push`) |

> **Aviso de honestidad:** el curso lo ha escrito una IA y lo comprueba el compilador, no tu criterio de experto. Tú mismo has dicho que tu dominio de Rust es limitado. Por eso este documento no te pide «aprobar»: te pide **verificar con un método** (compilar, contrastar con la fuente) lo que no puedes juzgar a ojo. Cada sección dice cómo.

---

## 1. ★ Las fuentes del capítulo 5 (lo más delicado)

### 1.1 Lo que ya he hecho

He descargado el texto completo de los cinco trabajos y he comprobado cada cifra del capítulo con búsquedas sobre el texto. **Encontré cuatro imprecisiones en mi primer borrador y las he corregido**; el detalle está en `docs/FUENTES-IA-RUST.md`:

1. **Criptografía [1]:** el «57 % con vulnerabilidades» eran en realidad avisos de `unwrap`/`expect` (severidad **media**); los fallos **críticos** son 2 de 56 (3,6 %).
2. **Crates [3]:** el «22 % de crates que no existen» incluye casi un 45 % que son **módulos reales de la biblioteca estándar** mal referenciados (como usar `HashMap` sin `use`).
3. **Mitigaciones [3]:** «no reducen» era demasiado fuerte; la tabla muestra reducciones modestas (y en un caso, un pequeño aumento).
4. **Muestras por lenguaje [2]:** sí están equilibradas por diseño; añadí el cociente (1,9× frente a C) marcado como cálculo propio.

Y un matiz que antes no figuraba: el 0,89–4,4 % de `unsafe` [4] se midió **pidiéndoles explícitamente código seguro**.

### 1.2 Lo que tienes que hacer tú

- [ ] ★ **Abrir los cinco PDF** y confirmar lo que cito. Yo leí el HTML de arXiv, que sale del mismo fuente pero **no es el PDF**; no tengo lector de PDF en esta máquina. Los PDF ya están descargados en `/private/tmp/claude-501/s/848036788880/scratchpad/pdfs/` (se pueden perder al reiniciar; si hace falta, `https://arxiv.org/pdf/<número>`):
  - [ ] [1] 2604.27001: tabla 3 (compilación), tabla 4 (por prompt), **tabla 6 (32 de 56 y 2 críticos)**.
  - [ ] [2] 2608.00661: §III-A1 (23.416 / 52.669 / 11.038 / 34.057), tabla VI (16,7 % y 6,1 %), tabla X (44,0 %).
  - [ ] [3] 2606.08444: §4.2 (22,23 %, 10.779 / 48.494), §5 (45,47 %), tabla 4 (mitigaciones).
  - [ ] [4] 2505.10708: §6.2 (0,89–4,4 %; 0,15 %), §6.1 (70 %).
  - [ ] [5] 2505.04852: resumen (C2Rust y 18,57 %).
- [ ] **Comprobar la revisión por pares.** Los comentarios de arXiv dicen: [1] EASE 2026, [2] IEEE ISSRE 2026, [3] Internetware. No lo he contrastado con los programas de esos congresos. Si no lo puedes confirmar, el capítulo ya los llama «preprints»: déjalo así.
- [ ] **Decidir si el capítulo cita demasiado.** Son cinco trabajos con cifras muy concretas en una tabla. Para alumnado que ya programa es útil; si prefieres, puedo pasarlas a un recuadro opcional.
- [ ] **Leer lo que no he leído** (aparece en `docs/FUENTES-IA-RUST.md` como «no leído») por si cambia la tesis: arXiv:2611.31813, MDPI 18(9):471, y los tres sobre trampas de agentes (2606.28430, 2605.21384, 2611.23335).
- [ ] **Decidir qué hacer con lo no medido.** No hay estudio sobre `.clone()`, `Rc<RefCell>` ni `#[allow]` añadidos por IA. El capítulo lo dice abiertamente. Si quieres afirmar algo más, necesitarías medirlo tú: es una buena línea de investigación para tu grupo (ver §8).

### 1.3 Afirmaciones del capítulo 5 que **no** salen de ninguna de las cinco fuentes

Verifica tú, con la documentación oficial:

- [ ] «`unsafe` permite exactamente cinco cosas» (desreferenciar puntero crudo, llamar a función `unsafe`, `static mut`, rasgo `unsafe`, `union`). → *The Rust Book*, cap. 20 (o *The Rustonomicon*).
- [ ] Que `unsafe` no desactiva el comprobador de préstamos. → misma fuente.
- [ ] Que en `--release` los desbordamientos dan la vuelta por defecto y con `overflow-checks = true` no. → *Cargo Book*, perfiles. (Las fuentes [2] y [4] lo respaldan en parte.)
- [ ] Los lints nombrados **sí los he probado** con `clippy 0.1.100` (rustc 1.100.1): `unwrap_used`, `expect_used`, `indexing_slicing`, `undocumented_unsafe_blocks`, `multiple_unsafe_ops_per_block`, `allow_attributes`, `allow_attributes_without_reason`. Vuelve a probarlos con la versión que tengas al publicar.
- [ ] `cargo geiger`, `cargo audit`, `cargo deny`, `miri`: los nombro y describo de memoria; **no los he ejecutado**.

---

## 2. ★ Qué escribes tú: las notas del profe

Ningún capítulo tiene `#nota-profe`. Es una decisión de diseño (REQ-05): las escribes tú, en tu voz. Hoy hay 26 piezas sin ninguna.

- [ ] Decidir cuántas por capítulo y de qué tipo (experiencia personal, error típico del alumnado, enlace con tu docencia, humor).
- [ ] ★ **Capítulo 5:** es donde tu voz importa más. Lo natural: tu historia (aplicaciones con IA y Rust sin dominar el lenguaje) como motivo del capítulo. Esa conversación está en `reflexiones.md`; revisa **qué quieres hacer público** de ella (la anécdota era «entre tú y yo»).
- [ ] Capítulos 23 a 25 (Tauri, apps nativas, Store): aquí tienes experiencia real que yo solo he resumido de tus guías. Una nota tuya con «lo que me pasó a mí» vale más que mi texto.

---

## 3. Revisión capítulo a capítulo

Método para cada capítulo (unos 20 minutos por capítulo):

1. Compilar y abrir: `npm run curso && npm run verificar`, y ver el capítulo en la app.
2. Leer la teoría **buscando afirmaciones**, no estilo. Para cada una que no puedas confirmar, buscarla en la fuente indicada.
3. En cada reto: leer la `explicacion` y preguntarte «¿esto es verdad **y** es el motivo por el que el compilador falla?». Los retos «predecir» y «señalar» comprueban el *resultado*, no que la explicación sea correcta.
4. Resolver tú **un** ejercicio sin mirar la solución, para ver si el enunciado se entiende y las pistas ayudan.

| Cap. | Título | Retos | Ejerc. | Ejecutables | Solo lectura | Fuente principal | Qué mirar con más cuidado |
|---|---|---|---|---|---|---|---|
| 0 | Introducción | 1 | 0 | 1 | 0 | — | Que el discurso coincida con el curso real (audiencia, honestidad sobre la IA). |
| 1 | Primeros pasos | 5 | 3 | 2 | 0 | Rust Book cap. 1 | Instrucciones de instalación (rustup) y versión de Rust: comprobar contra la web oficial. |
| 2 | Juego de adivinanza | 6 | 3 | 3 | 0 | Rust Book cap. 2 | Usa `rand = "0.10"` (comprobado con cargo, pero cambia con versiones). No ejecutable en la app. |
| 3 | Conceptos comunes | 8 | 3 | 7 | 0 | Rust Book cap. 3 | Rangos de enteros, `shadowing`, desbordamiento. |
| 4 | Ownership | 8 | 3 | 5 | 0 | Rust Book cap. 4 + Brown | Diagramas de memoria; atribución a Brown (licencia). Es el capítulo clave: léelo entero. |
| 5 | Revisar código de IA | 8 | 4 | 4 | 0 | 5 artículos + blog | Ver §1. |
| 6 | Estructuras | 5 | 3 | 4 | 0 | Rust Book cap. 5 | `..a` y movimientos parciales. |
| 7 | Enumeraciones | 5 | 3 | 3 | 0 | Rust Book cap. 6 | Exhaustividad de `match`. |
| 8 | Módulos | 4 | 2 | 3 | 0 | Rust Book cap. 7 | Todo en un fichero (la app compila uno solo); la parte de varios ficheros es solo descripción. |
| 9 | Colecciones | 5 | 3 | 3 | 0 | Rust Book cap. 8 | `String` y UTF-8; `HashMap` y orden. |
| 10 | Errores | 4 | 3 | 2 | 1 | Rust Book cap. 9 | Reglas «`unwrap` o `?`». Es el corazón del capítulo 5. |
| 11 | Genéricos y rasgos | 5 | 3 | 3 | 0 | Rust Book cap. 10 | `dyn` frente a genéricos; `'static`. |
| 12 | Pruebas | 4 | 3 | 1 | 1 | Rust Book cap. 11 | El bloque `#[should_panic]` no se ejecuta (solo se compila). |
| 13 | `minigrep` | 3 | 3 | 1 | 1 | Rust Book cap. 12 | Es un programa con `cargo`, entrada y ficheros: no se puede ejecutar en la app. Pruébalo tú con `cargo run`. |
| 14 | Iteradores | 5 | 3 | 2 | 0 | Rust Book cap. 13 | «Coste cero»: afirmación del libro; no la he medido. |
| 15 | Cargo | 3 | 3 | 1 | 1 | Rust Book cap. 14 | Perfiles y versionado semántico; doctest no se ejecuta en la app. |
| 16 | Punteros inteligentes | 5 | 3 | 3 | 0 | Rust Book cap. 15 | `Weak` y ciclos: explicado, **no hay ejemplo ejecutable**. |
| 17 | Concurrencia | 5 | 3 | 3 | 0 | Rust Book cap. 16 | Los ejemplos con hilos son deterministas (ordenan antes de mostrar). Comprueba que no fallen de forma intermitente: ejecútalos 20 veces. |
| 18 | Asincronía | 3 | 2 | 1 | 1 | Rust Book cap. 17 | El ejemplo con `tokio` **no está compilado** (necesita la dependencia). El ejecutor casero sí. Contrasta con la versión actual del libro: este capítulo cambió bastante entre ediciones. |
| 19 | POO | 4 | 3 | 3 | 0 | Rust Book cap. 18 | `dyn` y objetos de rasgo. |
| 20 | Patrones | 5 | 3 | 2 | 0 | Rust Book cap. 19 | Refutables e irrefutables. |
| 21 | Avanzadas | 4 | 3 | 3 | 0 | Rust Book cap. 20 | **`unsafe`**: dos ejemplos con `SAFETY:`; asegura que son correctos (los ha comprobado el compilador, **no `miri`**). Afirmación sobre `static mut` y la edición 2024: verificar. |
| 22 | Servidor web | 4 | 3 | 1 | 1 | Rust Book cap. 21 | El servidor no se ejecuta en la app. El grupo de hilos sí compila y se ejecuta, pero está **adaptado** del libro. |
| 23 | Tauri | 4 | 3 | 1 | 3 | docs Tauri v2 + tus guías + `src-tauri/` | Los bloques `invoke` y `#[tauri::command]` **no se compilan** (necesitan Tauri). |
| 24 | Apps nativas | 6 | 3 | 2 | 1 | tus guías | Los 16 puntos vienen de tus documentos. Comprobar con la versión de Tauri que uses (plugin de diálogos 2.7.2). |
| 25 | Microsoft Store | 5 | 4 | 2 | 0 | tus guías + blog de Windows | Condiciones de la Store: ver §5. |

Todos los bloques de código de «solo lectura» que solo usan la biblioteca estándar los **compilé a mano** (`er-c1`, `pr-c1`, `mi-c1`, `sw-c1`). Quedan **sin compilar** `as-c1` (necesita `tokio`) y `ta-c1` (necesita `tauri`) y los de JSON/TOML/JS.

### 3.1 Cosas concretas que sospecho que debes mirar

- [ ] **Numeración.** El capítulo 5 desplaza el prototipo (`curso_inicial/`) una posición: estructuras pasa a ser 6, etc. Los capítulos 6 a 25 contienen referencias cruzadas del tipo «capítulo 5» (17 veces: la revisión de código de IA), «capítulo 10», «capítulo 14», «capítulo 15», «capítulo 17», «capítulo 23», etc. Comprueba que apuntan al capítulo correcto con la numeración nueva (búsqueda: `grep -rn "capítulo [0-9]" curso/es/capitulos/`).
- [ ] **Nombres de capítulos del libro.** Cito «cap. N» del libro de Rust de memoria (por la numeración de la edición que conozco). Verifica con la edición vigente en `doc.rust-lang.org/book/`. La atribución (`#atribucion("rust-book", …)`) debe decir exactamente el título vigente.
- [ ] **Licencia y atribución.** `rust-book` y Brown figuran en `curso/comun/bloques.typ` con licencia «MIT / Apache-2.0» (Aquascope, MIT): confirma en los repositorios originales que esas licencias son correctas y que las atribuciones cumplen lo que exigen. Yo no he copiado texto, pero el esquema de cada capítulo sigue al libro.
- [ ] **Ejemplos con nombre de persona.** Uso nombres de pila inventados (Ana, Luis…). Comprueba que no coinciden con nadie real que te preocupe.
- [ ] **Retos «explicar»** (36 en total): no tienen respuesta correcta automática; la app muestra mi `explicacion`. Léelas todas: son la parte más «opinión» del curso.

---

## 4. Pruebas que solo puedes hacer tú (entornos que no tengo)

Ya están en `docs/PUBLICACION.md`, `docs/ACCESIBILIDAD.md` y `dbv-specs-ops/task.md`. Resumen priorizado:

- [ ] ★ **App de verdad, no Chromium simulado.** Todas mis pruebas e2e usan Chromium con un Tauri simulado. Ejecuta `cargo tauri dev` y recorre: portada, índice, un capítulo, un reto, un ejercicio con Rust instalado, otro **sin** Rust (Playground), paneles, zoom por panel, menús, restablecer.
- [ ] ★ **WebView2 (Windows), WKWebView (macOS), WebKitGTK (Linux).** Dos cosas del CSS **no están probadas fuera de Chromium**: `:has()` (oculta paneles) y `overflow: clip`. Si fallan, los paneles se verían mal.
- [ ] ★ **MSIX instalado de verdad** (prueba P2 de la especificación): ¿encuentra `rustc` bajo la virtualización? ¿Funciona el Playground sin Rust? No se ha generado ni probado el MSIX.
- [ ] **Windows App Certification Kit** sobre el paquete.
- [ ] **Lector de pantalla** (NVDA, VoiceOver): no se ha comprobado nunca; axe no lo sustituye. WCAG 2.2 AA está solo medido con axe.
- [ ] **Tutor de IA con un modelo real:** `npm run evals:tutor` no se ha ejecutado contra ningún modelo. Hasta entonces no sabemos si respeta «pista → explicación → solución».
- [ ] **GitHub Actions:** los workflows de release no se han ejecutado nunca. Prueba con un tag `v0.0.1-rc`.
- [ ] **Probar `cargo test --lib`** en `src-tauri` antes de publicar (la última ejecución fue de 97 tests, antes de los cambios de interfaz; hoy no he tocado Rust).
- [ ] **Variante oscura de Typst:** usa el tema claro de resaltado de código. Mira si es legible.
- [ ] **Tres paneles abiertos a 1280 px:** la teoría pasa a la variante «ampliada». Decide si te parece bien.

---

## 5. Condiciones de la Microsoft Store y otras afirmaciones externas (capítulo 25)

- [ ] **Registro gratuito:** lo sé por dos entradas del blog oficial de Windows (10-9-2025, individuales; 7-5-2026, empresas), y la documentación dice que depende del flujo y del mercado. **Comprueba qué te muestra tu consola hoy.**
- [ ] **«La Store firma el paquete tras certificarlo».** Sale de tu propia guía (experiencia de una publicación real), pero **no lo he confirmado en documentación de Microsoft**. Está marcado «por verificar» en el capítulo.
- [ ] **«Tauri no genera MSIX de serie».** Es de tu guía. Compruébalo con la versión actual del CLI antes de publicar.
- [ ] **Apple Developer Program de pago anual:** dato de tu guía (99 USD/año); confirmar vigente.
- [ ] **Uptodown y AppImageHub:** descripciones de tu guía; no las he contrastado.
- [ ] **Fecha de redacción:** el capítulo 25 dice «diciembre de 2026». Las condiciones cambian: añade fecha de revisión.
- [ ] **Política de privacidad** (`docs/PUBLICACION.md` §4): es un borrador. Necesita **una dirección web estable** donde publicarla, y que revises que todo es cierto (no hay telemetría, claves en el llavero, etc.). Si no puedes garantizar algo, quítalo.

---

## 6. Decisiones que solo son tuyas

- [ ] ★ **¿El capítulo 5 va en la v1?** Lo decidiste el 2026-12-21 (REQ-17). Confirma, y confirma que **los capítulos 6 a 25 quedan fuera hasta tu revisión** (REQ-18). Hoy la portada y el índice de la app muestran todos los capítulos que haya construidos: **decide si los borradores se ven o se ocultan** en la versión que publiques. (Ahora mismo se mostrarían.)
- [ ] **Audiencia y tono.** Dirigido a gente que ya programa. Los capítulos 6 a 22 son más «de libro» que los cinco primeros. ¿Quieres reducirlos?
- [ ] **Longitud.** 26 piezas es mucho para una v1. ¿Publicas por fases (1–5, luego 6–12…)?
- [ ] **Nombre y marca.** Los iconos actuales son los de la plantilla DBV (`docs/PUBLICACION.md` §2.2). ¿El curso lleva icono propio? La Store ya rechazó una vez una ficha por esto.
- [ ] **Idiomas.** Solo español. El menú de la app tiene inglés (interfaz), el contenido no.
- [ ] **El skill de verificación** (`borradores/skill-verificar-rust-ia/SKILL.md`): ¿lo integras en `dbv-specs-ops`? Propongo tres vías en el propio fichero. **No he tocado ese repositorio** porque pediste que no lo hiciera; el skill es un borrador no instalado.
- [ ] **`reflexiones.md`:** está en primera persona con tus palabras. Revisa qué quieres que sea público antes de subir el repositorio.
- [ ] **Qué IA llamo «la IA».** El capítulo 5 habla de «una IA» en general. Si quieres nombrar modelos concretos, hay que actualizar fechas y versiones.
- [ ] **Licencia del contenido.** Define bajo qué licencia publicas el texto del curso (afecta a las atribuciones).

---

## 7. Mantenimiento del repositorio (SDD)

- [ ] **Marcar los requisitos.** En `SPECIFICATIONS.md` todos los REQ están sin marcar; los marcas tú al aprobar. Revisa REQ-01, REQ-05, REQ-17 y REQ-18.
- [ ] **`dbv-specs-ops/implementation_plan.md`** está en `.gitignore`: lo ve solo esta máquina. T22–T25, T29 y T30 están en `[~]` (borrador pendiente de tu revisión).
- [ ] **`memory.md`:** hay ADRs nuevos del 2026-12-21. Comprueba si el fichero supera las ~16 KB del límite de mantenimiento y archiva si procede.
- [ ] **Subir a GitHub:** nunca he hecho `push`. Decide cuándo, y el nombre de la rama.
- [ ] **Hook de commit:** pasó limpio (dbv-lint, doc-audit, agent-audit, dep-audit). No ha detectado nada.
- [ ] **Versión y CHANGELOG:** todo está en «Sin publicar». Al publicar, mueve a una versión y sube `version` en `src-tauri/tauri.conf.json` y `package.json`.
- [ ] **Dependencias:** instalé con `--ignore-scripts`. Ejecuta `npm audit` y `cargo audit` por tu cuenta antes de publicar.

---

## 8. Líneas de investigación que han salido por el camino (opcional)

Esto es material para tu grupo (IA²) o para un artículo, no para el curso:

- [ ] **Medir lo no medido:** frecuencia de `.clone()`, `Rc<RefCell>`, `unwrap` y `#[allow]` en Rust escrito por agentes de código, sobre proyectos reales y con y sin lints estrictos. No encontré ningún estudio.
- [ ] **El curso como caso de estudio de SDD:** ya mencionabas un estudio empírico con estudiantes (EASE, ESEM, JENUI). Este repositorio tiene trazabilidad completa (REQ → tarea → commit) y es un buen caso.
- [ ] **Evaluar la hipótesis del capítulo 5:** ¿forma mejor a revisores el curso con este capítulo que sin él? Podría medirse con retos de revisión a ciegas (código de IA con un fallo plantado).

---

## 9. Seguridad y privacidad: lo que he hecho y lo que no

- Mis herramientas de lectura web **no enviaron datos tuyos**; solo URLs públicas de arXiv y búsquedas generales.
- No se han publicado artefactos ni subido nada a ningún servicio externo.
- No hay claves en el repositorio. **El asistente de IA no tiene ninguna conectada** por defecto.
- `reflexiones.md` y este documento contienen tus opiniones personales: **no los subas sin revisarlos**.
- `docs/PUBLICACION.md` contiene tu identificador de paquete (`com.davidbuenov.dbv-rust-course`): es público por naturaleza, pero confírmalo.
- [ ] Antes de publicar el repositorio, buscar por si hubiese rutas locales (`/Users/bueno`) o datos personales en ficheros versionados: `git grep -n "/Users/bueno"`.

---

## 10. Orden recomendado (si tienes poco tiempo)

1. ★ Abrir los PDF de [1], [2] y [3] y confirmar las cifras de §1.2 (1 hora).
2. ★ Recorrer la app real en tu equipo (§4, primer punto) y anotar lo que falle (30 min).
3. ★ Leer el capítulo 5 completo y escribir sus notas del profe (§2).
4. Revisar los capítulos 1 a 4 (§3), que son los que van en la v1 junto al 5.
5. Decidir el §6 (qué se publica y qué no).
6. Dejar para después: capítulos 6 a 25, MSIX, lector de pantalla, evals del tutor.

---

## 11. ★ Versión 2 (decisiones tuyas del 2026-12-21 y lo que he hecho)

Decisiones que me diste: REQ-24 solo guiar; REQ-23 se admiten crates con aviso; certificados en pausa (REQ-27); macOS por Homebrew; Windows por la Store; inglés traducido por IA. Todo sin push. Sin ninguna cuenta ni servidor.

### 11.1 Ola A: estado de los capítulos, apéndices, glosario y distribución

- [ ] **Promocionar capítulos.** Hoy los 28 capítulos están en `borrador` en `curso/estado.json` (no he podido declarar revisado nada que no hayas leído tú). Para pasar uno a `revisado`: escribe tus `#nota-profe`, edita `curso/estado.json` y ejecuta `npm run revisar`. Para construir solo lo revisado: `npm run curso:publicacion`. **Con todo en borrador, la versión de publicación sale vacía**: es lo esperado.
- [ ] El capítulo 5 no puede salir de borrador mientras `docs/FUENTES-IA-RUST.md` tenga filas «por verificar» (lo comprueba `npm run revisar`).
- [ ] **Apéndices (`26-apendices`).** Partí de `curso_inicial/` y **no incluí el Apéndice F antiguo (solucionario)**: sus preguntas son del prototipo y no coinciden con los retos nuevos. Revisa la lista de palabras clave y la edición 2024 contra *The Rust Edition Guide* (lo escribí desde el prototipo, sin volver a consultar la fuente oficial).
- [ ] **Glosario (`27-glosario`, 48 términos).** Definiciones escritas por mí, breves. Revísalas con ojo de profesor: cada una enlaza al capítulo donde se explica (el build falla si el capítulo no existe). No he verificado que el término se explique en ese capítulo con ese nombre.
- [ ] **Sin comprobar con una persona:** el buscador del glosario con lector de pantalla (hay prueba automática de axe y de comportamiento, nada más).
- [ ] **Homebrew (`npm run cask`).** Genera el cask con el SHA-256 real. **Sin comprobar:** el nombre del asset en GitHub (supongo que los espacios pasan a puntos), `brew install --cask` real, y que el `postflight` que quita la cuarentena funcione. Necesitas crear tú el repositorio `homebrew-<nombre>`. Ojo: sin firma ni notarización Apple, el aviso de Gatekeeper puede seguir saliendo; el cask incluye la nota `xattr -cr`.
- [ ] **Microsoft Store (`npm run msix` + `release-windows-msix.yml`).** Genera la carpeta del paquete y llama a `makeappx`. **Nunca ejecutado.** Tienes que reservar el nombre, copiar a las variables del repo `MSIX_IDENTITY_NAME`, `MSIX_PUBLISHER`, `MSIX_PUBLISHER_DISPLAY_NAME`, y probar el MSIX instalado en Windows (VFS, `rustc`, WebView2 en Windows 10). Los iconos son los de la plantilla DBV; decide si el curso lleva uno propio.
- [ ] Los workflows `release-*.yml` de macOS/Windows/Linux siguen construyendo **todo** con `npm run curso` (incluidos borradores). Cuando promociones capítulos, cámbialos a `npm run curso:publicacion` (el de MSIX ya lo usa).

### 11.2 Ola B: teclado, crates y guía de instalación de Rust

- [ ] **Pruébalo tú en la app de verdad** (`npm run tauri dev`, con Rust instalado): capítulo 2 → «Abrir el código (5)» (el juego con `rand`). Esperado: aviso de descarga de `rand`, y luego un campo de entrada. Lo que está probado: el ejecutor en Rust (tests con programas reales que leen líneas, fin de entrada, límite de inactividad, salida en vivo) y la interfaz con Tauri simulado. **Lo que NO se ha visto nunca: una ventana real con el evento `runner-output`.**
- [ ] **Decisión de diseño que tomé yo:** un programa es interactivo si su código contiene la palabra `stdin` (misma regla en Rust y en JavaScript). Es simple y predecible, pero un comentario con esa palabra también lo activa. El límite de inactividad es de 60 s (y 10 min en total); sin `stdin`, siguen los 10 s de antes. Si prefieres otro reparto, es una constante en `Limits::default()`.
- [ ] **Seguridad (RNF-05).** Revisión hecha y anotada en `memory.md`. El riesgo que **no he podido eliminar**: el `build.rs` de un crate se ejecuta al compilar con tus permisos y con `HOME`/`PATH` visibles. El aviso lo dice con esas palabras. Solo hay un crate en el curso (`rand 0.10`), fijado por versión; `Cargo.lock` no se guarda (se descarga la última 0.10.x). Si te preocupa, se puede fijar con `=0.10.0`.
- [ ] `npm run verificar -- --crates` compila y ejecuta el juego con `rand` desde crates.io (hecho una vez, con red). El `npm run verificar` normal lo deja **sin comprobar** y lo dice.
- [ ] **Guía de Rust (REQ-24).** Textos de Windows y Linux escritos sin probarlos en esos sistemas (Visual Studio C++ Build Tools, `build-essential`). Revisa el wording contra https://www.rust-lang.org/tools/install antes de publicar.
- [ ] Accesibilidad: el campo de entrada tiene etiqueta y ayuda enlazada (`aria-describedby`); no lo he probado con lector de pantalla.

### 11.3 Ola C: inglés (REQ-21)

- [ ] **Todo el inglés está traducido por mí (IA) y sin revisar.** Cada capítulo está marcado `traducido-por-ia` en `curso/en/traduccion.json`. Cuando revises uno, cámbialo a `revisado` en ese fichero. Empieza por el capítulo 5, que lleva las cifras de las fuentes.
- [ ] **Cifras:** `npm run revisar` compara los números de cada capítulo inglés con el español (23,3 % ↔ 23.3 %) y pasa. No comprueba que el sentido de la frase sea el mismo; léelo.
- [ ] **Decisión que tomé:** el código Rust, los nombres de variables y los literales de los ejercicios se quedan en español, porque los tests y las `respuesta:` los comparan tal cual. Donde un literal en español afecta al ejercicio (por ejemplo `"suspenso"`), el enunciado inglés lo explica. Si prefieres código en inglés, es otra tarea (hay que tocar también los tests de cada ejercicio).
- [ ] Los `atribucion` (detalle de la fuente) siguen en español. Los rótulos de los diagramas y las columnas «Stack/Heap» sí están traducidos.
- [ ] **Corregido en el español:** el capítulo 3 decía «Vec, en el capítulo 8»; las colecciones son el capítulo 9.
- [ ] **Pendiente de tu mirada en español:** el capítulo 0 conserva texto del tipo «Mapa de la primera versión», que ya no es cierto (hay 28 capítulos). Lo he traducido tal cual en inglés.
- [ ] Revisa las referencias «capítulo N» frente a los títulos: el script comprueba que el número existe, no que sea el capítulo que se quiere decir.
- [ ] El glosario inglés busca también por los nombres en español (alias). No lo he probado con lector de pantalla.
