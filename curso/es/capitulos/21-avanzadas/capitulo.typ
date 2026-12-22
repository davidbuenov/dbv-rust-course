#import "/comun/bloques.typ": *
#show: base

#capitulo("avanzadas", "Características avanzadas", numero: 21)

Un recorrido por herramientas que no necesitas el primer día pero que encontrarás leyendo código ajeno: `unsafe` (que ya viste desde el lado de la revisión en el capítulo 5), rasgos con tipos asociados, sobrecarga de operadores, tipos nuevos y macros. Para el estudio de una IA, aquí sí hace falta saber lo que tienes delante.

#atribucion("rust-book", "capítulo 20, «Advanced Features»")

== `unsafe`, desde dentro

#codigo("av-c1", ejecutable: true, ```rust
fn dividir_en_dos(v: &mut [i32], punto: usize) -> Option<(&mut [i32], &mut [i32])> {
    let len = v.len();
    if punto > len {
        return None;
    }
    let ptr = v.as_mut_ptr();
    // SAFETY: `punto <= len`, así que los dos trozos [0, punto) y [punto, len)
    // están dentro del slice original y no se solapan.
    unsafe {
        Some((
            std::slice::from_raw_parts_mut(ptr, punto),
            std::slice::from_raw_parts_mut(ptr.add(punto), len - punto),
        ))
    }
}

fn main() {
    let mut v = [1, 2, 3, 4, 5];
    if let Some((a, b)) = dividir_en_dos(&mut v, 2) {
        a[0] = 10;
        b[0] = 30;
    }
    println!("{v:?}");
}
```)

Este ejemplo reproduce lo que hace `split_at_mut` de la biblioteca estándar: el borrow checker no puede probar que dos préstamos mutables de trozos distintos no se solapan, pero tú sí. El bloque cumple lo que pedía el capítulo 5: es pequeño, tiene un comentario `SAFETY:` con la condición exacta (y se comprueba justo antes) y no se podía escribir de otra forma. Pero en código nuevo, usa `split_at_mut`.

#reto("av-r1", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
fn main() {
    let mut v = [1, 2, 3, 4];
    let (a, b) = v.split_at_mut(2);
    a[0] = b[1];
    println!("{:?}", v);
}
```,
  respuesta: (imprime: "[4, 2, 3, 4]"),
  explicacion: "`split_at_mut` hace por dentro lo mismo que el ejemplo con `unsafe`, pero ofreciendo una API segura. `a[0]` toma el valor de `b[1]`, que es `v[3]` = 4.")

#reto("av-r2", "explicar", "Una IA te entrega `static mut CONTADOR: u32` modificado desde varias funciones dentro de `unsafe`. ¿Qué problemas tiene y qué alternativas hay?",
  explicacion: "Acceder a un `static mut` desde varios hilos es una carrera de datos (comportamiento indefinido), y desde la edición 2024 hacer referencias a él es un error. Alternativas: `AtomicU32` para un contador, `Mutex` dentro de un `static` con `LazyLock`/`OnceLock`, o pasar el estado como parámetro. No hay un caso común que justifique `static mut`.")

== Tipos nuevos y operadores

#codigo("av-c2", ejecutable: true, ```rust
use std::ops::Add;

#[derive(Debug, Clone, Copy, PartialEq)]
struct Metros(f64);

impl Add for Metros {
    type Output = Metros;
    fn add(self, otro: Metros) -> Metros {
        Metros(self.0 + otro.0)
    }
}

type Resultado<T> = Result<T, String>;

fn medir(texto: &str) -> Resultado<Metros> {
    texto.parse::<f64>().map(Metros).map_err(|e| e.to_string())
}

fn main() {
    let total = Metros(1.5) + Metros(2.0);
    println!("{total:?} {:?}", medir("3.5"));
}
```)

El _newtype_ (`Metros(f64)`) crea un tipo distinto con el mismo contenido (como en el capítulo 6) y te deja implementar rasgos propios. `type` solo pone un alias: no crea un tipo nuevo. Los operadores son rasgos: `+` es `Add`, `*` es `Mul`, `==` es `PartialEq`.

#reto("av-r3", "senalar", "Este programa no compila. ¿En qué línea está el error? Escribe solo el número.",
  codigo: ```rust
#[derive(Debug)]
struct Metros(f64);

