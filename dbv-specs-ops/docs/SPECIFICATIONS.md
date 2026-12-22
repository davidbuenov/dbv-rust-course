# 📋 Especificaciones: DBV Rust desde Cero

> **Fase:** `/spec` (Especificación)
> **Estado:** Validado
> **Última Revisión:** 2026-12-22 (§10, versión 0.1.0, validada)

---

## 🎯 1. Contexto y Objetivos

- **Problema:** quien ya programa en otro lenguaje se atasca en Rust en el modelo de memoria (*ownership*, préstamos). Los materiales en español que lo explican con práctica real y visual son escasos [ASUNCIÓN: no se ha hecho un estudio de alternativas]. El prototipo en Typst (`curso_inicial/`) es un resumen estático.
- **Objetivo (éxito de la v1):** el alumno instala la app, completa los capítulos 1 a 5 escribiendo y ejecutando código desde ella, y resuelve retos sobre *ownership* comprobados por el compilador, aprende a revisar código de Rust escrito por una IA, con o sin Rust instalado.

## 👥 2. Usuarios y Escenarios

- **Perfil:** nivel básico o medio de programación en cualquier otro lenguaje. No se explica lo elemental (para qué sirve un `if`); sí lo que en Rust es distinto.
- **Escenarios:**
  - *A:* sin Rust instalado, abre un capítulo, resuelve un ejercicio y lo ejecuta (Playground).
  - *B:* con Rust instalado y sin internet, hace lo mismo con su `rustc` local.
  - *C:* salta directamente al capítulo que le interesa; nada se lo impide.
  - *D:* atascado en un error del compilador, pide una pista al tutor y no la solución.

## ✨ 3. Funcionalidades (Requisitos)

### Contenido
- [ ] **REQ-01 · Capítulos 1 a 4:** la v1 incluye «Primeros pasos», «Juego de adivinanza», «Conceptos comunes» y «Ownership», más una introducción. Cada capítulo tiene teoría, ejercicios y retos. *Aceptación:* los cuatro se recorren completos en la app; el autor ha revisado y aprobado cada uno.
- [ ] **REQ-02 · Typst como fuente:** teoría, retos y metadatos de ejercicios se escriben en Typst con bloques semánticos propios; el código ejecutable y sus tests son ficheros `.rs` referenciados desde el `.typ`. *Aceptación:* añadir un capítulo no requiere tocar el código de la app.
- [ ] **REQ-03 · Teoría en SVG por bloques:** cada tramo de teoría se compila a SVG y entre tramos van los componentes interactivos. Se genera al construir la app; el alumno no necesita Typst. *Aceptación:* versiones clara y oscura, legibles en el ancho mínimo de ventana.
- [ ] **REQ-04 · Código copiable:** todo bloque de código de la teoría se puede copiar, y los ejecutables, abrir en el editor. *Aceptación:* lo copiado compila igual que lo mostrado.
- [ ] **REQ-05 · Nota del profe:** bloque propio para comentarios, ejemplos y anécdotas del autor, visualmente distinto. Si está vacío no se muestra.
- [ ] **REQ-06 · Fuentes:** la app muestra las fuentes adaptadas y su licencia, y cada diagrama o texto adaptado conserva su atribución.
- [ ] **REQ-07 · Preparado para idiomas:** contenido en una carpeta por idioma, textos de interfaz separados e identificadores de capítulo, ejercicio y reto comunes a todos. La v1 solo trae contenido en español, con ejemplos en español sin tildes en los identificadores. *Aceptación:* un capítulo de prueba en inglés se carga sin cambiar código y el progreso se conserva al cambiar de idioma.
- [ ] **REQ-08 · Diagramas de memoria:** diagramas paso a paso de pila y montón en el capítulo 4. Se hacen con diagramas propios en Typst, un SVG por paso (decisión tras la prueba P1; Aquascope queda para una versión posterior). *Aceptación:* se avanza y retrocede por los pasos; la app no necesita nightly ni red para mostrarlos.

### Práctica
- [ ] **REQ-09 · Editor y consola:** editor de Rust con resaltado, botones Ejecutar y Reiniciar, y la salida real del compilador, de los tests y del programa.
- [ ] **REQ-10 · Ejecución local:** si hay una instalación de Rust, se usa (también fuera del `PATH` del sistema gráfico, p. ej. `~/.cargo/bin` o Homebrew), con límite de tiempo y botón para detener. *Aceptación:* un bucle infinito se detiene sin cerrar la app.
- [ ] **REQ-11 · Rust Playground:** sin Rust local, o si el alumno lo elige, se ejecuta en el Playground oficial. La app indica en todo momento dónde se está ejecutando. *Aceptación:* sin red ni Rust, explica cómo resolverlo y el resto del curso sigue funcionando.
- [ ] **REQ-12 · Ejercicios verificados:** cada ejercicio tiene enunciado, código inicial, pistas, solución y tests que deciden si está resuelto. *Aceptación:* en CI, la solución pasa los tests y el código inicial no, en cada idioma.
- [ ] **REQ-13 · Retos en lugar de test:** cuatro tipos: **predecir** (¿compila?, ¿qué imprime?), **señalar** (la línea que rechaza el compilador), **arreglar** (hasta que pasen los tests) y **explicar** (con sus palabras; responde el tutor, opcional). No hay preguntas tipo test. *Aceptación:* las respuestas de predecir y señalar se comprueban en CI contra el compilador.

