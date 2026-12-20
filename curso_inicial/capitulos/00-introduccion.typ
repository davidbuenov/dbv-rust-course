#import "../estilos.typ": *

#heading(level: 1, numbering: none)[Introducción al curso]

Bienvenido al *Curso Completo de Rust en Español*, una guía exhaustiva diseñada para llevarte desde la instalación de las herramientas hasta el dominio de las capacidades avanzadas de Rust 2024: concurrencia sin carreras de datos, programación asíncrona con `async`/`await`, código `unsafe` controlado, macros y construcción de sistemas reales.

== ¿Por qué Rust?

Rust es un lenguaje de programación de sistemas centrado en tres pilares simultáneos que históricamente obligaban a elegir compromisos incómodos:

- *Rendimiento predecible:* compila directamente a código máquina nativo sin recolector de basura (*garbage collector*) ni máquina virtual, ofreciendo rendimiento comparable a C y C++.
- *Seguridad de memoria y concurrencia en compilación:* su sistema de tipos y su modelo de *Ownership* eliminan clases enteras de errores críticos —punteros colgantes, doble liberación, desbordamientos de búfer y carreras de datos— antes de ejecutar el programa.
- *Productividad moderna:* incluye un gestor de paquetes y compilación de primer nivel (`cargo`), sistema de pruebas integrado, documentación ejecutable, mensajes de error didácticos y un ecosistema sólido.

== Lo mejor de dos mundos: metodología de este curso

Este curso sintetiza lo mejor de las dos referencias más influyentes para aprender Rust en la actualidad (documentadas en detalle en el apartado final de *Referencias y fuentes utilizadas*):

+ *The Rust Programming Language (Edición Oficial, Rust 2024):* proporciona la progresión completa de 21 capítulos, los modismos actualizados de `edition = "2024"` (incluyendo `let...else` y el nuevo capítulo dedicado a programación asíncrona con `async`/`await`, `Future` y `Stream`), los tres proyectos prácticos completos y los apéndices técnicos.
+ *The Rust Programming Language: Experimental Edition (Brown University — Cognitive Engineering Lab):* aporta avances respaldados por investigación educativa en ingeniería de software (OOPSLA 2023 y OOPSLA 2024):
  - El *modelo mental de permisos* #perm(r: true, w: true, o: true) (*Read*, *Write*, *Own*, más *Flow* para referencias devueltas), que explica de forma visual cómo razona el *borrow checker*.
  - *Diagramas de memoria Stack y Heap* inspirados en *Aquascope*, para distinguir en todo momento qué vive en la pila y qué en el montículo.
  - Una guía sistemática para *corregir errores de Ownership*, enseñando a distinguir entre programas realmente inseguros y programas seguros pero rechazados por análisis conservadores.
  - *Inventarios de Ownership* y *compromisos de diseño* distribuidos a lo largo del libro, además de *autoevaluaciones* orientadas a errores conceptuales frecuentes, con soluciones comentadas en el Apéndice F.

== Estructura del curso y mapa de ruta

El libro se divide en cinco módulos progresivos:

#table(
  columns: (auto, auto, 1fr),
  table.header([Módulo], [Capítulos], [Contenido y objetivo]),
  [*I. Fundamentos*], [Caps. 1–3], [Instalación, Cargo, primer proyecto completo (*Juego de adivinanza*), tipos de datos, funciones y control de flujo.],
  [*II. Ownership y Tipos*], [Caps. 4–7], [El corazón de Rust: memoria, permisos R/W/O, resolución de errores, slices, `struct`, `enum`, `match`, `let...else` y sistema de módulos.],
  [*III. Abstracción y Calidad*], [Caps. 8–12], [Colecciones (`Vec`, `String`, `HashMap`), manejo de errores (`Result`, `?`), genéricos, traits, lifetimes, pruebas y proyecto `minigrep`.],
  [*IV. Memoria y Concurrencia*], [Caps. 13–17], [Closures e iteradores, Cargo avanzado, punteros inteligentes (`Box`, `Rc`, `RefCell`), concurrencia con hilos y programación asíncrona (`async`/`await`).],
  [*V. Rust Avanzado*], [Caps. 18–21], [Diseño idiomático y POO, patrones avanzados, `unsafe`, FFI, macros y proyecto final: *Servidor Web Multihilo*.],
)

== Convenciones visuales utilizadas

A lo largo del texto encontrarás indicadores coherentes para acelerar tu lectura:

- *Permisos de variables y lugares:* las insignias #perm(r: true, w: false, o: true) muestran en azul el permiso de *lectura* (`R`), en ámbar el de *escritura* (`W`), en rojo óxido el de *propiedad* (`O`) y en morado el de *flujo* (`F`). Los permisos ausentes aparecen atenuados.
- *Estado de compilación:* los ejemplos acompañados de la etiqueta de error ilustran código que `rustc` rechaza intencionadamente para explicar una regla de seguridad.
- *Autoevaluaciones e Inventarios:* te recomendamos intentar responder cada bloque antes de consultar el *Apéndice F (Solucionario)*; la práctica activa es el método más eficaz demostrado por el equipo de Brown para consolidar el modelo mental de Rust.

#consejo(titulo: "Cómo practicar mientras lees")[
  Crea una carpeta de prácticas en tu equipo y teclea los ejemplos en lugar de limitarte a leerlos. Provoca errores a propósito y lee completos los diagnósticos del compilador `rustc`: a menudo contienen la explicación exacta y la corrección sugerida.
]
