#import "/comun/bloques.typ": *
#show: base

#capitulo("estructuras", "Estructuras y métodos", numero: 6)

Una estructura (`struct`) agrupa valores relacionados bajo un tipo con nombre propio. Es la base para modelar las cosas de tu programa: un usuario, un rectángulo, una conexión. Los métodos se escriben en un bloque `impl` aparte, y ahí es donde el ownership del capítulo 4 se encuentra con el diseño.

#atribucion("rust-book", "capítulo 5, «Using Structs to Structure Related Data»")

== Definir e instanciar

#codigo("es-c1", ejecutable: true, ```rust
struct Usuario {
    activo: bool,
    nombre: String,
    inicios: u64,
}

fn crear(nombre: String) -> Usuario {
    Usuario { activo: true, nombre, inicios: 1 }
}

fn main() {
    let mut u = crear(String::from("ana"));
    u.inicios += 1;
    println!("{} activo={} inicios={}", u.nombre, u.activo, u.inicios);
}
```)

Dos detalles: la mutabilidad es de la _instancia entera_ (`let mut u`), no de cada campo; y si el parámetro se llama igual que el campo (`nombre`), puedes escribirlo una sola vez (_field init shorthand_).

La sintaxis `..otra` crea una instancia nueva reutilizando los campos de otra. Cuidado con los movimientos: si un campo reutilizado no es `Copy` (como `String`), se _mueve_ y la instancia original queda parcialmente movida.

#reto("es-r1", "predecir", "¿Compila este programa?",
  codigo: ```rust
struct U { nombre: String, edad: u32 }

fn main() {
    let a = U { nombre: String::from("ana"), edad: 30 };
    let b = U { edad: 31, ..a };
    println!("{} {}", b.nombre, a.nombre);
}
```,
  respuesta: (compila: false),
  explicacion: "`..a` mueve `a.nombre` (un `String`) a `b`. Después, `a.nombre` ya no es válido y el `println!` lo usa. `a.edad` sí se habría podido leer: un `u32` se copia.",
  pistas: ("¿Qué campos de `a` se mueven y cuáles se copian?",))

== Tuplas con nombre y estructuras unidad

#codigo("es-c2", ejecutable: true, ```rust
struct Metros(f64);
struct Segundos(f64);
struct Marca; // sin campos

fn velocidad(d: Metros, t: Segundos) -> f64 {
    d.0 / t.0
}

fn main() {
    let _m = Marca;
    println!("{}", velocidad(Metros(100.0), Segundos(10.0)));
}
```)

`Metros` y `Segundos` guardan lo mismo (un `f64`) pero son tipos distintos: no puedes pasar segundos donde se esperan metros. Es una de las formas más baratas de evitar errores de unidades.

== Depurar con `Debug` y `dbg!`

#codigo("es-c3", ejecutable: true, ```rust
#[derive(Debug)]
struct Rectangulo {
    ancho: u32,
    alto: u32,
}

fn main() {
    let r = Rectangulo { ancho: 30, alto: 50 };
    println!("{r:?}");
    println!("{r:#?}");
}
```)

`#[derive(Debug)]` genera el código para mostrar la estructura con `{:?}` (en una línea) o `{:#?}` (con sangrías). La macro `dbg!` imprime el valor con su fichero y línea en la salida de errores; _toma_ la propiedad y la devuelve, así que para no mover una estructura usa `dbg!(&r)`.

#dialogo(
  ("baby", "susto", [¡`println!("{}", p)` no compila! ¡Solo quiero ver qué tiene dentro mi estructura!]),
  ("rust", [Pídeselo: `#[derive(Debug)]` encima del `struct` y `{:?}` en el formato. En Rust no se genera nada que no hayas pedido.]),
  ("baby", "contento", [Como los `record` de Java, que te lo dan hecho, pero apuntándolo. Bah, eso ya lo sabía.]),
  ("rust", "contento", [Claro. Y si se te olvida, el compilador te lo recuerda. Con mucha paciencia. Más que yo.]),
)

#comparacion("es-k1", "Imprimir un objeto para depurar", ```rust
#[derive(Debug)]
struct Punto {
    x: i32,
    y: i32,
}

fn main() {
    let p = Punto { x: 1, y: 2 };
    println!("{:?}", p);
}
```,
  salida: "Punto { x: 1, y: 2 }\n",
  python: (```python
from dataclasses import dataclass


@dataclass
class Punto:
    x: int
    y: int


p = Punto(1, 2)
print(p)
```, "Punto(x=1, y=2)\n"),
  javascript: (```javascript
class Punto {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }
}

console.log(new Punto(1, 2));
```, "Punto { x: 1, y: 2 }\n"),
  csharp: (```csharp
var p = new Punto(1, 2);
Console.WriteLine(p);

record Punto(int X, int Y);
```, "Punto { X = 1, Y = 2 }\n"),
  java: (```java
public class Main {
    record Punto(int x, int y) {}