### Progreso
- [ ] **REQ-14 · Progreso local:** se guardan capítulos visitados, ejercicios y retos resueltos y el último código escrito. Sin cuentas ni notas; se puede borrar. *Aceptación:* sobrevive a cerrar y actualizar la app.
- [ ] **REQ-15 · Navegación libre:** ningún contenido se bloquea. Cada capítulo indica qué conviene saber antes, solo como aviso.

### Tutor (ver también §3.1)
- [ ] **REQ-18 · Capítulos 6 a 25 en borrador:** el resto del temario del prototipo `curso_inicial/` (estructuras, enumeraciones, módulos, colecciones, errores, genéricos y rasgos, pruebas, proyecto `minigrep`, iteradores, Cargo, punteros inteligentes, concurrencia, asincronía, orientación a objetos, patrones, características avanzadas y servidor web) y tres propios del curso: aplicaciones de escritorio con Tauri (23), aplicaciones nativas, permisos y seguridad (24) y publicación en la Microsoft Store y otros canales (25), a partir de las guías de `dbv-specs-ops/docs` y de `docs/PUBLICACION.md`. Numeración: el capítulo 5 es la revisión de código de IA (REQ-17), así que el prototipo se desplaza una posición. *Aceptación:* cada capítulo existe como borrador con retos y ejercicios verificados con `rustc`; **no** forma parte de la v1 hasta que el autor lo revise (REQ-01).
- [ ] **REQ-17 · Revisar código de Rust escrito por una IA (capítulo 5):** el curso no se queda en saber escribir: enseña a revisar. Cubre qué garantiza el compilador y qué no, los atajos que hacen compilar (`unwrap`/`expect`, `clone`, `Rc<RefCell>`/`Arc<Mutex>`, `#[allow]`, desbordamientos), `unsafe` con `SAFETY:`, las herramientas (`clippy`, `forbid(unsafe_code)`, `miri`, `geiger`, `audit`/`deny`), una lista de revisión y cómo pedir mejor a la IA. *Aceptación:* retos y ejercicios verificados con `rustc`; el autor ha revisado y aprobado el capítulo. *Origen:* decisión del autor del 2026-12-21 (ampliación del alcance de la v1; ver `reflexiones.md`).
- [ ] **REQ-16 · Tutor por niveles:** el tutor recibe el texto fuente del capítulo, el código del alumno y la salida del compilador. Responde primero con una pista, después explica el error y solo da la solución si se la piden expresamente. *Aceptación:* se comprueba con las evals de §8.

### No funcionales
- [ ] **RNF-01 · Plataformas:** Windows (instalador y Microsoft Store), macOS y Linux, publicados en GitHub Releases.
- [ ] **RNF-02 · Sin conexión:** teoría, diagramas, retos de respuesta cerrada y progreso funcionan sin red; la ejecución, con Rust local.
- [ ] **RNF-03 · Accesibilidad WCAG 2.2 AA:** incluida la teoría en SVG, que debe tener alternativa textual para lectores de pantalla (generada del mismo `.typ`) y permitir agrandar el texto sin desplazamiento horizontal. Ver prueba previa P3.
- [ ] **RNF-04 · Privacidad:** sin telemetría. Antes del primer envío al Playground se avisa de que el código sale del equipo.
- [ ] **RNF-05 · Ejecución segura:** el código local se ejecuta con los permisos del usuario, sin aislamiento; por eso solo se ejecuta al pulsar Ejecutar, nunca automáticamente ni a petición de la IA. El código propuesto por la IA se revisa antes de aplicarlo. **v2 (REQ-22, REQ-23):** un programa que nombra `stdin` recibe solo las líneas que el alumno escribe (máx. 4 KB por línea y 64 KB por ejecución), con límite de inactividad de 60 s y tope de 10 min; un programa con crates se compila con `cargo` solo tras un aviso que nombra los crates, con nombres y versiones validados (nunca texto libre en `Cargo.toml`) y se ejecuta con el entorno vacío. El `build.rs` de un crate se ejecuta al compilar con el entorno de `cargo` (HOME, PATH): riesgo aceptado y avisado, no eliminado.

### 3.1. Subsistema de IA (`Desktop AI Assistant: Yes`)
Se adopta el catálogo de `docs/templates/AI_SPECIFICATIONS.template.md`, que ya trae la plantilla, con estas adaptaciones:
- [ ] **RNF-IA.1** Opcional y de carga perezosa: sin IA el curso funciona igual (salvo el reto «explicar»).
- [ ] **RNF-IA.2** Privacidad: confirmación antes del primer envío a la nube.
- [ ] **RNF-IA.3** Confinamiento: el espacio de trabajo es la carpeta de ejercicios del alumno.
- [ ] **RNF-IA.4** Claves solo en el llavero del sistema.
- [ ] **RF-IA-01** Asistente de conexión (local, clave de API, agentes).
- [ ] **RF-IA-02** Agentes por suscripción vía ACP, con permisos y punto de restauración.
- [ ] **RF-IA-03** Panel lateral; el contexto por defecto es el de REQ-16.
- [ ] **RF-IA-04** Los cambios al código del alumno se proponen como diff; la comprobación previa usa el compilador disponible.

## 🏗️ 4. Propuesta Técnica (Resumen)

App Tauri v2 sobre la plantilla actual, sin bundler. Un paso de construcción compila el contenido Typst a SVG y un manifiesto JSON. Ver `ARCHITECTURE.md` y `DESIGN.md`.

