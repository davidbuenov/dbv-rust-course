#import "/comun/bloques.typ": *
#show: base

#capitulo("enumeraciones", "Enumeraciones y pattern matching", numero: 7)

Una enumeración (`enum`) dice «este valor es _una_ de estas variantes», y cada variante puede llevar datos distintos. Junto con `match`, que obliga a tratar todos los casos, es la herramienta que más errores evita en Rust.

#atribucion("rust-book", "capítulo 6, «Enums and Pattern Matching»")

== Variantes con datos

#codigo("en-c1", ejecutable: true, ```rust
enum Mensaje {
    Salir,
    Mover { x: i32, y: i32 },
    Escribir(String),
    Color(u8, u8, u8),
}

fn describir(m: &Mensaje) -> String {
    match m {
        Mensaje::Salir => String::from("salir"),
        Mensaje::Mover { x, y } => format!("mover a ({x}, {y})"),
        Mensaje::Escribir(t) => format!("escribir «{t}»"),
        Mensaje::Color(r, g, b) => format!("color {r},{g},{b}"),
    }
}

fn main() {
    println!("{}", describir(&Mensaje::Mover { x: 1, y: 2 }));
    println!("{}", describir(&Mensaje::Escribir(String::from("hola"))));
}
```)

`match` es _exhaustivo_: si olvidas una variante, no compila. Eso convierte «he añadido un caso nuevo» en una lista de sitios que el compilador te obliga a revisar.

#reto("en-r1", "predecir", "¿Compila este programa?",
  codigo: ```rust
enum Semaforo { Rojo, Amarillo, Verde }

fn main() {
    let s = Semaforo::Verde;
    let t = match s {
        Semaforo::Rojo => 0,
        Semaforo::Verde => 2,
    };
    println!("{t}");
}
```,
  respuesta: (compila: false),
  explicacion: "Falta la variante `Amarillo`. `match` tiene que cubrir todos los casos (error E0004). Un `_ =>` lo taparía, pero entonces perderías el aviso cuando añadas una variante nueva.",
  pistas: ("Cuenta las variantes y cuenta los brazos.",))

== `Option`: la ausencia, en el tipo

Rust no tiene `null`. Un valor que puede faltar es un `Option<T>`: o `Some(valor)` o `None`. No puedes usarlo como si fuera un `T` sin decidir qué hacer con `None`.

#codigo("en-c2", ejecutable: true, ```rust
fn primera_palabra(texto: &str) -> Option<&str> {
    texto.split_whitespace().next()
}

fn main() {
    println!("{:?}", primera_palabra("hola mundo"));
    println!("{:?}", primera_palabra("   "));

    if let Some(p) = primera_palabra("rust es genial") {
        println!("empieza por {p}");
    }
}
```)

`if let` es un `match` de un solo caso: útil cuando solo te interesa `Some`. Con `let ... else` puedes salir pronto si no hay valor.

#reto("en-r2", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
fn main() {
    let v = vec![10, 20, 30];
    let a = v.get(1).copied().unwrap_or(0);
    let b = v.get(9).copied().unwrap_or(0);
    println!("{}", a + b);
}
```,
  respuesta: (imprime: "20"),
  explicacion: "`get(1)` es `Some(&20)`, y `get(9)` es `None`, que se sustituye por 0. `unwrap_or` es un `unwrap` seguro: da un valor por defecto en vez de detener el programa.",
  pistas: ("¿Qué devuelve `get` con un índice fuera de rango?",))

#dialogo(
  ("baby", "contento", [En Java, si no encuentro al usuario, devuelvo `null` y ya está. Que se apañe el que llame.]),
  ("rust", "serio", [Y el que llama se entera cuando le explota. Tony Hoare, que inventó la referencia nula, lo llamó su error de los mil millones de dólares.]),
  ("baby", "duda", [¿Y aquí qué devuelvo?]),
  ("rust", [Un `Option`: `Some(usuario)` o `None`. La posible ausencia está en el tipo, y no puedes usar el valor sin mirar antes si está.]),
)

#comparacion("en-k1", "Un valor que puede faltar", ```rust
fn buscar(nombre: &str) -> Option<u32> {
    if nombre == "ana" { Some(30) } else { None }
}

fn main() {
    for n in ["ana", "luis"] {
        match buscar(n) {
            Some(edad) => println!("{n}: {edad}"),
            None => println!("{n}: desconocido"),
        }
    }
}
```,
  salida: "ana: 30\nluis: desconocido\n",
  python: (```python
