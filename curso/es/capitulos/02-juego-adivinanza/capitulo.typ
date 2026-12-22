#import "/comun/bloques.typ": *
#show: base

#capitulo("juego-adivinanza", "Un juego de adivinanza", numero: 2)

Vas a escribir un programa completo: el ordenador piensa un número del 1 al 100 y tú intentas acertarlo, con una pista tras cada intento. En el camino aparecen, de golpe, muchas piezas de Rust: variables, entrada de datos, `match`, bucles y gestión de errores. Aquí solo hace falta reconocerlas; el capítulo 3 las explica con calma.

#atribucion("rust-book", "capítulo 2, «Programming a Guessing Game»")

*Cómo se ejecuta aquí.* El juego real lee del teclado y usa una biblioteca externa (`rand`) para el número aleatorio. Con Rust instalado en tu equipo, la aplicación lo ejecuta de verdad: te enseña un campo para escribir cada jugada y, la primera vez, te avisa de que `cargo` va a descargar `rand` de crates.io. Con el Rust Playground no hay teclado ni `rand` (la aplicación te lo dice). Por eso los ejemplos intermedios _simulan_ las jugadas con una lista fija y el programa final es el juego completo.

== Leer lo que escribe el jugador

Esto es todo lo que hace falta para leer una línea:

#codigo("ja-c1", ```rust
use std::io;

fn main() {
    println!("Adivina el número.");

    let mut adivinanza = String::new();
    io::stdin()
        .read_line(&mut adivinanza)
        .expect("No se pudo leer la línea");

    println!("Has escrito: {adivinanza}");
}
```)

Cuatro ideas, de las que solo la primera es sencilla:

- Las variables son *inmutables por defecto*. `let mut` pide poder modificarla; `read_line` necesita escribir en ella, así que la declaramos `mut`.
- `String::new()` crea una cadena vacía y creciente, guardada en el montón.
- `&mut adivinanza` presta la variable para que otra función la modifique, sin entregársela. Las referencias son el tema del capítulo 4.
- `read_line` devuelve un `Result`: o `Ok` con el número de bytes leídos o `Err` con el motivo. `expect` detiene el programa con ese mensaje si fue un error. Es cómodo para empezar; más adelante lo sustituiremos por algo que no se caiga.

== Comparar con `match`

Para comparar el intento con el número secreto, `cmp` devuelve un valor de tipo `Ordering`, que puede ser `Less`, `Greater` o `Equal`. Se examina con `match`: cada _brazo_ tiene un patrón y lo que se ejecuta si encaja.

#codigo("ja-c2", ejecutable: true, ```rust
use std::cmp::Ordering;

fn main() {
    let secreto = 42;
    let adivinanza = 50;

    match adivinanza.cmp(&secreto) {
        Ordering::Less => println!("Demasiado pequeño"),
        Ordering::Greater => println!("Demasiado grande"),
        Ordering::Equal => println!("¡Has ganado!"),
    }
}
```)

`match` es una expresión y el compilador exige cubrir _todos_ los casos: si quitas el brazo `Equal`, el programa no compila. Es una de las comprobaciones que más errores evitan.

#reto("ja-r1", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
use std::cmp::Ordering;

fn main() {
    let secreto = 7;
    let intento = 3;
    match intento.cmp(&secreto) {
        Ordering::Less => println!("pequeño"),
        Ordering::Greater => println!("grande"),
        Ordering::Equal => println!("igual"),
    }
}
```,
  respuesta: (imprime: "pequeño"),
  explicacion: "`3.cmp(&7)` responde «menor» (`Less`): el valor de la izquierda es el que se compara con el de la derecha.",
  pistas: ("Piensa en la comparación como «3 frente a 7».",))

#reto("ja-r2", "predecir", "¿Compila este programa?",
  codigo: ```rust
use std::cmp::Ordering;

fn main() {
    let a = 1;
    let b = 2;
    match a.cmp(&b) {
        Ordering::Less => println!("menor"),
        Ordering::Greater => println!("mayor"),
    }
}
```,
  respuesta: (compila: false),
  explicacion: "Falta el brazo `Ordering::Equal`. Un `match` tiene que cubrir todos los valores posibles (es _exhaustivo_), y el compilador lo comprueba. Si de verdad no importa el resto, se escribe un brazo `_ => ...`.",
  pistas: ("Cuenta cuántos valores puede tener un `Ordering`.",))

== Texto a número, y no fiarse del jugador