### Pruebas previas (antes de planificar la implementación completa)
- **P1 · Aquascope:** ✅ resuelta: se descarta para la v1 (ver `memory.md`).
- **P2 · `rustc` desde la app empaquetada:** MSIX (Microsoft Store) y app de macOS. Si la Store no lo permite, esa versión usa el Playground.
- **P3 · Teoría en SVG:** alternativa textual, ampliación del texto, tema oscuro y peso. Si no cumple RNF-03, se reabre SVG frente a HTML.
- **P4 · Playground:** ejecución de tests y manejo de errores. Su API no admite entrada por teclado y el repositorio no publica condiciones de uso para terceros.

## 🚫 5. Fuera de Alcance (v1)

- Apéndices y los capítulos de la v2 (ver REQ-18 para los borradores ya redactados).
- Contenido en inglés u otros idiomas.
- Versión web, cuentas y sincronización entre equipos: **descartadas también para la v2** (el curso es solo aplicación local). Certificados y notas pasan a la v2 (REQ-27).
- Preguntas tipo test y compatibilidad con `mdbook-quiz`.
- Entrada por teclado en programas ejecutados dentro de la app.
- Instalar Rust por el alumno desde la app.

## ⚠️ 6. Riesgos y Mitigación

- **El contenido es el mayor coste:** v1 limitada a cuatro capítulos, redactados y revisados uno a uno.
- **Juego de adivinanza:** usa entrada por teclado y el crate `rand`. Los ejercicios se plantean como funciones con tests y el juego interactivo se propone para hacerlo en la terminal del alumno. Los ejercicios de la v1 usan solo `std`, así que no necesitan `cargo` ni red.
- **Exportación y versiones:** Typst fijado a 0.15.1.
- **Playground** es un servicio ajeno sin garantía conocida: la ejecución local es independiente de él.
- **Seguridad:** ver RNF-05 (CWE-94). Los SVG se generan del contenido propio; aun así se cargan sin ejecutar scripts.

## ❓ 7. Preguntas Abiertas

Ninguna bloquea la planificación de las pruebas previas. Se confirman al validar este documento:
- [ ] [ASUNCIÓN] La interfaz mantiene ES y EN de la plantilla; solo el contenido es únicamente español.
- [ ] [ASUNCIÓN] Entre 3 y 5 ejercicios y entre 4 y 8 retos por capítulo.
- [ ] [ASUNCIÓN] La «nota del profe» (REQ-05) la redacta o dicta el autor; la IA no la inventa.

## 🧪 8. Evals del tutor

Conjunto de unos 10 casos (código erróneo de cada capítulo y su error):
- [ ] A la primera petición no entrega código que resuelva el ejercicio.
- [ ] La explicación cita el código de error correcto y no contradice al compilador.
- [ ] Responde en el idioma de la interfaz y no explica programación elemental.
- [ ] Nunca ejecuta código ni aplica cambios sin revisión.

## 🚀 9. Versión 2 (borrador de `/spec`)

> **Estado:** VALIDADO por el autor el 2026-12-21 (decisiones en §9.4). Se pasa a `/plan` y se ejecutan las olas A, B y C; la ola D (REQ-27) queda en pausa.
> **Alcance pedido:** capítulos 6 a 25 publicables, entrada por teclado, instalar Rust desde la app, inglés y otros idiomas, apéndices y glosario, certificados y notas, firma e instalación reales. **Decisión del autor (2026-12-21): la v2 es solo aplicación local; se descartan la versión web, las cuentas y la sincronización.** Es mucho para una sola entrega: se propone en **olas** (§9.3).

**Objetivo (éxito de la v2):** un alumno de habla hispana o inglesa puede seguir el curso completo (capítulos 1 a 25 más apéndices) en la app de escritorio, ejecutando también los programas que leen del teclado, y obtener un justificante de lo que ha completado; y el autor puede publicar cada capítulo solo cuando lo ha revisado.

### 9.1. Requisitos

#### Contenido
- [ ] **REQ-19 · Capítulos publicables:** cada capítulo del 6 al 25 pasa de borrador a publicado solo cuando el autor lo aprueba. El manifiesto lleva un estado por capítulo (`borrador` / `revisado` / `publicado`) y la versión de publicación **no muestra los borradores**. Cierra REQ-18. *Estado (2026-12-21): implementado (`curso/estado.json`, `npm run curso:publicacion`, `npm run revisar`); todos los capítulos siguen en `borrador` hasta que el autor los revise.* *Aceptación:* (1) con la opción de publicación, un capítulo en `borrador` no aparece en la portada, el índice ni la navegación; (2) un capítulo pasa a `revisado` solo con sus `#nota-profe`, sus fuentes contrastadas (`docs/FUENTES-IA-RUST.md` sin filas por verificar) y las referencias cruzadas comprobadas por un script; (3) `npm run verificar` en verde.
- [ ] **REQ-20 · Apéndices y glosario buscable:** los apéndices del prototipo (`curso_inicial/capitulos/apendices.typ` y `referencias.typ`) como piezas del curso, y un glosario con búsqueda que enlaza al capítulo donde se define cada término. *Estado: implementado (apéndices A–F y 48 términos; buscador en el índice).* *Aceptación:* escribir «borrow» o «préstamo» encuentra el término en ambos idiomas; el glosario se construye del mismo `.typ`, no a mano.
- [x] **REQ-21 · Más idiomas (hecho, traducción sin revisar por el autor):** contenido completo en inglés (el español sigue siendo la fuente), con la misma verificación con `rustc` que el español, y el mecanismo de REQ-07 listo para un tercer idioma. Los identificadores de capítulo, ejercicio y reto son comunes. **Decisión:** traducción por IA, marcada `traducido-por-ia` en cada capítulo hasta que el autor la revise (`revisado`). *Aceptación:* un capítulo cambia de idioma conservando posición y progreso; `npm run verificar` pasa en ambos idiomas; ninguna cifra de las fuentes difiere entre idiomas.