    public static void main(String[] args) {
        System.out.println(new Punto(1, 2));
    }
}
```, "Punto[x=1, y=2]\n"),
  trampa: "Un `struct` de Rust no se puede imprimir hasta que lo pides con `#[derive(Debug)]`: no se genera nada que no veas en el código. Python (`@dataclass`), C# y Java (`record`) lo hacen por ti si usas esa forma; con una clase normal de Python verías algo como `<__main__.Punto object at 0x…>`.")

== Métodos y funciones asociadas

Los métodos se definen en un `impl` y reciben siempre una forma de `self`:

- `&self`: presta la instancia solo para leer (lo más habitual).
- `&mut self`: la presta con permiso de escritura.
- `self`: _consume_ la instancia; no la podrás usar después.

Las funciones sin `self` son _funciones asociadas_ (como `String::from`) y se llaman con `::`. Suelen ser constructores.

#codigo("es-c4", ejecutable: true, ```rust
#[derive(Debug)]
struct Rectangulo {
    ancho: u32,
    alto: u32,
}

impl Rectangulo {
    fn cuadrado(lado: u32) -> Self {
        Self { ancho: lado, alto: lado }
    }

    fn area(&self) -> u32 {
        self.ancho * self.alto
    }

    fn ensanchar(&mut self, extra: u32) {
        self.ancho += extra;
    }

    fn cabe_en(&self, otro: &Rectangulo) -> bool {
        self.ancho <= otro.ancho && self.alto <= otro.alto
    }
}

fn main() {
    let mut r = Rectangulo::cuadrado(4);
    r.ensanchar(2);
    println!("{} {}", r.area(), r.cabe_en(&Rectangulo::cuadrado(10)));
}
```)

#reto("es-r2", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
struct C { n: u32 }

impl C {
    fn doble(&self) -> u32 { self.n * 2 }
}

fn main() {
    let c = C { n: 21 };
    println!("{}", c.doble());
}
```,
  respuesta: (imprime: "42"),
  explicacion: "`c.doble()` es azúcar de `C::doble(&c)`: Rust presta `c` automáticamente. Por eso no hace falta escribir `(&c).doble()`.")

#reto("es-r3", "senalar", "Este programa no compila. ¿En qué línea está el error? Escribe solo el número.",
  codigo: ```rust
struct Contador { n: u32 }

impl Contador {
    fn subir(&self) {
        self.n += 1;
    }
}

fn main() {
    let c = Contador { n: 0 };
    c.subir();
}
```,
  respuesta: (linea: 5),
  explicacion: "`&self` es un préstamo de solo lectura: no se puede modificar `self.n`. Hace falta `&mut self` (y entonces `c` en `main` tendría que ser `let mut c`).",
  pistas: ("Fíjate en qué permiso da `&self`.",))

#reto("es-r4", "arreglar", "Este método consume el rectángulo y luego no se puede seguir usando. Cámbialo para que solo lea.")

#reto("es-r5", "explicar", "Tienes `struct Usuario { nombre: String, correo: String }`. ¿Qué ganas y qué pierdes al hacer que una función reciba `Usuario` por valor, por `&Usuario` o por `&mut Usuario`?",
  explicacion: "Por valor, la función se queda con la propiedad: el llamador ya no puede usar el usuario (sirve para consumirlo o transformarlo). Con `&Usuario` solo lee y el llamador lo conserva: es lo normal. Con `&mut Usuario` puede modificarlo sin quedárselo, pero solo si nadie más lo está leyendo en ese momento.")

#ejercicio("es-e1", "Un rectángulo con métodos",
  enunciado: "Completa `Rectangulo`: la función asociada `nuevo(ancho, alto)`, el método `area()` y el método `es_cuadrado()`.",
  pistas: ("`es_cuadrado` compara dos campos.", "Los métodos de lectura usan `&self`."))

#ejercicio("es-e2", "Una cuenta que no se pasa de rosca",
  enunciado: "Completa `CuentaBancaria`: `nueva()` empieza con saldo 0; `ingresar(c)` suma; `retirar(c)` devuelve `Ok(())` y resta si hay saldo, o `Err` con un mensaje si no lo hay (sin dejar el saldo negativo). `saldo()` lo devuelve.",
  pistas: ("Comprueba el saldo antes de restar: con `u64`, restar de más desbordaría.", "`Result<(), String>` es el tipo de retorno de `retirar`."))

#ejercicio("es-e3", "Tipos distintos para unidades distintas",
  enunciado: "Completa las estructuras `Celsius` y `Fahrenheit` y la función `a_fahrenheit(c: Celsius) -> Fahrenheit` (f = c * 9 / 5 + 32).",
  pistas: ("Son estructuras tupla con un `f64`.",))

Una nota de revisión que enlaza con el capítulo 5: cuando una IA te entregue una estructura, mira si los campos que son `String` se piden y se devuelven _por valor_ sin necesidad, y si `pub` está en todos los campos por comodidad en lugar de exponer métodos.
