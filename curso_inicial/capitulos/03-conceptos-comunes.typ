#import "../estilos.typ": *

= Conceptos comunes de programación

Este capítulo cubre los bloques de construcción presentes en casi cualquier lenguaje de programación y cómo Rust los diseña con foco en la seguridad, la claridad y el rendimiento sin coste añadido.

== Variables, mutabilidad y sombreado (*shadowing*)

=== Inmutabilidad por defecto

En Rust, las variables declaradas con `let` son *inmutables por defecto*. Si intentas reasignar una variable sin `mut`, el compilador detendrá la compilación:

#etiqueta-compila(ok: false)
```rust
fn main() {
    let x = 5;
    println!("El valor de x es: {x}");
    x = 6; // Error E0384: no se puede asignar dos veces a una variable inmutable
}
```

Esta decisión no es un capricho: cuando lees una variable sin `mut`, tienes la garantía verificada por el compilador de que su valor no cambiará en ninguna parte del bloque. Cuando sí necesitas mutar su valor, lo expresas explícitamente con `let mut`:

#etiqueta-compila(ok: true)
```rust
fn main() {
    let mut x = 5;
    println!("El valor de x es: {x}");
    x = 6;
    println!("Ahora el valor de x es: {x}");
}
```

=== Constantes (`const`)

Las constantes son siempre inmutables (no admiten `mut`), requieren anotación explícita de tipo, pueden declararse en cualquier ámbito (incluido el global) y deben evaluarse en tiempo de compilación:

```rust
const SEGUNDOS_EN_TRES_HORAS: u32 = 60 * 60 * 3;
```

=== Sombreado (*shadowing*)

Puedes declarar una nueva variable con el mismo nombre que una anterior mediante `let`. La nueva variable *sombrea* a la anterior dentro de su ámbito:

```rust
fn main() {
    let espacios = "   ";           // Tipo: &str
    let espacios = espacios.len();  // Tipo: usize (¡puede cambiar de tipo!)
    println!("Número de espacios: {espacios}");
}
```

#atencion(titulo: "Diferencia entre shadowing y let mut")[
  Con `let mut` modificas el valor de la *misma* variable y *no puedes cambiar su tipo* (`let mut s = "   "; s = s.len();` no compila). Con *shadowing* (`let`) creas una nueva variable, por lo que puedes cambiar tanto el tipo como la mutabilidad manteniendo un nombre limpio.
]

== Tipos de datos

Rust es un lenguaje de *tipado estático*: el compilador debe conocer el tipo de todas las variables en tiempo de compilación, aunque casi siempre puede inferirlo automáticamente.

=== Tipos escalares

Representan un único valor. Rust tiene cuatro tipos escalares primarios:

#table(
  columns: (auto, auto, 1fr),
  table.header([Categoría], [Tipos], [Notas clave]),
  [*Enteros con signo*], [`i8`, `i16`, `i32`, `i64`, `i128`, `isize`], [Por defecto `i32`. `isize` depende de la arquitectura (64 bits en sistemas modernos).],
  [*Enteros sin signo*], [`u8`, `u16`, `u32`, `u64`, `u128`, `usize`], [`usize` se usa para índices de colecciones y tamaños en memoria.],
  [*Punto flotante*], [`f32`, `f64`], [Estándar IEEE-754. Por defecto `f64` (doble precisión).],
  [*Booleano*], [`bool`], [Valores `true` y `false` (ocupa 1 byte).],
  [*Carácter*], [`char`], [Comillas simples `'a'`, `'ñ'`, `'🦀'`. Ocupa *4 bytes* (valor escalar Unicode).],
)

#nota(titulo: "Desbordamiento de enteros (Integer Overflow)")[
  En modo *debug* (`cargo build`), Rust inserta comprobaciones de desbordamiento y lanza `panic!` si un `u8` pasa de `255` a `256`. En modo *release* (`cargo build --release`), por rendimiento, Rust realiza aritmética modular (*two's complement wrapping*: `255 + 1` pasa a `0`). Cuando necesites comportamiento determinista en cualquier perfil, usa los métodos explícitos `wrapping_*`, `checked_*`, `overflowing_*` o `saturating_*`.
]

=== Tipos compuestos: tuplas y arrays

- *Tuplas:* agrupan varios valores de tipos potencialmente distintos con longitud fija. Se desestructuran por patrón o se acceden por índice de punto (`t.0`, `t.1`). La tupla vacía `()` se denomina *tipo unidad* (*unit type*) y representa la ausencia de valor significativo.
- *Arrays (`[T; N]`):* todos los elementos comparten el mismo tipo `T` y su longitud `N` es fija en tiempo de compilación. Se almacenan en el *stack*.

