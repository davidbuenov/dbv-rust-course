# 📋 Especificaciones: Curso de Rust

> **Fase:** `/spec` (Especificación)
> **Estado:** Validado
> **Última Revisión:** 2026-12-20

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
- [ ] **RNF-05 · Ejecución segura:** el código local se ejecuta con los permisos del usuario, sin aislamiento; por eso solo se ejecuta al pulsar Ejecutar, nunca automáticamente ni a petición de la IA. El código propuesto por la IA se revisa antes de aplicarlo.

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
- Versión web, cuentas, sincronización entre equipos, certificados y notas.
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

---
**Instrucción para la IA:** No pases a la fase `/plan` hasta que el autor haya validado este documento.
