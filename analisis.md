# Análisis del proyecto: Curso Completo de Rust en Español

Documento vivo para registrar el análisis, las referencias, los hallazgos técnicos y las decisiones de arquitectura del proyecto `CursoRust` antes de definir el formato definitivo (libro web interactivo, aplicación web de ejercicios o documento estático).

---

## 1. Resumen de la conversación hasta ahora

1. **Objetivo inicial:** crear un curso completo de Rust en español dentro de `CursoRust/`, tomando lo mejor de:
   - *The Rust Programming Language* (libro oficial, actualmente en **Rust 1.98.0 / Edition 2024**): https://doc.rust-lang.org/book/
   - *The Rust Programming Language: Experimental Edition* (Brown University): https://rust-book.cs.brown.edu/
   - Repositorio fuente de Brown: https://github.com/cognitive-engineering-lab/rust-book
   - Incluir un apartado específico documentando todas las fuentes utilizadas.
2. **Primera iteración (prototipo en Typst):** se generó una estructura modular en Typst (`curso-rust.typ`, `estilos.typ` y 21 capítulos + apéndices + referencias) como manual condensado en español.
3. **Observaciones clave tras revisarlo:**
   - El prototipo actual en Typst es una síntesis condensada (~2–4 páginas por capítulo), no una traducción/adaptación completa en profundidad de los originales.
   - Se detectaron detalles a pulir si se siguiera en profundidad (p. ej., versión `Rust 1.98.0` en lugar de `1.85+`, explicación más pausada de conceptos como el `!` de las macros en el Cap. 1, y fidelidad de ejemplos).
   - **Punto de inflexión:** lo que realmente aporta mayor valor didáctico de las referencias analizadas es la **interactividad real en navegador**, que un PDF estático no puede ofrecer de forma nativa:
     1. **Visualizaciones interactivas de Aquascope** (Brown University): diagramas de *Stack/Heap* paso a paso (`L1`, `L2`, `L3`, `L4`), flechas de punteros y *slices*, punteros invalidados (`⦻`), variables liberadas y trazador interactivo de permisos `R / W / O / F`.
     2. **Ejercicios interactivos con compilador real de Rust** (estilo plataforma a pantalla partida): enunciado, firmas con `todo!()`, ejemplos y pistas a la izquierda; editor de código + botón **Ejecutar** + consola con la salida real de `rustc` a la derecha.
4. **Decisión actual:** pausar la generación de más versiones estáticas en Typst y analizar a fondo si conviene plantear el curso como un **libro/aplicación web interactiva** (y cómo integrar Aquascope + quizzes + compilador de Rust).

---

## 2. Cómo funciona realmente el stack de Brown University y Aquascope

Tras inspeccionar los repositorios oficiales (`cognitive-engineering-lab/rust-book` y `cognitive-engineering-lab/aquascope`), esta es su arquitectura real:

### 2.1. Motor base: `mdBook` (generador estático de HTML/JS/CSS)
El libro de Brown (`book.toml`) está construido sobre **mdBook** (`edition = "2024"`) con tres piezas clave:
- **`[preprocessor.aquascope]`** (`mdbook-aquascope` + `cargo-aquascope`)
- **`[preprocessor.quiz]`** (`mdbook-quiz`, que lee archivos `quizzes/*.toml`)
- **Extensiones JS/CSS** y el soporte nativo de mdBook para bloques editables con **Rust Playground**.

### 2.2. Cómo funciona Aquascope (`https://github.com/cognitive-engineering-lab/aquascope`)
Un detalle técnico muy importante: **Aquascope NO necesita un servidor con `rustc` en producción para mostrar los diagramas.**