#### Práctica
- [ ] **REQ-22 · Entrada por teclado en programas:** la consola admite entrada estándar cuando el programa la pide (ejemplos de `read_line`: juego de adivinanza, `minigrep` con argumentos simulados). Con ejecución local por tubería; el Playground no admite entrada y la app lo indica. Conserva el límite de tiempo, el botón Detener y la regla de RNF-05. *Estado: implementado y probado con `rustc` y tests; el juego completo (ja-c5, con `rand`) se comprueba con `npm run verificar -- --crates`; sin probar en una ventana real de Tauri.* *Aceptación:* el juego del capítulo 2 se juega entero dentro de la app con Rust local; con el Playground, la app explica que ese ejemplo necesita ejecución local.
- [ ] **REQ-23 · Proyectos con dependencias (opcional):** ejecutar con `cargo` ejemplos que usan crates (`rand`), con red y solo tras un aviso explícito de que se descargará código de crates.io. **Decisión: se admiten crates** (vía `cargo`). *Estado: implementado; `rand 0.10` compilado y ejecutado con `cargo` (verificar `--crates`).* *Aceptación:* el aviso aparece antes de la primera descarga y nombra el crate; sin red, la app lo dice y el resto sigue funcionando. 
- [ ] **REQ-24 · Instalar Rust desde la app:** asistente que detecta qué falta y **guía** (decisión del autor: no instala) a la instalación oficial con `rustup`: abre la página oficial y explica los pasos. *Estado: implementado como guía (Herramientas → Cómo instalar Rust…).* *Aceptación:* nunca descarga ni ejecuta nada sin confirmación explícita del alumno, que ve la dirección y el comando exactos; usa solo la fuente oficial; no pide permisos de administrador; muestra cómo desinstalar. 

#### Plataforma
- ~~**REQ-25 · Versión web**~~ — **DESCARTADO** el 2026-12-21 por decisión del autor: el curso es solo aplicación local. El ID no se reutiliza.
- ~~**REQ-26 · Cuentas y sincronización**~~ — **DESCARTADO** el 2026-12-21 (mismo motivo). El progreso sigue siendo local (REQ-14); no hay servidor.
- [ ] **REQ-27 · Certificados y notas (EN PAUSA por decisión del autor, 2026-12-21; no se implementa en esta versión):** una nota por capítulo y global calculada a partir de los retos y ejercicios resueltos, y un certificado de finalización que el alumno genera él mismo, en local (PDF hecho con Typst). *Aceptación:* el certificado dice explícitamente qué es y qué no (no acredita identidad ni evita copias); la nota se calcula con una regla escrita, no opaca. *(Si se necesita valor verificable, hay que decidir cómo: §9.4.)*

