#import "/comun/bloques.typ": *
#show: base

#capitulo("genericos", "Genéricos, rasgos y tiempos de vida", numero: 11)

Tres herramientas para escribir código que sirve para muchos tipos sin repetirlo. Los _genéricos_ dicen «para cualquier tipo `T`», los _rasgos_ (`trait`) dicen «un tipo que sabe hacer esto», y los _tiempos de vida_ (`lifetime`) explican cuánto dura un préstamo. Los tres se comprueban al compilar y no cuestan nada en ejecución.

#atribucion("rust-book", "capítulo 10, «Generic Types, Traits, and Lifetimes»")

== Genéricos

#codigo("ge-c1", ejecutable: true, ```rust
fn mayor<T: PartialOrd + Copy>(lista: &[T]) -> Option<T> {
    let mut it = lista.iter();
    let mut m = *it.next()?;
    for &x in it {
        if x > m {
            m = x;
        }
    }
    Some(m)
}

fn main() {
    println!("{:?}", mayor(&[3, 9, 4]));
    println!("{:?}", mayor(&[1.5, 0.2]));
    println!("{:?}", mayor::<char>(&[]));
}
```)

`T: PartialOrd + Copy` es una _cota_: la función solo acepta tipos que se pueden comparar y copiar. Sin ella, `x > m` no compilaría, porque no todos los tipos se comparan.

#reto("ge-r1", "predecir", "¿Compila este programa?",
  codigo: ```rust
fn mayor<T>(a: T, b: T) -> T {
    if a > b { a } else { b }
}

fn main() {
    println!("{}", mayor(3, 5));
}
```,
  respuesta: (compila: false),
  explicacion: "`T` puede ser cualquier tipo, y no todos admiten `>`. Hay que declarar la cota `T: PartialOrd`. El compilador comprueba la función genérica _una vez_, no en cada uso.",
  pistas: ("¿Qué le promete `T` a la función?",))

== Rasgos

#codigo("ge-c2", ejecutable: true, ```rust
trait Saludar {
    fn nombre(&self) -> String;

    fn saludo(&self) -> String {
        format!("Hola, {}", self.nombre())
    }
}

struct Persona(String);
struct Robot(u32);

impl Saludar for Persona {
    fn nombre(&self) -> String { self.0.clone() }
}

impl Saludar for Robot {
    fn nombre(&self) -> String { format!("RX-{}", self.0) }
    fn saludo(&self) -> String { String::from("BIP") }
}

fn presentar(x: &impl Saludar) -> String {
    x.saludo()
}

fn main() {
    println!("{}", presentar(&Persona(String::from("Ana"))));
    println!("{}", presentar(&Robot(7)));
}
```)

Un rasgo define un comportamiento; puede traer una implementación por defecto. `&impl Saludar` acepta cualquier tipo que lo implemente. Hay dos formas de usarlos: _genéricos_ (el compilador genera una versión por tipo, rápida) y _objetos de rasgo_ (`&dyn Saludar`, una sola versión con decisión en ejecución, para colecciones de tipos mezclados).

#reto("ge-r2", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
trait Animal {
    fn sonido(&self) -> &'static str { "..." }
}
struct Perro;
struct Pez;
impl Animal for Perro {
    fn sonido(&self) -> &'static str { "guau" }
}
impl Animal for Pez {}

fn main() {
    let zoo: Vec<Box<dyn Animal>> = vec![Box::new(Perro), Box::new(Pez)];
    for a in &zoo {
        print!("{} ", a.sonido());
    }
}
```,
  respuesta: (imprime: "guau ..."),
  explicacion: "`Perro` redefine `sonido`; `Pez` usa el método por defecto. Con `dyn Animal` se pueden mezclar tipos distintos en un mismo `Vec`.")

#dialogo(
  ("baby", "contento", [En JavaScript mi función `mayor` vale para todo: números, textos, lo que le eches. La tuya seguro que no.]),
  ("rust", "duda", [¿Y qué devuelve si le echas `[3, "a"]`?]),
  ("baby", "duda", […¿Ganan los números?]),
  ("rust", "serio", [Devuelve 3 y no avisa de que eso no tiene sentido. Aquí el genérico dice lo que necesita, `T: PartialOrd`, y el compilador revisa cada llamada: con `[3, "a"]` ni compila.]),
)

#comparacion("ge-k1", "Una función para cualquier tipo comparable", ```rust
fn mayor<T: PartialOrd + Copy>(lista: &[T]) -> T {
    let mut m = lista[0];
    for &x in lista {
        if x > m {
            m = x;
        }
    }
    m
}

fn main() {
    println!("{}", mayor(&[3, 7, 2]));
    println!("{}", mayor(&[1.5, 0.5]));
    // mayor(&[3, "a"]); // no compila: no son del mismo tipo
}
```,
  salida: "7\n1.5\n",
  python: (```python
def mayor(lista):
    m = lista[0]
    for x in lista:
        if x > m:
            m = x
    return m