1. **En tiempo de compilación del libro (en tu máquina o en CI/GitHub Actions):**
   - `cargo-aquascope` utiliza una toolchain `nightly` fijada (por ejemplo `nightly-2024-12-15` con componentes `rust-src`, `rustc-dev`, `llvm-tools-preview` y `miri`).
   - Ejecuta el analizador interno de `rustc` (permisos del *borrow checker*) y el intérprete **Miri** (traza real de memoria Stack/Heap) sobre cada bloque ```` ```aquascope,interpreter ```` o ```` ```aquascope,permissions ```` del Markdown.
   - Guarda el resultado precalculado como datos embebidos en el HTML.
2. **En el navegador del alumno (100 % estático):**
   - El cliente JS/React de Aquascope renderiza los diagramas SVG/HTML interactivos (paso a paso, botón de vista detallada de `len`/`cap`, hover sobre permisos, etc.) sin requerir backend.

> **Implicación práctica:** podemos generar diagramas **Aquascope reales** (compilados y verificados con `rustc` y `Miri`) y publicarlos como una web estática gratuita (GitHub Pages, Cloudflare Pages, Vercel o en local).
>
> **Matiz a tener en cuenta:** Aquascope es software de investigación y depende de una versión concreta de Rust `nightly` (`rustc-dev` cambia entre versiones). Requiere tener esa toolchain concreta instalada en la máquina donde se construye el libro (o en un contenedor Docker / GitHub Action reproducible).

---

## 3. Cómo funciona la parte de ejercicios con compilador real (pantalla partida)

El segundo referente analizado es una interfaz a dos paneles:
- **Panel izquierdo:** explicación del ejercicio, funciones a implementar (`todo!()`), ejemplos esperados, pistas y navegación (*Anterior / Siguiente*).
- **Panel derecho superior:** editor de código con resaltado de Rust y numeración de líneas (p. ej. Monaco Editor o CodeMirror 6).
- **Panel derecho inferior:** barra con **Reiniciar** y **Ejecutar**, más consola **Output** que muestra los errores reales y coloreados de `rustc` (p. ej. `error[E0425]`, sugerencias `help:`, `warning:`) y el resultado de los tests.

### Opciones para ejecutar el código Rust desde el navegador

| Enfoque | Cómo compila Rust | Pros | Contras |
| :--- | :--- | :--- | :--- |
| **1. API pública de Rust Playground** (`https://play.rust-lang.org/execute`) | Envía el código por HTTPS al playground oficial (soporta `edition = "2024"`, `cargo test`, top 100 crates). | **Cero servidor propio**, coste 0 €, funciona en hosting estático, seguro (sandbox oficial). | Requiere conexión a internet y depende de los límites de uso del Playground oficial. |
| **2. Backend local / propio** (servidor pequeño en Rust + `cargo`/`rustc` o Docker sandbox) | Compila y ejecuta en tu máquina local o en un servidor propio aislado. | Funciona **sin internet** en local, muy rápido, permite crates personalizados y tests ocultos. | Si se publica abierto a internet, exige aislamiento estricto de seguridad (contenedores/sandbox). |
| **3. Modo híbrido (recomendado si es app web)** | Usa `rustc` local cuando se ejecuta en tu ordenador y hace fallback a Rust Playground API cuando se publica en web estática. | Lo mejor de ambos mundos: cero infraestructura en producción y máxima velocidad en local. | Un poco más de lógica en el cliente. |

---

## 4. Comparativa de arquitecturas posibles para el curso