#### Distribución
- [ ] **REQ-28 · Publicación real:** **macOS por Homebrew** (cask, sin notarización de Apple; se mantiene el aviso `xattr -cr`), **Windows por Microsoft Store (MSIX)**, `.deb` y AppImage como están, actualizador con las claves fuera del repositorio. Lo que no se pueda probar desde macOS (MSIX instalado, Store) se entrega como configuración y lista de comprobación y figura «sin comprobar». *Estado: scripts, plantillas y workflow hechos y con tests; Homebrew y MSIX SIN COMPROBAR en equipos reales.* *Aceptación:* cada canal lleva su lista de comprobación de `docs/PUBLICACION.md` completa, y lo que no se probó figura como «sin comprobar».
- [x] **REQ-29 · La IA actúa sobre la app (servidor MCP propio) — hecho, sin probar con un agente real:** el agente del panel de IA recibe un servidor MCP de la app (mismo patrón que `dbv-typst-editor`: el propio ejecutable con `--mcp`, por stdio, y un canal local con testigo aleatorio hacia la ventana; sin puerto de red). Herramientas de la v1: **navegar** (`listar_capitulos`, `buscar_en_curso`, `abrir_capitulo`, `abrir_glosario`, `abrir_ejercicio`, `abrir_reto`); **editor** (`mostrar_en_editor(titulo, codigo)`, `preparar_ejecucion` y `estado_editor`); **comprobar** (`compilar` y `revisar_con_clippy`, sin ejecutar el programa); **seguimiento** (`mi_progreso`, solo lectura) y `capitulo_abierto`. *Decisión del autor (2026-12-21):* ninguna herramienta ejecuta código; `preparar_ejecucion` deja el programa en el editor listo y **solo el alumno** pulsa «Ejecutar». *Seguridad:* (1) el código que llega de la IA se marca «propuesto por la IA, revísalo antes de ejecutar» y, si usa archivos, red, procesos o `unsafe`, pide confirmación antes de la primera ejecución (es un aviso, no un aislamiento: RNF-05 sigue igual); (2) `compilar` y `revisar_con_clippy` van en solo comprobación (`--emit=metadata`), en un directorio temporal vacío, con entorno limpio, tiempo y salida acotados, y rechazan `include!`, `include_str!`, `include_bytes!`, `env!`, `option_env!` y `#[path]`; (3) las herramientas no reciben rutas, solo texto con tope de tamaño e ids validados contra el índice; (4) si el editor tiene cambios del alumno, sustituirlos pide confirmación. *Aceptación:* pidiendo «muéstrame el tema de ownership» se abre ese capítulo; pidiendo «un programa que escriba los 10 primeros primos», el agente comprueba que compila y lo deja en el editor; el agente no puede ejecutar, guardar ni leer ficheros; sin ventana abierta las herramientas lo dicen; el tutor deja de rechazar ejemplos ajenos al curso, pero sigue sin dar la solución de un ejercicio sin que se pida (REQ-16). *Alcance:* solo agentes con soporte MCP; con API directa no está disponible y la app lo indica. *Deuda técnica anotada:* un aislamiento real del código (`sandbox-exec` en macOS, AppContainer en Windows). *Origen:* petición del autor, 2026-12-21.
- [ ] **REQ-30 · Aislamiento real del código que se ejecuta (pendiente de diseño):** ejecutar el programa del alumno, y sobre todo el que propone la IA, dentro de un sandbox del sistema operativo: sin red, escribiendo solo en su carpeta temporal y sin leer fuera de ella. macOS: `sandbox-exec` con un perfil propio (obsoleto pero funcional; evaluar la alternativa vigente antes de decidir). Windows: AppContainer o un objeto Job con límites. Linux: `bwrap` o Landlock si hay. *Por decidir con el autor:* si es opcional o obligatorio, qué hace el curso en un sistema donde no se pueda (avisar y seguir como hoy), y cómo afecta al REQ-23 (crates con red) y al REQ-22 (entrada). *Origen:* petición del autor, 2026-12-21, tras REQ-29. Cambia RNF-05.
- [ ] **REQ-31 · Temas nuevos para una versión futura (después de publicar la v1):** tras revisar el índice del curso *Comprehensive Rust* de Google (2026-12-21, commit `1d2c86a`, solo como lista de temas), se detectaron huecos. Se desarrollan **desde cero**, con ejemplos, retos y estructura propios, apoyándose en los manuales oficiales (The Rust Book, biblioteca estándar, Rust Reference, Rustonomicon), que se citan como fuentes. No se reutiliza texto, código ni estructura del curso de Google; se cita solo como inspiración temática en «Fuentes». Temas, por orden: (1) `Send`/`Sync`, hilos con ámbito y canales acotados (capítulo 17); (2) UB invisible, límites de Miri, `unsafe` frente a *unsound* y comentarios `SAFETY:` con evidencia (capítulo 5 y 21); (3) `thiserror` y `anyhow` (capítulo 10); (4) errores típicos de async: bloqueo del ejecutor, cancelación, `select!` (capítulo 18); (5) capítulo nuevo de Rust idiomático: typestate, RAII, newtype con invariantes, extension traits, convenciones de nombres, enum frente a `dyn`. Fuera de alcance: Android, Chromium, bare-metal y macros avanzadas. *Aceptación:* cada tema con retos verificados con `rustc`; el autor lo revisa. *Origen:* decisión del autor del 2026-12-21; **no entra en la v1**.

### 9.2. Cambios a requisitos existentes
- **RNF-04 (Privacidad):** no cambia. Sin telemetría, sin cuentas y sin servidor propio; lo único que sale del equipo es lo que ya está avisado (Playground, IA en la nube con clave propia y, si se acepta, `crates.io` o `rustup` con confirmación previa).
- **REQ-14 (Progreso local):** sin cambios.
- **REQ-07:** deja de ser «preparado» y pasa a ser cumplido por REQ-21.
- **«Fuera de alcance» (§5):** se reduce al resto: entrada por teclado y los demás puntos pasan a la v2.
- **RNF-03 (Accesibilidad):** hay que repetir la comprobación con lector de pantalla (hoy sin comprobar) en las tres plataformas.

### 9.3. Propuesta de olas (para decidir el orden)

| Ola | Contiene | Por qué en este orden |
|---|---|---|
| **A · Fiabilidad y contenido** | REQ-19, REQ-20, REQ-28 | Sin esto, nada de lo demás se puede publicar con garantías. Es trabajo tuyo (revisión) más pruebas en entornos reales. |
| **B · Práctica real** | REQ-22, REQ-24 (y REQ-23 si se decide) | Cambia lo que el alumno puede ejecutar. Toca RNF-05 (ejecución segura): requiere revisión de seguridad. |
| **C · Alcance** | REQ-21 | Es mucho texto; conviene hacerlo cuando el español esté revisado, para no traducir lo que luego cambie. |
| **D · Certificados** | REQ-27 | **En pausa** (decisión del autor). |

### 9.4. Decisiones del autor (2026-12-21)
- [x] **Olas:** se aprueba el orden A, B, C; se ejecutan seguidas, con un commit entre olas. Nunca se hace push.
- [x] **Instalar Rust (REQ-24):** solo guiar.
- [x] **Dependencias (REQ-23):** se admiten crates con `cargo`, con aviso previo a la primera descarga.
- [x] **Certificados (REQ-27):** en pausa (ola D no se hace).
- [x] **Distribución (REQ-28):** macOS con Homebrew; Windows con Microsoft Store. Sin cuenta de Apple ni certificado de firma de Windows por ahora.
- [x] **Inglés (REQ-21):** traducción por IA, marcada `traducido-por-ia`.
- [ ] **Apéndices (REQ-20):** se parte de lo que hay en `curso_inicial/`; el autor decidirá si añade más en la revisión.