```rust
fn main() {
    // Tupla y desestructuración
    let persona: (&str, u8, f64) = ("Elena", 31, 1.68);
    let (nombre, edad, _) = persona;
    println!("{nombre} tiene {edad} años y mide {} m", persona.2);

    // Array de longitud fija en el stack
    let dias = ["lun", "mar", "mié", "jue", "vie"];
    let ceros = [0; 5]; // Equivale a [0, 0, 0, 0, 0]
    println!("Primer día: {}, ceros: {:?}", dias[0], ceros);
}
```

Si intentas acceder a un índice fuera de los límites de un array (`dias[10]`), Rust detiene la ejecución de inmediato con `panic!` en lugar de leer memoria inválida como ocurre en C o C++.

== Funciones: sentencias frente a expresiones

En Rust, los nombres de funciones y variables siguen la convención `snake_case`. En la firma de una función *siempre* debes declarar el tipo de cada parámetro y, si devuelve algo distinto de `()`, el tipo de retorno tras `->`:

```rust
fn sumar_uno(x: i32) -> i32 {
    x + 1 // Sin punto y coma: es la expresión devuelta
}
```

Comprender la distinción entre *sentencias* (*statements*) y *expresiones* (*expressions*) es fundamental en Rust:

- *Sentencia:* realiza una acción y *no devuelve valor*. Ejemplos: `let y = 6;` o la definición de una función. Por eso `let x = (let y = 6);` no compila en Rust.
- *Expresión:* se evalúa a un valor. Ejemplos: `5 + 6`, una llamada a función, una macro, o un bloque `{ ... }` cuya última línea *no lleva punto y coma*.

```rust
fn main() {
    let resultado = {
        let base = 3;
        base * 2 + 1 // Sin ';': el bloque se evalúa a 7
    };
    println!("Resultado: {}", sumar_uno(resultado)); // 8
}
```

#atencion(titulo: "Un punto y coma cambia una expresión en sentencia")[
  Si escribes `x + 1;` al final de `sumar_uno`, conviertes la expresión en una sentencia que evalúa a `()`, provocando un error de tipos (`expected i32, found ()`). También puedes usar `return` para retornos anticipados.
]

== Comentarios

Rust ofrece comentarios de línea (`//`), de bloque (`/* ... */`) y comentarios de documentación (`///` y `//!`), que generan documentación HTML automática con `cargo doc` e incluso compilan y ejecutan los ejemplos de código incrustados (Capítulo 14).

== Control de flujo

=== `if` es una expresión

La condición de un `if` debe ser estrictamente `bool` (Rust no convierte enteros o cadenas a booleanos automáticamente). Además, como `if` es una expresión, puede usarse a la derecha de `let`, siempre que todas las ramas devuelvan el mismo tipo:

```rust
fn clasificar_temperatura(grados: i32) -> &'static str {
    let estado = if grados < 10 {
        "frío"
    } else if grados <= 25 {
        "templado"
    } else {
        "calor"
    };
    estado
}
```

=== Bucles: `loop`, `while` y `for`

Rust dispone de tres construcciones de repetición:

+ *`loop`:* bucle infinito que puede *devolver un valor* mediante `break valor;` y admite etiquetas (`'externo: loop`) para romper bucles anidados específicos.
+ *`while`:* repite mientras se cumpla una condición booleana.
+ *`for`:* la forma más segura, idiomática y rápida de iterar sobre colecciones y rangos (`1..5` excluye el 5; `1..=5` lo incluye), ya que elimina errores de índice y comprobaciones redundantes.

```rust
fn main() {
    // 1. loop devolviendo un valor
    let mut contador = 0;
    let doble = loop {
        contador += 1;
        if contador == 10 {
            break contador * 2;
        }
    };
    println!("Doble: {doble}");

    // 2. for con rango invertido
    for n in (1..=3).rev() {
        println!("{n}...");
    }
    println!("¡Despegue!");
}
```

#quiz(titulo: "Autoevaluación · Capítulo 3")[
  + ¿Compila este fragmento? Si compila, ¿qué imprime?
    ```rust
    let x = 1;
    {
        let x = x + 2;
        println!("{x}");
    }
    println!("{x}");
    ```
  + ¿Por qué falla `let y = if true { 5 } else { "cinco" };`?
  + ¿Qué devuelve la función `fn f(x: i32) -> i32 { x + 1; }` y por qué el compilador la rechaza?
]

#ejercicio(titulo: "Ejercicios propuestos del Capítulo 3")[
  + Escribe funciones para convertir temperaturas entre grados Celsius y Fahrenheit usando `f64`.
  + Implementa una función `fibonacci(n: u32) -> u64` iterativa que calcule el $n$-ésimo número de Fibonacci sin recursión exponencial.
  + Usa bucles `for` y un array de cadenas para imprimir las estrofas de una canción acumulativa sin repetir texto manualmente.
]
