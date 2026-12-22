#import "/comun/bloques.typ": *
#show: base

#capitulo("patrones", "Patrones y pattern matching a fondo", numero: 20)

Los patrones están en más sitios de los que parece: `match`, `if let`, `while let`, `for`, `let` y los parámetros de funciones. Este capítulo recoge todo lo que pueden hacer y cuándo un patrón _puede fallar_ (_refutable_) o no (_irrefutable_).

#atribucion("rust-book", "capítulo 19, «Patterns and Matching»")

== Dónde se usan

#codigo("pa-c1", ejecutable: true, ```rust
fn main() {
    // let con desestructuración
    let (x, y) = (3, 4);

    // for con patrones
    for (i, letra) in "abc".chars().enumerate() {
        print!("{i}{letra} ");
    }
    println!();

    // while let: vaciar una pila
    let mut pila = vec![1, 2, 3];
    while let Some(n) = pila.pop() {
        print!("{n} ");
    }
    println!();

    // parámetros de función
    fn distancia(&(x1, y1): &(i32, i32), &(x2, y2): &(i32, i32)) -> i32 {
        (x1 - x2).abs() + (y1 - y2).abs()
    }
    println!("{}", distancia(&(x, y), &(0, 0)));
}
```)

Un patrón _irrefutable_ siempre encaja (`let (x, y) = ...`); uno _refutable_ puede no encajar (`Some(n)`). `let`, `for` y los parámetros exigen irrefutables. `if let` y `while let` aceptan refutables.

#reto("pa-r1", "predecir", "¿Compila este programa?",
  codigo: ```rust
fn main() {
    let v: Option<i32> = Some(3);
    let Some(n) = v;
    println!("{n}");
}
```,
  respuesta: (compila: false),
  explicacion: "`let` necesita un patrón irrefutable y `Some(n)` puede no encajar (si fuese `None`). Soluciones: `if let`, `let ... else { return }`, o `match`.",
  pistas: ("¿Qué pasa si `v` es `None`?",))

#dialogo(
  ("baby", "contento", [He añadido `Ambar` al `enum` del semáforo. Fácil.]),
  ("rust", "duda", [¿Y has mirado todos los sitios donde se usa?]),
  ("baby", "serio", [No hace falta: el compilador me ha dado la lista. Tres `match` sin el caso nuevo. Ser listo es saber delegar.]),
  ("rust", "contento", [Eso es: un `match` tiene que cubrirlo todo. En Python te habrías enterado en producción, con un `None` a las tres de la mañana.]),
)

#comparacion("pa-k1", "Olvidar un caso", ```rust
enum Semaforo {
    Rojo,
    Ambar,
    Verde,
}

fn accion(s: Semaforo) -> &'static str {
    match s {
        Semaforo::Rojo => "para",
        Semaforo::Verde => "pasa",
    }
}

fn main() {
    println!("{}", accion(Semaforo::Ambar));
}
```,
  compila: false,
  python: (```python
from enum import Enum


class Semaforo(Enum):
    ROJO = 1
    AMBAR = 2
    VERDE = 3


def accion(s):
    match s:
        case Semaforo.ROJO:
            return "para"
        case Semaforo.VERDE:
            return "pasa"


print(accion(Semaforo.AMBAR))
```, "None\n"),
  javascript: (```javascript
function accion(s) {
    switch (s) {
        case "rojo": return "para";
        case "verde": return "pasa";
    }
}

console.log(accion("ambar"));
```, "undefined\n"),
  java: (```java
public class Main {
    enum Semaforo { ROJO, AMBAR, VERDE }

    static String accion(Semaforo s) {
        String r = null;
        switch (s) {
            case ROJO: r = "para"; break;
            case VERDE: r = "pasa"; break;
        }
        return r;
    }