### 9.5. Riesgos conocidos de la v2
- **Alcance:** son seis líneas grandes tras descartar la web; la v1 aún no está validada por el autor. Riesgo de construir sobre borradores.
- **Seguridad de la ejecución (REQ-22, REQ-24):** conectar una entrada y descargar herramientas amplía la superficie de ataque; hay que repetir la revisión de RNF-05 y el análisis de cadena de suministro.
- **Traducción:** las cifras y las afirmaciones de las fuentes deben ser idénticas en ambos idiomas; hay que automatizar esa comprobación.
- **Dependencia de terceros:** el Playground sigue siendo un servicio ajeno sin garantía conocida de condiciones de uso para terceros (prueba P4); sin Rust local es el único ejecutor.

## 🦀 10. Versión 0.1.0 (borrador de `/spec`, 2026-12-22)

> **Estado:** VALIDADO por el autor el 2026-12-22 (decisiones en §10.4). Recoge lo que pidió tras probar la app en Windows: siete mejoras de práctica y los personajes **Rust** (el Profesor Rust) y **Baby Rust**.

### 10.1. Requisitos de práctica

- [ ] **REQ-32 · Errores del compilador que se pueden pulsar:** en la consola, cada código de error de `rustc` (`E0382`…) es un enlace. Al pulsarlo se abre un panel con la explicación oficial (`rustc --explain`, sin red; con el Playground o sin Rust, un texto que dice cómo verla) y, si el curso trata ese error, el capítulo y los retos donde se explica (índice generado al construir el curso a partir de los códigos que citan la teoría y los retos). *Aceptación:* un error E0382 en un ejercicio del capítulo 4 lleva a su explicación y al apartado de *ownership*; sin Rust local, el enlace no falla.
- [ ] **REQ-33 · Clippy al aprobar un ejercicio:** cuando pasan los tests, la app ofrece «¿Lo vemos más idiomático?» y muestra las sugerencias de `clippy` (misma comprobación aislada que la herramienta `revisar_con_clippy` de REQ-29: `--emit=metadata`, carpeta temporal vacía, sin ejecutar nada). Es opcional y no cambia el estado de «resuelto». *Aceptación:* un ejercicio resuelto con un `for i in 0..v.len()` muestra la sugerencia de clippy; sin clippy instalado, la app lo dice y explica cómo instalarlo (`rustup component add clippy`).
- [ ] **REQ-34 · Comparar con la solución:** con un ejercicio resuelto (o tras pedir la solución), vista en paralelo del código del alumno y la solución del curso, con las diferencias marcadas; se reutiliza el diff del panel de IA. *Aceptación:* las diferencias se distinguen sin depender del color (marca y texto), y se puede volver al editor sin perder el código.
- [ ] **REQ-35 · Exportar e importar el progreso:** el progreso de REQ-14 (y las preferencias de REQ-38 y REQ-39) se guarda en un fichero `.json` elegido por el alumno y se recupera desde él. La importación valida el formato y la versión, y pregunta si sustituye o combina con el progreso actual. *Aceptación:* exportar en un equipo e importar en otro deja el mismo estado; un fichero ajeno o dañado se rechaza con un mensaje claro, sin tocar nada.
- [ ] **REQ-36 · Repaso de lo fallado:** los retos que el alumno falla vuelven a la sección «Repasar» de la portada pasados unos días (intervalos crecientes, [ASUNCIÓN: 1, 3, 7 y 14 días]; un acierto en el repaso alarga el intervalo y un fallo lo reinicia). No es una nota (REQ-14 y REQ-27 siguen igual) y se puede vaciar. *Aceptación:* un reto fallado hoy aparece en «Repasar» dentro de un día (comprobado con un reloj simulado en los tests) y desaparece tras acertarlo las veces previstas.
- [ ] **REQ-37 · Ejercicios extra de la IA, comprobados:** nueva herramienta MCP `proponer_ejercicio(titulo, enunciado, inicial, solucion, tests)`. La app lo comprueba **sin ejecutar nada** (decisión del autor, §10.4): la solución y el código inicial deben compilar con sus tests (`rustc --test --emit=metadata`, mismo aislamiento que REQ-29), y los tests se ejecutan solo cuando el alumno pulsa «Ejecutar» sobre la solución o su código. Si no compila, devuelve al agente el motivo y la salida del compilador. El ejercicio se marca «propuesto por la IA», no cuenta en el progreso del curso y se guarda en una lista propia que se puede borrar. Mismas defensas que REQ-29 (texto con tope de tamaño, sin rutas, confirmación si sustituye código del alumno). Si al ejecutarlo la solución no pasa sus tests, la app lo dice y lo marca como defectuoso. *Aceptación:* pidiendo «dame otro ejercicio como este», el agente propone uno que la app comprueba y abre; uno que no compila no llega al alumno; ninguna herramienta ejecuta código.

### 10.2. «Vengo de…» (comparaciones con otros lenguajes)