print(mayor([3, 7, 2]))
print(mayor([1.5, 0.5]))
try:
    mayor([3, "a"])
except TypeError:
    print("TypeError al ejecutar")
```, "7\n1.5\nTypeError al ejecutar\n"),
  javascript: (```javascript
function mayor(lista) {
    let m = lista[0];
    for (const x of lista) if (x > m) m = x;
    return m;
}

console.log(mayor([3, 7, 2]));
console.log(mayor([1.5, 0.5]));
console.log(mayor([3, "a"]));
```, "7\n1.5\n3\n"),
  csharp: (```csharp
Console.WriteLine(Mayor(new[] { 3, 7, 2 }));
Console.WriteLine(Mayor(new[] { 1.5, 0.5 }));

static T Mayor<T>(T[] lista) where T : IComparable<T>
{
    var m = lista[0];
    foreach (var x in lista) if (x.CompareTo(m) > 0) m = x;
    return m;
}
```, "7\n1.5\n"),
  java: (```java
public class Main {
    static <T extends Comparable<T>> T mayor(T[] lista) {
        T m = lista[0];
        for (T x : lista) if (x.compareTo(m) > 0) m = x;
        return m;
    }

    public static void main(String[] args) {
        System.out.println(mayor(new Integer[] { 3, 7, 2 }));
        System.out.println(mayor(new Double[] { 1.5, 0.5 }));
    }
}
```, "7\n1.5\n"),
  cpp: (```cpp
#include <iostream>
#include <vector>

template <typename T>
T mayor(const std::vector<T>& lista) {
    T m = lista[0];
    for (const T& x : lista) if (x > m) m = x;
    return m;
}

int main() {
    std::cout << mayor(std::vector<int>{3, 7, 2}) << "\n";
    std::cout << mayor(std::vector<double>{1.5, 0.5}) << "\n";
}
```, "7\n1.5\n"),
  trampa: "En Rust, un genérico declara lo que necesita (`T: PartialOrd`) y el compilador comprueba cada llamada, como `where T : IComparable<T>` en C# o `<T extends Comparable<T>>` en Java. En Python la comprobación llega al ejecutar, y en JavaScript ni llega: compara 3 con \"a\", da falso y devuelve 3.")

== Tiempos de vida

#codigo("ge-c3", ejecutable: true, ```rust
fn mas_larga<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

fn main() {
    let x = String::from("rust");
    let r;
    {
        let y = String::from("ferrocarril");
        r = mas_larga(&x, &y).to_string();
    }
    println!("{r}");
}
```)

`'a` no cambia cuánto vive nada: _describe_ una relación. Aquí dice «el resultado vive, como mucho, lo que viva el más corto de los dos argumentos». Por eso devolvemos un `String` propio (`to_string`) antes de que `y` termine.

#reto("ge-r3", "senalar", "Este programa no compila. ¿En qué línea está el error? Escribe solo el número.",
  codigo: ```rust
fn mas_larga<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

fn main() {
    let r;
    {
        let y = String::from("corto");
        r = mas_larga("largo largo", &y);
    }
    println!("{r}");
}
```,
  respuesta: (linea: 9),
  explicacion: "`r` podría apuntar a `y`, que se destruye al cerrar el bloque (línea 10). El compilador lo detecta al relacionar los tiempos de vida: el préstamo de `y` (línea 9) no vive lo bastante.",
  pistas: ("¿Cuándo se destruye `y`?",))

#reto("ge-r4", "arreglar", "`primera` devuelve una referencia a una variable local. Haz que devuelva un `String` propio.")

#reto("ge-r5", "explicar", "Una IA «arregla» un error de tiempo de vida añadiendo `'static` a todos los parámetros o clonando todo. ¿Qué problema introduce y qué preguntarías?",
  explicacion: "`'static` significa «vive todo el programa»: restringe a quien llame a pasar solo datos que duran para siempre (literales, valores filtrados), así que suele ser un parche que cambia la API sin resolver la relación real entre préstamos. Clonar evita el préstamo, pero cambia el coste y puede ocultar un diseño mejorable. Pregunta: ¿qué relación entre entradas y salida quería expresarse?")

#ejercicio("ge-e1", "El menor de una lista",
  enunciado: "Completa `menor<T: PartialOrd + Copy>(&[T]) -> Option<T>`.",
  pistas: ("Es la función `mayor` con la comparación invertida.",))

#ejercicio("ge-e2", "Un rasgo propio",
  enunciado: "Define el rasgo `Area` con `fn area(&self) -> f64` y impleméntalo para `Cuadrado(f64)` y `Rectangulo(f64, f64)`.",
  pistas: ("Dos bloques `impl Area for ...`.",))

#ejercicio("ge-e3", "La palabra más larga",
  enunciado: "Completa `mas_larga<'a>(&'a str, &'a str) -> &'a str`: la más larga, o la primera si empatan.",
  pistas: ("Es un `if` con `len()`.",))