fn main() {
    let a = Metros(1.0);
    let b = Metros(2.0);
    println!("{:?}", a + b);
}
```,
  respuesta: (linea: 7),
  explicacion: "`Metros` no implementa `Add`, así que `+` no está definido. Hay que escribir `impl Add for Metros`.",
  pistas: ("¿Qué rasgo hay detrás del operador `+`?",))

#dialogo(
  ("baby", "contento", [He sumado la distancia y el tiempo: 109.58. ¡Récord del mundo!]),
  ("rust", "serio", [¿De qué? ¿De metrosegundos? Con números sueltos, ningún lenguaje te lo impide.]),
  ("baby", "duda", [¿Y en Rust sí?]),
  ("rust", [Si los envuelves: `struct Metros(f64)` y `struct Segundos(f64)` son tipos distintos, sin coste al ejecutar. Y con `Add` decides qué se puede sumar con qué.]),
)

#comparacion("av-k1", "Sumar metros con segundos", ```rust
use std::ops::Add;

#[derive(Debug, Clone, Copy)]
struct Metros(f64);

#[derive(Debug, Clone, Copy)]
struct Segundos(f64);

impl Add for Metros {
    type Output = Metros;
    fn add(self, otro: Metros) -> Metros {
        Metros(self.0 + otro.0)
    }
}

fn main() {
    let d = Metros(100.0) + Segundos(9.58);
    println!("{:?}", d);
}
```,
  compila: false,
  python: (```python
metros = 100.0
segundos = 9.58
print(metros + segundos)
```, "109.58\n"),
  javascript: (```javascript
const metros = 100.0;
const segundos = 9.58;
console.log(metros + segundos);
```, "109.58\n"),
  csharp: (```csharp
double metros = 100.0;
double segundos = 9.58;
Console.WriteLine(metros + segundos);
```, "109.58\n"),
  java: (```java
public class Main {
    public static void main(String[] args) {
        double metros = 100.0;
        double segundos = 9.58;
        System.out.println(metros + segundos);
    }
}
```, "109.58\n"),
  cpp: (```cpp
#include <iostream>

int main() {
    double metros = 100.0;
    double segundos = 9.58;
    std::cout << metros + segundos << "\n";
}
```, "109.58\n"),
  trampa: "Con un tipo nuevo (`struct Metros(f64)`), Rust distingue magnitudes que en memoria son el mismo `f64`, sin coste al ejecutar, y al implementar `Add` decides qué se puede sumar. `Metros + Segundos` no compila (error E0308). Con números sueltos, ningún lenguaje te impide sumar metros y segundos.")

== Macros

Una _macro_ genera código antes de compilar. `println!`, `vec!` y `assert_eq!` lo son (llevan `!`). Las macros declarativas se escriben con `macro_rules!`; las _procedurales_ (como `#[derive(...)]`) son programas que se ejecutan _en tu equipo mientras compilas_: otra razón para verificar las dependencias (capítulo 15).

#codigo("av-c3", ejecutable: true, ```rust
macro_rules! maximo {
    ($x:expr) => ($x);
    ($x:expr, $($resto:expr),+) => {{
        let a = $x;
        let b = maximo!($($resto),+);
        if a > b { a } else { b }
    }};
}

fn main() {
    println!("{}", maximo!(3, 9, 4));
}
```)

#reto("av-r4", "explicar", "Esta función usa `unsafe` para leer un número. ¿Qué dirías en la revisión?",
  codigo: ```rust
fn doble_cuadrado(n: i32) -> i32 {
    let p = &n as *const i32;
    let v = unsafe { *p };
    v * v * 2
}
```,
  explicacion: "El `unsafe` es innecesario: `n` ya es un valor accesible, y el puntero se crea a partir de una referencia válida, así que no aporta nada y no hay `SAFETY:` que explique por qué es correcto. Se sustituye por `n * n * 2` (y, si `n` viene de fuera, por `checked_mul` para evitar el desbordamiento). Un `unsafe` sin necesidad, sin comentario y sin tests de `miri` se rechaza.")

#ejercicio("av-e1", "Sumar vectores",
  enunciado: "Define `Vec2 { x: f64, y: f64 }` con `#[derive(Debug, PartialEq, Clone, Copy)]` y haz que `Vec2 + Vec2` sume componente a componente.",
  pistas: ("`impl std::ops::Add for Vec2`.",))

#ejercicio("av-e2", "Un alias con sentido",
  enunciado: "Completa `dividir(a: i32, b: i32) -> Resultado<i32>`, con el alias `type Resultado<T> = Result<T, String>`. Error si `b == 0`.",
  pistas: ("`checked_div` te evita el caso `i32::MIN / -1`.",))

#ejercicio("av-e3", "Una macro propia",
  enunciado: "Escribe la macro `minimo!` análoga a `maximo!` del texto (uno o más argumentos) y úsala en `menor_de_tres(a, b, c)`.",
  pistas: ("Cambia `>` por `<`.",))