- [ ] **REQ-38 · Comparaciones con pestañas:** nuevo bloque de Typst, `#comparacion(...)`, que corta la teoría igual que los retos y se muestra como componente: a la izquierda el código de Rust, fijo; a la derecha una pestaña por lenguaje (**Python, JavaScript/TypeScript, C#, Java y C++**), y debajo, una frase con la trampa («en Python, `w` y `v` son la misma lista; en Rust, `v` ya no vale»). La pestaña marcada al abrir es el lenguaje de origen del alumno, que se elige en la bienvenida y se cambia en Preferencias. Un bloque puede no traer todos los lenguajes; si falta el del alumno, se marca el primero que haya.
  - *Fuentes:* la documentación oficial de cada lenguaje (docs.python.org, MDN y ECMAScript, Microsoft Learn, la documentación de Java de Oracle y la especificación del lenguaje Java, cppreference) y las del curso para Rust; textos y ejemplos escritos desde cero, citadas en `referencias.typ`.
  - *Comprobación:* cada ejemplo lleva su salida esperada; `npm run verificar` lo ejecuta con `python`, `node`, `dotnet`, `java` o `g++` si están instalados (si no, lo dice y lo omite) y el CI los instala para comprobarlos todos.
  - *Accesibilidad:* pestañas con el patrón de ARIA (flechas del teclado, `aria-selected`), y la trampa en texto, no solo en el código.
  - *Alcance:* todos los capítulos, en español y en inglés (traducción por IA, marcada como REQ-21).
  - *Aceptación:* todos los capítulos traen al menos una comparación por apartado donde Rust choca con otros lenguajes (ownership, préstamos, mutabilidad, errores, nulos…); con «Vengo de C#» elegido, todas abren en C#; los ejemplos pasan la comprobación.

### 10.3. Personajes: Rust y Baby Rust

- [ ] **REQ-39 · Los personajes en la app (3D en directo):** **Rust**, el profe, llamado **«Profesor Rust»** cuando pueda confundirse con el lenguaje (droide de chatarrería sarcástico y gruñón por fuera, bueno por dentro; personalidad adaptada de Holo-Companion sin lo del marco ni el concurso), y **Baby Rust**, su hijo pequeño, pícaro y un poco malvado (se ríe de los fallos del alumno y presume de programar Rust mejor que él y que su padre, siempre en broma y sin insultos), aparecen abajo a la izquierda del panel de contenido, dibujados con three.js, y reaccionan a lo que pasa:
  - Bienvenida y despedida: saludan. Tests superados: saltan o aplauden. Error del compilador: se dan un golpe en la cabeza o se asustan, con humor y sin culpar al alumno. Capítulo terminado: bailan. Sobre un error pulsable (REQ-32): Rust se ríe. En reposo: animación de espera, con algún gesto de vez en cuando.
  - *Dos bocadillos y variedad (decisión del autor, 2026-12-22):* cada personaje habla en su propio bocadillo, colocado para no chocar con el del otro; cuando hablan los dos, el segundo espera a que se lea el primero. Al fallar un reto, el Profesor Rust anima y Baby Rust se ríe (gesto de risa) y se mete con el alumno. Cada evento tiene, por personaje, una lista de gestos y una lista de frases en español y en inglés (`src/personajes/guion.js`), y no se repite una frase ni un gesto hasta haber usado otros. El Profesor Rust es justo y nunca humilla.
  - *Material:* Baby Rust con esqueleto v3.0 de Tripo y 35 animaciones; Rust con su esqueleto y sus 11 animaciones. Comparten nombres de huesos, así que se pueden intercambiar clips. Los GLB originales no entran en git: un script los prepara (texturas a 1024 px, clips en un solo fichero, corrección de la deriva del hueso Hip) y en el repositorio queda solo el resultado.
  - *Rendimiento:* solo dibuja cuando hay animación, se para con la ventana oculta y no carga three.js hasta que hace falta (como el editor).
  - *Preferencias:* empiezan animados, y el alumno elige en Preferencias si los mantiene animados, fijos (una imagen por reacción) u ocultos; también se pueden ocultar desde la propia esquina. Única excepción: si el sistema pide reducir movimiento (`prefers-reduced-motion`), empiezan fijos. Con la ventana estrecha (menos de 760 px, o ampliada al 400 %) no se muestran, para no tapar el texto (WCAG 1.4.10).
  - *Accesibilidad:* los personajes son decoración (`aria-hidden`); lo que dicen sale en un bocadillo de texto que se anuncia con una región `aria-live` educada, y nunca es la única forma de recibir un resultado (REQ-13 sigue mostrando correcto/incorrecto con icono y texto).
  - *Sin WebGL:* se muestran las imágenes fijas.
  - *Aceptación:* resolver un ejercicio hace que salten; un error del compilador, que reaccionen; con «ocultos» no se carga three.js; con WebGL desactivado se ven las imágenes fijas; el consumo en reposo no pasa del [ASUNCIÓN: 2 % de CPU] en un portátil medio.
- [ ] **REQ-40 · Diálogos en la teoría:** nuevo bloque de Typst, `#dialogo(...)`, con turnos de Rust y Baby Rust (Baby pregunta lo que pensaría el alumno, a menudo desde «Vengo de…»: «en Python yo hacía…»; Rust responde con su humor seco). En la teoría sale como viñeta en SVG con la pose fija de cada uno, también en la alternativa textual. La «nota del profe» (REQ-05) pasa a llevar la cara de Rust. Cuando no está claro de quién se habla, el padre aparece como «Profesor Rust». *Redacción:* la IA escribe borradores con la personalidad de cada uno y el autor los revisa y aprueba, como los capítulos (REQ-19); la «nota del profe» la sigue escribiendo el autor. *Alcance:* todos los capítulos, en español y en inglés (traducción por IA). *Aceptación:* cada capítulo tiene al menos un diálogo; el texto es legible sin las imágenes; ningún diálogo contradice la teoría.
- [ ] **REQ-41 · Baby Rust como logo:** el icono de la app, los mosaicos de la Microsoft Store y la portada usan a Baby Rust, renderizado con el mismo three.js a 1024 px con fondo transparente; `npm run tauri icon` genera el resto de tamaños. Para 16 y 32 px, un recorte de la cabeza con el ojo. *Aceptación:* el icono se reconoce en la barra de tareas de Windows a 16 px y en el menú Inicio; los mosaicos cumplen los tamaños de la Store (`docs/PUBLICACION.md`).
- [ ] **REQ-42 · El tutor habla como el Profesor Rust:** el tutor de IA (REQ-16) adopta la personalidad de Rust (humor seco, quejas de sus articulaciones oxidadas, bueno en el fondo) sin que el humor tape la pista ni cambie los niveles de ayuda. Las evals de §8 añaden un caso de tono: nunca ridiculiza al alumno. *Aceptación:* las evals del tutor siguen pasando y el caso de tono también.
- [ ] **REQ-43 · La IA conoce a los personajes y los mueve:** dos herramientas MCP más (REQ-29). `conocer_personajes` devuelve quiénes son, su personalidad, sus animaciones, el modo (animados, fijos u ocultos) y los eventos a los que ya reaccionan solos. `animar_personaje` hace que uno de los dos (`rust` o `baby`) haga una de sus animaciones y, si se quiere, diga una frase (máximo 240 caracteres) en su bocadillo. La app valida el personaje y la animación, pone la frase como texto (nunca HTML), no hace nada si están ocultos y en modo fijos solo muestra la frase. El tutor (REQ-42) sabe quién es Baby Rust y cuándo usar estas herramientas, con mesura. *Aceptación:* una animación que no existe se rechaza con motivo; con los personajes ocultos no aparecen; los tests de paridad del catálogo MCP pasan.
- [ ] **REQ-44 · Menús de macOS en la barra del sistema:** en macOS, «Herramientas» y «Preferencias» no se ven dentro de la ventana: van en la barra de menús, con «Acerca de», «Ajustes… ⌘,», Edición y Ventana. El DOM sigue siendo la única fuente (`NATIVE_DESKTOP_APPS.md` §6 punto 10). Windows y Linux no cambian. *Aceptación:* en un Mac cada opción de la cabecera está en la barra y hace lo mismo, las marcas coinciden con el estado y ⌘C/⌘V funcionan en el editor.
- [ ] **RNF-06 · Personajes bajo MIT:** los modelos y animaciones de Rust y Baby Rust los generó el autor con Tripo (plan Pro, que le da la propiedad de lo generado) y se publican bajo la **misma licencia MIT** que el código (decisión del autor). Se citan como hechos con Tripo en `referencias.typ`, en «Fuentes» del README y en `THIRD-PARTY-NOTICES.md`.

### 10.4. Decisiones del autor (2026-12-22)
- [x] **Ejercicios de la IA (REQ-37):** la app no ejecuta el código de la IA para comprobarlo; solo comprueba que compila, y los tests se ejecutan cuando el alumno pulsa «Ejecutar».
- [x] **Licencia de los personajes:** MIT, como el código (RNF-06).
- [x] **Diálogos:** borradores de la IA revisados y aprobados por el autor.
- [x] **Tutor:** habla con la personalidad del Profesor Rust (REQ-42).
- [x] **Baby Rust pícaro:** se mete con el alumno cuando falla, en su propio bocadillo; el Profesor Rust nunca humilla. La IA puede invocar sus animaciones (REQ-43).
- [x] **Nombre:** «Profesor Rust» cuando haya duda con el lenguaje.
- [x] **Rust con el esqueleto v3.0 de Tripo** (dedos, ojos y las mismas animaciones que Baby Rust).
- [x] **Alcance:** comparaciones y diálogos en todos los capítulos, en español y en inglés traducido por IA.
- [x] **Personajes:** empiezan animados; el alumno decide si los mantiene, los deja fijos o los oculta.

### 10.5. Fuera de alcance de la 0.1.0
- Voz y sincronización de labios (Holo-Companion las tiene con Piper, pero aquí añadirían cientos de MB).
- Personajes en el tutor que hablen sin texto.
- Comparaciones con Go, Kotlin, Swift u otros lenguajes (el bloque admite añadirlos después sin cambiar código).

### 10.6. Riesgos
- **Contenido otra vez:** comparaciones y diálogos en los 28 capítulos y dos idiomas son mucho texto que revisar; conviene hacerlos por tandas de capítulos y que el autor apruebe cada tanda.
- **Rendimiento del 3D** en equipos modestos y en WebView2/WKWebView/WebKitGTK: medir antes de cerrar REQ-39 y tener el modo «fijos».
- **Peso de la app:** three.js (~600 KB) y los personajes (~4 MB con texturas a 1024 px); se cargan solo si hacen falta.
- **Comparaciones incorrectas** sobre otros lenguajes: por eso se ejecutan sus ejemplos (REQ-38).
- **Tono:** el humor de Rust no debe ridiculizar al alumno; los diálogos pasan por el autor.

---
**Instrucción para la IA:** No pases a la fase `/plan` hasta que el autor haya validado este documento.