def buscar(nombre):
    return 30 if nombre == "ana" else None


for n in ["ana", "luis"]:
    print(f"{n}: {buscar(n)}")
```, "ana: 30\nluis: None\n"),
  javascript: (```javascript
const edades = { ana: 30 };
for (const n of ["ana", "luis"]) {
    console.log(`${n}: ${edades[n]}`);
}
```, "ana: 30\nluis: undefined\n"),
  csharp: (```csharp
foreach (var n in new[] { "ana", "luis" })
{
    Console.WriteLine($"{n}: {Buscar(n)}");
}

static int? Buscar(string nombre) => nombre == "ana" ? 30 : null;
```, "ana: 30\nluis:\n"),
  java: (```java
import java.util.*;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> edades = Map.of("ana", 30);
        for (String n : new String[] { "ana", "luis" }) {
            System.out.println(n + ": " + edades.get(n));
        }
    }
}
```, "ana: 30\nluis: null\n"),
  trampa: "En Rust la ausencia es parte del tipo: un `Option<u32>` no es un `u32`, y no lo puedes usar como tal sin un `match` o un `if let`. En los otros lenguajes, el valor que falta (`None`, `undefined`, `null`) pasa desapercibido hasta que algo lo usa; en C# ni siquiera se ve al imprimirlo.")

== Patrones más finos

#codigo("en-c3", ejecutable: true, ```rust
fn clasificar(n: i32) -> &'static str {
    match n {
        i32::MIN..=-1 => "negativo",
        0 => "cero",
        x if x % 2 == 0 => "par positivo",
        1 | 3 | 5 | 7 | 9 => "impar de una cifra",
        _ => "impar grande",
    }
}

fn main() {
    for n in [-4, 0, 6, 7, 11] {
        println!("{n}: {}", clasificar(n));
    }
}
```)

Un brazo puede tener rangos (`1..=5`), alternativas (`|`) y una _guarda_ (`if ...`). El orden importa: gana el primer brazo que encaje.

#reto("en-r3", "senalar", "Este programa no compila. ¿En qué línea está el error? Escribe solo el número.",
  codigo: ```rust
enum Forma { Circulo(f64), Cuadrado(f64) }

fn area(f: &Forma) -> f64 {
    match f {
        Forma::Circulo(r) => 3.14 * r * r,
        Forma::Cuadrado(l) => l * l,
        Forma::Triangulo(b, h) => b * h / 2.0,
    }
}

fn main() {
    println!("{}", area(&Forma::Cuadrado(2.0)));
}
```,
  respuesta: (linea: 7),
  explicacion: "`Forma` no tiene la variante `Triangulo`. El error está en el brazo que la nombra.",
  pistas: ("Compara los brazos con la definición del `enum`.",))

#reto("en-r4", "arreglar", "La función `dividir` devuelve `-1` cuando no se puede dividir: un valor mágico que cualquiera olvida comprobar. Cámbiala para que devuelva `Option<i32>`.")

#reto("en-r5", "explicar", "Una IA te entrega un `match` con `_ => {}` al final en un `enum` de seis variantes. ¿Qué miras y por qué?",
  explicacion: "El comodín desactiva la exhaustividad: si mañana se añade una variante, el compilador no avisará y se ignorará en silencio. Hay que comprobar si realmente las variantes que caen ahí deben ignorarse, y si no, listarlas explícitamente. Es el mismo tipo de atajo que `unwrap` (capítulo 5): hace compilar, pero retira una comprobación.")

#ejercicio("en-e1", "Una calculadora de formas",
  enunciado: "Define `Forma` con `Circulo(f64)` (radio), `Rectangulo(f64, f64)` y `Cuadrado(f64)` y completa `area(&Forma) -> f64`. Usa 3.0 como valor de pi para que los tests sean exactos.",
  pistas: ("Un brazo por variante.", "El rectángulo multiplica sus dos lados."))

#ejercicio("en-e2", "Monedas",
  enunciado: "Completa `valor_en_centimos(&Moneda) -> u32` para `Moneda::{Uno, Cinco, Diez, Cincuenta, Euro}` (1, 5, 10, 50 y 100 céntimos).",
  pistas: ("`match` exhaustivo sobre `&Moneda`.",))

#ejercicio("en-e3", "El primer par",
  enunciado: "Completa `primer_par(&[i32]) -> Option<i32>`: el primer número par de la lista, o `None`.",
  pistas: ("`iter().find(...)` devuelve un `Option<&i32>`.", "`copied()` lo convierte en `Option<i32>`."))
