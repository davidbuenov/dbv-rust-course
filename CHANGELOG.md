# Changelog

Cambios relevantes de **Curso de Rust**. Sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [versionado semántico](https://semver.org/lang/es/).

## [Sin publicar]

### Añadido

- Borradores de los capítulos 6 a 22 (REQ-18): estructuras, enumeraciones, módulos, colecciones, errores, genéricos y rasgos, pruebas, `minigrep`, iteradores, Cargo, punteros inteligentes, concurrencia, asincronía, orientación a objetos, patrones, características avanzadas y servidor web. Cada uno con ejemplos ejecutables, retos y ejercicios; 207 bloques comprobados con `rustc`. Sin revisar por el autor ni `#nota-profe`. Fuera de la v1.
- `docs/FUENTES-IA-RUST.md`: cada cifra del capítulo 5 con su fuente, sección y grado de verificación (literal o por verificar), y lo que no se ha encontrado. El capítulo 5 incluye «Qué dicen los datos» y «Fuentes». Borrador de skill `borradores/skill-verificar-rust-ia/SKILL.md` (no instalado) para la fase de verificación de dbv-specs-ops.
- Capítulo 5 «Revisar código de Rust escrito por una IA» (REQ-17): compilar no es ser correcto, atajos que compilan, `unsafe`, herramientas y lista de revisión; 8 retos y 4 ejercicios comprobados con `rustc`. Borrador pendiente de revisión del autor. `reflexiones.md` recoge el porqué.
- Borradores de la introducción y de los capítulos 1 a 4 (`curso/es/`): «Primeros pasos», «Un juego de adivinanza», «Conceptos comunes» y «Entender el ownership», con 3 a 5 ejercicios y 5 a 8 retos cada uno, tres diagramas de memoria y de permisos R / W / O en el 4. Todo se comprueba con `rustc`. Pendientes de revisión del autor; sin `#nota-profe` de su mano.
- Portada del curso (`DBVVisor.abrirPortada`): título, una acción («Empezar» o «Continuar»), cuatro rasgos y el mapa de capítulos con lo visitado. La app arranca en ella; 🏠 en la barra del índice vuelve a ella.
- Paneles (`src/ui/paneles.js`): índice, contenido, editor e IA se muestran u ocultan desde la cabecera (como P · E · V del editor Typst), se ensanchan arrastrando su separador (o con las flechas; doble clic restablece) y cada uno tiene su propio zoom (− / + / ↔ y Ctrl + rueda). Ancho, zoom y visibilidad se recuerdan. El asistente de IA deja de flotar sobre la ventana y es un panel más.
- Menús «Herramientas» y «Preferencias» en la cabecera (`src/ui/menus.js`), con teclado completo. Preferencias recoge Temas y colores, dónde se ejecuta el código, «Siempre visible» y «Restablecer paneles y zoom».
- Editor: botón «Programa completo» (y «Ver el contexto completo del ejemplo» en Herramientas) que enseña lo que se compila de verdad, separando tu código de lo que añade el curso (tests y `main`), y «Copiar el programa completo».
- `npm run verificar` comprueba también que los bloques de código `ejecutable` de la teoría compilan y terminan bien.
- Banco e2e `paneles.e2e.mjs` y tests de paneles, menús, portada y programa completo.

### Cambiado

- Aspecto de la aplicación: cabecera fija (cada panel se desplaza por su cuenta), botones con relieve y un solo botón principal por zona, tarjetas de retos con tipografía de lectura, índice numerado y logo propio.
- Aspecto de la teoría compilada con Typst: filete de color bajo el título, rótulo «CAPÍTULO N», secciones numeradas «N.1», tipografía Inter para títulos (OFL, `curso/comun/fuentes/`) sobre Libertinus Serif, código con barra de color y etiqueta de lenguaje. La compilación usa solo las fuentes de `curso/comun/fuentes/` y las que lleva Typst, para que salga igual en cualquier equipo.
- `#diagrama(...)` admite `columnas:` y `vacios:` para rotular de otro modo las dos zonas (variables y permisos, por ejemplo).
- El comando de Rust de la demo (`get_greeting_name`, `demo_workspace`) se sustituye por `exercise_workspace`, la carpeta de ejercicios del alumno.

### Añadido

- Código de la teoría: `#codigo(id, ```rust ... ```)` guarda el texto en el manifiesto; cada bloque ofrece «Copiar» y, si es ejecutable, «Abrir en el editor».
- Panel de práctica (`src/practica/`) con editor de CodeMirror 6 (`npm run vendor:editor` genera `src/vendor/editor.js`, que se carga solo al abrir un código), botones Ejecutar, Detener y Reiniciar y consola.
- Ejecutor local (`src-tauri/src/runner.rs`, `src/practica/ejecutores.js`): busca `rustc` en las carpetas habituales (una app lanzada desde Finder no hereda el `PATH`), compila y ejecuta el código del alumno en una carpeta temporal con entorno vacío, sin teclado, con 30 s para compilar, 10 s para ejecutar y 64 KB de salida; se puede cancelar y solo corre un programa a la vez.
- Ejecución en el Rust Playground (`DBVEjecutores.playground`): se usa si no hay Rust local o si el alumno lo elige con el botón «Ejecutar en…», el panel dice siempre dónde se ejecuta, y antes del primer envío se avisa de que el código sale del equipo (se recuerda la respuesta). Sin red o con error del servicio se explica qué hacer.
- Ejercicios y retos (`src/retos/`): los ejercicios y los retos de «arreglar» se abren en el editor con sus tests (`ejercicios/<id>/{inicial,solucion,tests}.rs` junto al capítulo), con pistas y solución opcional tras confirmar; los de «predecir» y «señalar» se responden en la tarjeta, con pistas, «Ver la respuesta» y explicación; «explicar» es texto libre. Nada bloquea: se puede seguir sin resolver.
- `npm run verificar` y el workflow `verificar-curso.yml`: con `rustc`, comprueba que la solución de cada ejercicio pasa los tests y el código inicial no, y que las respuestas de predecir y señalar coinciden con el compilador.
- Progreso local (`src/progreso/`): capítulos visitados, retos y ejercicios resueltos, explicaciones y el último código de cada ejercicio, en el almacenamiento local de la ventana (sin cuentas ni red). El índice marca lo visitado, cada capítulo cuenta sus retos resueltos y el botón «Borrar mi progreso» lo olvida todo. Nunca bloquea.
- Diagramas de memoria paso a paso (`#diagrama(id, titulo, pasos)` en `curso/comun/bloques.typ`): pila y montón propios en Typst, un SVG por paso, con leyenda de texto visible y anunciada, y botones «Paso anterior» y «Paso siguiente». No necesitan red ni Aquascope.
- Fuentes y licencias: el diálogo «Acerca de» lista el material adaptado con su autoría y licencia (abre los enlaces fuera de la app), y `#atribucion(fuente, detalle)` deja la cita dentro del capítulo; citar una fuente que no está en la lista falla al compilar. Un test comprueba que la app, el README y `bloques.typ` dicen lo mismo.
- Idiomas: el constructor exige que un capítulo tenga los mismos identificadores en todos sus idiomas (el progreso es por identificador), hay un capítulo de prueba en inglés y, al cambiar de idioma, el visor sigue en el mismo capítulo si existe en el nuevo.
- Tutor (`src/tutor/`): el asistente de IA responde por niveles (pista, explicación del error y solución solo si se pide expresamente), recibe el capítulo abierto, el código del alumno y la salida del compilador (nunca la solución), y no explica programación elemental. «Pedir una pista al tutor» en el editor y «Pedir opinión al tutor» en los retos de explicar; sin IA conectada abren el asistente de conexión y el resto del curso funciona igual.
- Evals del tutor (`npm run evals:tutor`): 10 casos con código que falla de verdad (se compila con `rustc` y el tutor ve esa salida), montados con el mismo prompt que la app y evaluados de forma determinista: no da la solución a la primera, cita el código de error correcto sin contradecir al compilador, responde en el idioma de la interfaz, no explica lo elemental y no ejecuta ni cambia nada. Los tests comprueban los casos y los evaluadores sin necesitar un modelo.
- Los workflows de release (Linux, macOS y Windows) y `verificar-curso.yml` instalan Typst 0.15.1, construyen el curso (`npm run curso`) y lo verifican con `rustc` (`npm run verificar`) antes de empaquetar.
- Política de contenido (CSP) en `tauri.conf.json`: solo scripts y estilos propios, sin objetos ni formularios, y conexiones solo a la propia app y a `play.rust-lang.org`. Los bancos e2e aplican la misma política y cuentan una violación como fallo.
- `docs/PUBLICACION.md`: lista de comprobación para GitHub Releases y Microsoft Store, con la prueba de `rustc` dentro de un MSIX y un borrador de política de privacidad; `scripts/publicar/comprobar-iconos.mjs`, que falla si un icono es de un solo color (guía de la Store §3). El ejecutor local resuelve la ruta física de la carpeta temporal antes de lanzar `rustc` (MSIX virtualiza `%TEMP%`).
- Accesibilidad y sin conexión: dos pantallas más en el banco de axe (capítulo con retos respondidos y aviso del Playground), el banco `offline.e2e.mjs` (ninguna petición fuera de la app, progreso, reto cerrado y diagrama sin red, y mensaje útil sin Rust ni red) y `docs/ACCESIBILIDAD.md` con lo comprobado y lo **sin comprobar**.
- Visor de capítulos (`src/visor/`): índice, teoría en SVG con la alternativa textual para lectores de pantalla, variante según el tema y el ancho, y tarjetas para retos y ejercicios. Sustituye a la pantalla de demostración.
- `npm run curso`, que construye el contenido en `src/curso/` (no se versiona), y el banco `visor.e2e.mjs`.
- La IA conoce el capítulo abierto en solo lectura: puede explicarlo, pero no proponer cambios en él.
- Contenido del curso en Typst: bloques semánticos (`curso/comun/bloques.typ`) y `scripts/curso/construir.mjs`, que genera los SVG de la teoría en cuatro variantes (claro y oscuro, texto normal y ampliado) con glifos compartidos, la alternativa textual y el manifiesto de cada capítulo.
- Proyecto creado desde [dbv-tauri-starter](https://github.com/davidbuenov/dbv-tauri-starter) `template-v0.9.0`, con dbv-specs-ops 3.4.0.
- Prototipo del curso en Typst (`curso_inicial/`) y análisis de partida (`analisis.md`).
