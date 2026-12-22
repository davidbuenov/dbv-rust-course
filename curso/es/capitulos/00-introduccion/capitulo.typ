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

#dialogo(
  ("baby", "duda", [Papá, yo ya sé Python. ¿Para qué quiero otro lenguaje que encima se queja de todo?]),
  ("rust", [Para que tus errores los encuentre el compilador y no tus usuarios a las tres de la mañana. Y no se queja: _avisa_. Hay una diferencia.]),
  ("baby", "contento", [Pues que avise a este, que acaba de empezar. Yo ya me lo sé todo.]),
  ("rust", "contento", [Ya lo veremos en el capítulo 4, hijo. Ahí todos aprendemos un poco de humildad.]),
)

#comparacion("intro-k1", "«Hola, mundo»", ```rust
fn main() {
    println!("Hola, mundo");
}
```,
  salida: "Hola, mundo\n",
  python: (```python
print("Hola, mundo")
```, "Hola, mundo\n"),
  javascript: (```javascript
console.log("Hola, mundo");
```, "Hola, mundo\n"),
  csharp: (```csharp
Console.WriteLine("Hola, mundo");
```, "Hola, mundo\n"),
  java: (```java
public class Main {
    public static void main(String[] args) {
        System.out.println("Hola, mundo");
    }
}
```, "Hola, mundo\n"),
  cpp: (```cpp
#include <iostream>

int main() {
    std::cout << "Hola, mundo\n";
}
```, "Hola, mundo\n"),
  trampa: "Todo programa de Rust empieza en `fn main`, y `println!` lleva `!` porque es una macro, no una función: el compilador comprueba el formato del texto antes de ejecutar nada.")

== Mapa del curso

Los capítulos, del 0 al 25, son borradores que el autor aún está revisando; al final tienes los apéndices y un glosario donde buscar cualquier término.

#table(
  columns: (auto, 1fr),
  table.header([Capítulo], [De qué trata]),
  [1. Primeros pasos], [Instalar Rust, `rustc`, `cargo` y tu primer proyecto.],
  [2. Un juego de adivinanza], [Un programa completo: entrada, aleatoriedad, bucles y manejo de errores básico.],
  [3. Conceptos comunes], [Variables y mutabilidad, tipos, funciones, expresiones y control de flujo.],
  [4. Entender el ownership], [La idea central de Rust: dueños, movimientos, préstamos y referencias.],
  [5. Revisar código escrito por una IA], [Qué comprobar cuando el código compila y los tests pasan: `unwrap`, `unsafe`, dependencias y herramientas.],
  [6. Estructuras y métodos], [Agrupar datos en tipos propios y darles comportamiento.],
  [7. Enumeraciones y pattern matching], [Variantes con datos, `Option` y `match` exhaustivo.],
  [8. Paquetes, crates y módulos], [Organizar el código y decidir qué es público.],
  [9. Colecciones comunes], [`Vec`, `String` y `HashMap`.],
  [10. Manejo de errores], [`panic!`, `Result`, el operador `?` y errores propios.],
  [11. Genéricos, rasgos y tiempos de vida], [Código para muchos tipos, comportamiento compartido y duración de los préstamos.],
  [12. Pruebas automatizadas], [Escribir tests y saber cuándo no prueban nada.],
  [13. Proyecto: una herramienta de línea de comandos], [`minigrep`: separar la lógica de la entrada y salida.],
  [14. Closures e iteradores], [Funciones anónimas y cadenas de iteradores.],
  [15. Cargo y crates.io], [Perfiles, versiones y cómo decidir qué dependencias aceptar.],
  [16. Punteros inteligentes], [`Box`, `Rc` y `RefCell`.],
  [17. Concurrencia sin miedo], [Hilos, canales y estado compartido.],
  [18. Programación asíncrona], [Futuros, ejecutores y cuándo usar `async`.],
  [19. Orientación a objetos en Rust], [Encapsulación, objetos de rasgo y el patrón estado.],
  [20. Patrones a fondo], [Todo lo que pueden hacer los patrones.],
  [21. Características avanzadas], [`unsafe` desde dentro, operadores y macros.],
  [22. Proyecto final: un servidor web], [Sockets, hilos y seguridad en un servidor mínimo.],
  [23. Tu primera aplicación con Tauri], [Una aplicación de escritorio con núcleo en Rust.],
  [24. Aplicaciones nativas], [Permisos, seguridad y detalles de escritorio.],
  [25. Publicar en la Microsoft Store], [MSIX, otros canales y la lista de envío.],
  [Apéndices y glosario], [Palabras clave, operadores, rasgos derivables, herramientas, ediciones y los términos del curso.],
)

El capítulo 5 es el que da sentido al resto: aprender Rust hoy es, en buena parte, saber revisar lo que una IA escribe.
