#import "/comun/bloques.typ": *
#show: base

#capitulo("introduccion", "Introducción")

Este curso es para quien *ya programa* en otro lenguaje. No vamos a explicar qué es una variable ni para qué sirve un `if`: iremos directos a lo que hace distinto a Rust y a cómo se escribe en la práctica. Si vienes de C++, Java, Python o JavaScript, casi todo te resultará familiar en la superficie; lo nuevo está debajo.

== Rust en tres ideas

- *Sin recolector de basura y sin máquina virtual.* Compila a código nativo y el rendimiento es comparable al de C y C++.
- *La seguridad de memoria se comprueba al compilar.* Punteros colgantes, doble liberación o carreras de datos son errores de compilación, no fallos que aparecen en producción. El precio es aprender las reglas de _ownership_ y de préstamos, que son el núcleo de los capítulos 3 y 4.
- *Herramientas de primer nivel.* `cargo` compila, gestiona dependencias, ejecuta pruebas y formatea. Los mensajes del compilador explican el error e incluso proponen la corrección.

#atribucion("rust-book", "estructura y enfoque del capítulo 1 y del capítulo 4; el modelo de permisos del capítulo 4 se adapta de la edición experimental de Brown University")

== Cómo funciona este curso

Cada capítulo mezcla cuatro cosas:

+ *Teoría breve*, con código que puedes *copiar* o *abrir en el editor* para ejecutarlo y modificarlo.
+ *Ejercicios con tests*: te damos un código inicial y unos tests; está resuelto cuando pasan todos. Tienes pistas, y la solución si de verdad la necesitas.
+ *Retos* de cuatro tipos, que sustituyen a las preguntas de test clásicas:
  - *Predecir:* ¿compila?, ¿qué imprime?
  - *Señalar:* en qué línea falla.
  - *Arreglar:* hacer que un código pase sus tests.
  - *Explicar:* con tus palabras. Es opcional que el tutor opine.
+ *Un tutor opcional* (un asistente de IA que conectas tú). Te da primero una pista, después te explica el error, y solo te da la solución si se la pides.

Nada es obligatorio ni bloquea el avance: puedes saltarte retos, ver la respuesta o seguir leyendo. Tu progreso se guarda solo en tu equipo y puedes borrarlo cuando quieras.

== Dónde se ejecuta el código

Si tienes Rust instalado (lo instalaremos en el capítulo 1), el código se compila y se ejecuta *en tu equipo*. Si no, puedes usar el *Rust Playground* oficial: en ese caso el código del editor se envía a un servicio externo, y la aplicación te lo avisa antes del primer envío. Sobre el editor, el panel siempre indica dónde se va a ejecutar.

Prueba ahora. Abre este programa en el editor y ejecútalo:

#codigo("intro-c1", ejecutable: true, ```rust
fn main() {
    println!("2 + 3 * 4 = {}", 2 + 3 * 4);
}
```)

#reto("intro-r1", "predecir", "¿Qué imprime el programa de arriba si lo ejecutas? Escribe solo lo que sale por pantalla.",
  codigo: ```rust
fn main() {
    println!("2 + 3 * 4 = {}", 2 + 3 * 4);
}
```,
  respuesta: (imprime: "2 + 3 * 4 = 14"),
  explicacion: "La multiplicación va antes que la suma, como en casi todos los lenguajes: 3 * 4 = 12 y 2 + 12 = 14. Las llaves {} dentro del texto se sustituyen por el valor.",
  pistas: ("Fíjate en la precedencia de los operadores.",))

== Mapa de la primera versión

#table(
  columns: (auto, 1fr),
  table.header([Capítulo], [De qué trata]),
  [1. Primeros pasos], [Instalar Rust, `rustc`, `cargo` y tu primer proyecto.],
  [2. Juego de adivinanza], [Un programa completo: entrada, aleatoriedad, bucles y manejo de errores básico.],
  [3. Conceptos comunes], [Variables y mutabilidad, tipos, funciones, expresiones y control de flujo.],
  [4. Ownership], [La idea central de Rust: dueños, movimientos, préstamos y referencias.],
)

Los siguientes capítulos del libro (estructuras, enumeraciones, colecciones, errores, genéricos, concurrencia…) llegarán en próximas versiones.