    public static void main(String[] args) {
        System.out.println(accion(Semaforo.AMBAR));
    }
}
```, "null\n"),
  trampa: "Un `match` de Rust tiene que cubrir todos los casos (error E0004): si añades `Ambar` al `enum` y se te olvida tratarlo en algún sitio, no compila. En Python o JavaScript el caso olvidado devuelve `None` o `undefined` sin avisar; en Java y C# solo lo comprueban las expresiones `switch` modernas, no las sentencias `switch` clásicas.")

== Patrones avanzados

#codigo("pa-c2", ejecutable: true, ```rust
struct Punto { x: i32, y: i32 }

fn describir(p: &Punto) -> String {
    match p {
        Punto { x: 0, y: 0 } => String::from("origen"),
        Punto { x, y: 0 } => format!("sobre el eje X en {x}"),
        Punto { x: 0, y } => format!("sobre el eje Y en {y}"),
        Punto { x, y } if x == y => format!("diagonal {x}"),
        Punto { .. } => String::from("otro"),
    }
}

fn edad(n: u32) -> &'static str {
    match n {
        0 => "recién nacido",
        e @ 1..=17 if e < 13 => "niñez",
        1..=17 => "adolescencia",
        18..=64 => "adulto",
        _ => "mayor",
    }
}

fn main() {
    println!("{}", describir(&Punto { x: 5, y: 0 }));
    println!("{}", describir(&Punto { x: 2, y: 2 }));
    println!("{} {} {}", edad(9), edad(15), edad(70));
}
```)

Se pueden desestructurar estructuras y enumeraciones, ignorar el resto con `..`, usar rangos (`1..=5`), alternativas (`|`), guardas (`if`) y enlazar un nombre al valor con `@` (`e @ 1..=17`).

#reto("pa-r2", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
fn main() {
    let t = (1, 2, 3, 4);
    let (primero, .., ultimo) = t;
    println!("{}", primero + ultimo);
}
```,
  respuesta: (imprime: "5"),
  explicacion: "`..` ignora los elementos del medio. `primero` vale 1 y `ultimo` vale 4.")

#reto("pa-r3", "senalar", "Este programa no compila. ¿En qué línea está el error? Escribe solo el número.",
  codigo: ```rust
fn main() {
    let n = 7;
    let texto = match n {
        1..=5 => "pocos",
        6..=9 => "algunos",
    };
    println!("{texto}");
}
```,
  respuesta: (linea: 3),
  explicacion: "El `match` no es exhaustivo: ningún brazo cubre los números menores que 1 ni los mayores que 9. Falta un `_ =>` o rangos que cubran todo `i32`.",
  pistas: ("¿Qué pasa con 0 o con 100?",))

#reto("pa-r4", "arreglar", "`categoria` no distingue los números negativos y los clasifica como «pocos». Arregla los brazos del `match`.")

#reto("pa-r5", "explicar", "Una IA añade `_ => unreachable!()` al final de un `match` sobre un `enum`. ¿Cuándo es legítimo y cuándo no?",
  explicacion: "Es legítimo si, por una razón que ya se ha garantizado antes (y que se comenta), ese caso no puede ocurrir. No lo es cuando hace compilar un `match` que no cubre variantes posibles: al añadir una variante nueva, el programa se detendrá en ejecución en lugar de avisarte al compilar. Mejor listar las variantes.")

#ejercicio("pa-e1", "Clasificar un punto",
  enunciado: "Completa `cuadrante(i32, i32) -> &'static str`: `\"origen\"`, `\"eje\"` (si está sobre un eje), o `\"I\"`, `\"II\"`, `\"III\"`, `\"IV\"` según el cuadrante usual.",
  pistas: ("`match (x, y)` con patrones sobre la tupla.",))

#ejercicio("pa-e2", "Notas",
  enunciado: "Completa `nota(u8) -> &'static str`: 0..=4 `\"suspenso\"`, 5..=6 `\"aprobado\"`, 7..=8 `\"notable\"`, 9..=10 `\"sobresaliente\"`, y cualquier otra cosa `\"inválida\"`.",
  pistas: ("Rangos con `..=` y un `_` final.",))

#ejercicio("pa-e3", "Vaciar una pila",
  enunciado: "Completa `suma_pila(Vec<i32>) -> i32` usando `while let` y `pop`.",
  pistas: ("`while let Some(n) = pila.pop()`.",))