`read_line` entrega texto, incluido el salto de línea final, y `cmp` necesita números. Hay que recortar con `trim` y convertir con `parse`. Como el jugador puede escribir cualquier cosa, `parse` también devuelve un `Result`, y aquí en lugar de `expect` usamos `match` para seguir jugando si no era un número:

#codigo("ja-c3", ejecutable: true, ```rust
fn main() {
    let entradas = ["42", "abc", " 7 \n"];

    for texto in entradas {
        let numero: u32 = match texto.trim().parse() {
            Ok(n) => n,
            Err(_) => {
                println!("«{}» no es un número", texto.trim());
                continue;
            }
        };
        println!("Número: {numero}");
    }
}
```)

Fíjate en dos detalles. `let numero: u32` fija el tipo al que se convierte: sin él, `parse` no sabría qué producir. Y `continue` salta a la siguiente vuelta del bucle, que es justo lo que queremos tras un error.

#reto("ja-r3", "senalar", "Este programa no compila. ¿En qué línea está el error? Escribe solo el número.",
  codigo: ```rust
use std::io;

fn main() {
    let adivinanza = String::new();
    io::stdin().read_line(&mut adivinanza).expect("error");
    println!("{adivinanza}");
}
```,
  respuesta: (linea: 5),
  explicacion: "`adivinanza` se declaró sin `mut`, pero `read_line` necesita modificarla. El error (E0596, «cannot borrow as mutable») se señala donde pides el préstamo mutable.",
  pistas: ("`read_line` escribe en la cadena que le pasas.",))

#reto("ja-r4", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
fn main() {
    let texto = " 15 ";
    let n: u32 = texto.trim().parse().unwrap();
    println!("{}", n + 1);
}
```,
  respuesta: (imprime: "16"),
  explicacion: "`trim` quita los espacios de los extremos, `parse` convierte «15» en el número 15 y le sumamos 1. (`unwrap` es como `expect` sin mensaje: aquí no falla.)",
  pistas: ("Sin los espacios, es el texto «15».",))

#dialogo(
  ("rust", [Para el juego hay que convertir en número lo que escribe el jugador.]),
  ("baby", "contento", [¡Bah! En JavaScript es un `parseInt(texto)` y a jugar. Eso lo hago yo con los ojos cerrados.]),
  ("rust", "duda", [¿Y si el jugador escribe «4x2»?]),
  ("baby", [Pues `parseInt` lee lo que puede y te da un 4. ¿Qué pasa, que en tus tiempos no había JavaScript?]),
  ("rust", "serio", [Pasa que es un 4 que nadie ha escrito. En Rust, `parse` devuelve un `Result` y te obliga a decidir qué haces cuando el texto no es un número.]),
)

#comparacion("ja-k1", "Convertir texto en número", ```rust
fn main() {
    for texto in ["42", "4x2"] {
        match texto.trim().parse::<i32>() {
            Ok(n) => println!("{texto} -> {n}"),
            Err(e) => println!("{texto} -> error: {e}"),
        }
    }
}
```,
  salida: "42 -> 42\n4x2 -> error: invalid digit found in string\n",
  python: (```python
for texto in ["42", "4x2"]:
    try:
        print(f"{texto} -> {int(texto)}")
    except ValueError as e:
        print(f"{texto} -> error: {e}")
```, "42 -> 42\n4x2 -> error: invalid literal for int() with base 10: '4x2'\n"),
  javascript: (```javascript
for (const texto of ["42", "4x2"]) {
    console.log(`${texto} -> ${parseInt(texto, 10)}`);
}
```, "42 -> 42\n4x2 -> 4\n"),
  csharp: (```csharp
foreach (var texto in new[] { "42", "4x2" })
{
    if (int.TryParse(texto, out var n)) Console.WriteLine($"{texto} -> {n}");
    else Console.WriteLine($"{texto} -> error");
}
```, "42 -> 42\n4x2 -> error\n"),
  java: (```java
public class Main {
    public static void main(String[] args) {
        for (String texto : new String[] { "42", "4x2" }) {
            try {
                System.out.println(texto + " -> " + Integer.parseInt(texto));
            } catch (NumberFormatException e) {
                System.out.println(texto + " -> error: " + e.getMessage());
            }
        }
    }
}
```, "42 -> 42\n4x2 -> error: For input string: \"4x2\"\n"),
  cpp: (```cpp
#include <iostream>
#include <string>