| Arquitectura | Qué incluye | Ventajas | Inconvenientes |
| :--- | :--- | :--- | :--- |
| **Opción 1: Fork / Libro en `mdBook` (estilo Brown en español)** | `mdBook` + `mdbook-aquascope` (diagramas reales) + `mdbook-quiz` (quizzes reales traducidos) + playground integrado + sección/widget de ejercicios. | Aprovecha **100 % las herramientas oficiales** de TRPL y Brown; mantenimiento sencillo; contenido en Markdown puro; se publica como web estática. | El layout por defecto de `mdBook` es de una columna (habría que añadir una vista/página dedicada a pantalla partida para los ejercicios tipo Captura 2). |
| **Opción 2: Aplicación web propia a medida** (p. ej. React/Vite o Astro + Monaco Editor) | Experiencia unificada tipo plataforma moderna: teoría + quizzes interactivos + **Aquascope embebido** + **ejercicios a pantalla partida** con compilador real y seguimiento de progreso. | Experiencia de usuario superior y 100 % controlada; integración nativa del modo pantalla partida (Captura 2); fácil añadir modo claro/oscuro, progreso del alumno, pistas desplegables. | Más ingeniería inicial (integrar el paquete de renderizado de Aquascope o preprocesar los bloques con `cargo-aquascope`). |
| **Opción 3: `mdBook` para el libro + mini-app de ejercicios enlazada** | El libro completo en `mdBook` (con Aquascope y `mdbook-quiz` funcionando de fábrica) + una página/app ligera a pantalla partida para los ejercicios prácticos enlazada al final de cada capítulo. | **Equilibrio óptimo:** no reinventas `mdbook-aquascope` ni `mdbook-quiz`, y aun así obtienes la experiencia exacta de pantalla partida de la Captura 2 para los ejercicios. | Dos piezas dentro del mismo repositorio (aunque compartiendo contenido y desplegables juntas en la misma web estática). |
| **Opción 4: Mantener solo Typst (PDF estático)** | PDF maquetado con diagramas vectoriales estáticos y enlaces externos a Playground. | Ideal para leer impreso o en tablet offline. | Pierde la interactividad real de Aquascope, los quizzes corregibles al instante y el compilador integrado. |

---

## 5. Puntos a seguir analizando y decisiones pendientes

Antes de cambiar de formato o empezar a construir la versión definitiva, conviene decidir:

1. **¿Dónde y cómo se va a usar el curso?**
   - ¿Uso personal / estudio local en tu Mac?
   - ¿Publicarlo abierto en una web (GitHub Pages / dominio propio) para más gente o alumnos?
   - ¿Necesitas también versión descargable en PDF o la prioridad es 100 % web interactiva?
2. **¿Qué arquitectura encaja mejor contigo?**
   - **Opción 1 (`mdBook` puro estilo Brown)**, **Opción 2 (App web completa)** u **Opción 3 (`mdBook` + módulo de ejercicios a pantalla partida)**?
3. **Instalación de `cargo-aquascope` en tu máquina:**
   - Para generar diagramas reales de Aquascope necesitaremos comprobar si tienes `rustup` instalado y si quieres instalar la toolchain `nightly` requerida por Aquascope (o usar Docker/CI).
4. **Contenido y traducción:**
   - Partir fielmente capítulo a capítulo de `rust-lang/book` (Rust 1.98.0 / Edition 2024) + mejoras pedagógicas y `quizzes/*.toml` de `cognitive-engineering-lab/rust-book`, añadiendo ejercicios prácticos estilo pantalla partida al final de cada capítulo.
   - Definir si el código de los ejemplos se mantiene con identificadores en inglés (como el original) o traducidos al español.

---

## 6. Referencias técnicas recopiladas

- Libro oficial (Rust 1.98.0 / Edition 2024): https://doc.rust-lang.org/book/
- Repositorio del libro oficial: https://github.com/rust-lang/book
- Libro experimental de Brown University: https://rust-book.cs.brown.edu/
- Repositorio del libro de Brown (`book.toml`, capítulos y `quizzes/*.toml`): https://github.com/cognitive-engineering-lab/rust-book
- Repositorio de Aquascope (`mdbook-aquascope` y `cargo-aquascope`): https://github.com/cognitive-engineering-lab/aquascope
- Demo online de Aquascope: https://cel.cs.brown.edu/aquascope/
- mdBook (generador oficial de libros de Rust): https://rust-lang.github.io/mdBook/
- mdBook Quiz (plugin de cuestionarios de Brown): https://github.com/cognitive-engineering-lab/mdbook-quiz
- Rust Playground (y su API de ejecución): https://play.rust-lang.org/