int main() {
    for (std::string texto : {"42", "4x2"}) {
        std::cout << texto << " -> " << std::stoi(texto) << "\n";
    }
}
```, "42 -> 42\n4x2 -> 4\n"),
  trampa: "`parse` devuelve un `Result`: no puedes usar el número sin decir qué pasa si no lo es. `parseInt` de JavaScript y `std::stoi` de C++ leen el principio del texto y devuelven 4 para «4x2» sin quejarse; en Python y Java hay que acordarse de capturar la excepción.")

== El juego completo, con un bucle

Un `loop` repite hasta que un `break` lo corta. Juntando todo, y con la lista de jugadas simulada, el juego queda así:

#codigo("ja-c4", ejecutable: true, ```rust
use std::cmp::Ordering;

fn main() {
    let secreto: u32 = 42;
    let jugadas = ["50", "abc", "30", "42"];

    for texto in jugadas {
        let adivinanza: u32 = match texto.trim().parse() {
            Ok(n) => n,
            Err(_) => {
                println!("No es un número.");
                continue;
            }
        };

        match adivinanza.cmp(&secreto) {
            Ordering::Less => println!("{adivinanza}: demasiado pequeño"),
            Ordering::Greater => println!("{adivinanza}: demasiado grande"),
            Ordering::Equal => {
                println!("{adivinanza}: ¡has ganado!");
                break;
            }
        }
    }
}
```)

Y esta es la versión real. Añade la dependencia con `cargo add rand` (lo que escribe `rand = "0.10"` en `Cargo.toml`) y sustituye `jugadas` por la lectura del teclado. Fíjate en una línea nueva: `read_line` devuelve `0` cuando no hay más entrada (por ejemplo, si pulsas «Fin de entrada»), y sin ese caso el bucle no terminaría nunca.

#codigo("ja-c5", ejecutable: true, dependencias: ("rand": "0.10"), ```rust
use std::cmp::Ordering;
use std::io;

fn main() {
    let secreto: u32 = rand::random_range(1..=100);

    loop {
        println!("Adivina el número (1-100):");
        let mut texto = String::new();
        let leidos = io::stdin().read_line(&mut texto).expect("No se pudo leer");
        if leidos == 0 {
            println!("Sin más entrada. El número era {secreto}.");
            break;
        }

        let adivinanza: u32 = match texto.trim().parse() {
            Ok(n) => n,
            Err(_) => continue,
        };

        match adivinanza.cmp(&secreto) {
            Ordering::Less => println!("Demasiado pequeño"),
            Ordering::Greater => println!("Demasiado grande"),
            Ordering::Equal => {
                println!("¡Has ganado!");
                break;
            }
        }
    }
}
```)

#reto("ja-r5", "arreglar", "Las pistas están al revés: este programa compila, pero los tests fallan. Arréglalo.")

#ejercicio("ja-e1", "Una pista para el jugador",
  enunciado: "Completa `pista` para que compare el intento con el secreto y devuelva `\"mayor\"` si el intento es más grande, `\"menor\"` si es más pequeño y `\"acierto\"` si son iguales.",
  pistas: ("Usa `intento.cmp(&secreto)` y un `match` con los tres brazos.", "Cada brazo devuelve un `&'static str`; no hace falta `println!`."))

#ejercicio("ja-e2", "Leer un número",
  enunciado: "Completa `leer_numero` para que convierta un texto en número (ignorando espacios y saltos de línea) y devuelva `Some(n)` si era un `u32` válido o `None` si no.",
  pistas: ("`trim()` y luego `parse::<u32>()`.", "`parse` devuelve un `Result`; su método `ok()` lo convierte en `Option`."))

#ejercicio("ja-e3", "Cuántos intentos hacen falta",
  enunciado: "Completa `intentos_hasta_acertar`: recibe el número secreto y una lista de jugadas (textos). Devuelve `Some(n)`, siendo `n` el número de jugadas _válidas_ hasta acertar (la que acierta cuenta), o `None` si nunca acierta. Una jugada que no sea un número no cuenta.",
  pistas: ("Recorre las jugadas con `for` y lleva un contador.", "Convierte cada texto con `parse::<u32>()`; si falla, `continue`. Al acertar, `return Some(contador)`."))

#reto("ja-r6", "explicar", "Explica por qué el juego usa `match` sobre el resultado de `parse` en lugar de `expect`, y qué ganaría o perdería el jugador con cada opción.",
  explicacion: "Con `expect`, cualquier texto que no sea un número detiene el programa con un error: el jugador pierde la partida por un error al teclear. Con `match` se decide qué hacer en el caso `Err` (aquí, ignorar la jugada y volver a preguntar). La regla general: `expect` para fallos que son un error del programador, `match` para fallos que son de esperar en el mundo real.")

Con este programa ya has visto la forma de casi todo Rust. En el capítulo 3 se estudia, pieza a pieza, lo que aquí se usó casi sin explicar.
