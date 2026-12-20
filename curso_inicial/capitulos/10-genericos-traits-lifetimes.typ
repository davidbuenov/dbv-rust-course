#import "../estilos.typ": *

= Tipos genéricos, Traits y Lifetimes

En este capítulo abordamos las tres herramientas de abstracción más poderosas de Rust: los *tipos genéricos* (reutilización de código sin penalización de rendimiento), los *traits* (definición de comportamiento compartido) y los *lifetimes* (validación en compilación de la duración de las referencias).

== Tipos genéricos y monomorfización

Los genéricos permiten escribir funciones, estructuras, enumeraciones y métodos parametrizados por tipos abstractos como `T` o `U`:

```rust
struct Punto<T, U> {
    x: T,
    y: U,
}

impl<T, U> Punto<T, U> {
    fn mezclar<V, W>(self, otro: Punto<V, W>) -> Punto<T, W> {
        Punto { x: self.x, y: otro.y }
    }
}

fn mayor<T: PartialOrd>(lista: &[T]) -> &T {
    let mut max = &lista[0];
    for item in lista {
        if item > max {
            max = item;
        }
    }
    max
}
```

#principio("Abstracción de coste cero: Monomorfización")[
  Al compilar código genérico, `rustc` inspecciona todos los tipos concretos con los que se invoca (por ejemplo `mayor::<i32>` y `mayor::<char>`) y genera código máquina especializado para cada uno. El resultado es tan rápido como si hubieras escrito cada versión a mano, sin *boxing* ni despacho dinámico.
]

== Traits: definir comportamiento compartido

Un *trait* describe un conjunto de métodos que un tipo debe implementar (conceptualmente parecido a las *interfaces* de otros lenguajes, pero más expresivo y componible):

```rust
pub trait Resumible {
    fn autor(&self) -> String;

    // Implementación por defecto que puede llamar a otros métodos del trait
    fn resumir(&self) -> String {
        format!("(Leer más de {}...)", self.autor())
    }
}

pub struct Articulo {
    pub titular: String,
    pub autor: String,
}

impl Resumible for Articulo {
    fn autor(&self) -> String {
        self.autor.clone()
    }
}
```

=== Regla de coherencia (*Orphan Rule*)

Puedes implementar un trait sobre un tipo únicamente si *al menos uno de los dos* (el trait o el tipo) es local a tu crate. Esta regla evita conflictos cuando dos crates externos intentaran implementar el mismo trait para el mismo tipo (por ejemplo, `Display` para `Vec<T>`).

=== Restricciones de traits (*Trait Bounds*) y cláusulas `where`

```rust
use std::fmt::{Debug, Display};

// Sintaxis compacta con `impl Trait`
pub fn notificar(item: &(impl Resumible + Display)) {
    println!("Última hora: {}", item.resumir());
}

// Sintaxis explícita y legible con cláusula `where` para múltiples genéricos
fn procesar<T, U>(t: &T, u: &U) -> i32
where
    T: Display + Clone,
    U: Clone + Debug,
{
    println!("t={t}, u={u:?}");
    0
}
```

También puedes implementar métodos de forma *condicional* solo cuando `T` cumple ciertos traits, o escribir *blanket implementations* como hace la biblioteca estándar (`impl<T: Display> ToString for T`).

== Validar referencias con *Lifetimes*

Un *lifetime* (tiempo de vida) es el ámbito durante el cual una referencia es válida. La mayoría de las veces Rust los infiere automáticamente, pero cuando existen varias referencias de entrada y una referencia de salida, debemos anotar explícitamente la relación entre ellas con nombres como `'a`:

```rust
// El resultado vivirá como mínimo tanto como el MENOR de los tiempos de vida de `x` e `y`
fn mas_larga<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() > y.len() { x } else { y }
}
```

#atencion(titulo: "Las anotaciones de lifetime NO cambian cuánto vive un valor")[
  Escribir `'a` *no extiende ni acorta* la vida real de ninguna variable en memoria. Únicamente describe al *borrow checker* la relación entre los tiempos de vida de varias referencias para que pueda verificar la seguridad en cada punto de llamada (es el equivalente formal del permiso de flujo `F` visto en el Capítulo 4).
]

=== Lifetimes en estructuras y elisión

Si un `struct` almacena una referencia, debe declarar su parámetro de lifetime para garantizar que la estructura nunca sobreviva al dato referenciado:

```rust
struct Extracto<'a> {
    parte: &'a str,
}
```

En muchos casos frecuentes no necesitas escribir `'a` gracias a las *tres reglas de elisión de lifetimes* del compilador:
+ Cada parámetro de referencia recibe su propio parámetro de lifetime distinto (`fn f<'a, 'b>(x: &'a str, y: &'b str)`).
+ Si hay exactamente *un* lifetime de entrada, se asigna a todos los lifetimes de salida.
+ Si es un método con `&self` o `&mut self`, el lifetime de `self` se asigna a todos los lifetimes de salida.

Si tras aplicar las tres reglas sigue habiendo ambigüedad en la salida (como en `mas_larga`), el compilador te pedirá anotaciones explícitas.

=== El lifetime especial `'static`

`'static` indica que la referencia afectada puede vivir durante *toda la ejecución del programa*. Todos los literales de cadena (`let s: &'static str = "hola";`) tienen lifetime `'static` porque se incrustan directamente en el binario. Antes de aceptar una sugerencia del compilador de añadir `'static`, pregúntate siempre si el problema real es una referencia colgante que debería devolverse por valor (`String`).

#inventario(3, "Ownership en Genéricos, Traits y Lifetimes (Brown)")[
  Un error común al diseñar APIs genéricas con lifetimes es atar *demasiados* parámetros al mismo `'a`:

  ```rust
  // Restrictivo innecesariamente: obliga a que `prefijo` viva tanto como el resultado
  fn buscar_con_prefijo<'a>(texto: &'a str, _prefijo: &'a str) -> &'a str { texto }

  // Correcto: solo `texto` se relaciona con el lifetime devuelto
  fn buscar_con_prefijo_ok<'a>(texto: &'a str, _prefijo: &str) -> &'a str { texto }
  ```

  Otro caso clásico: `impl Trait` en posición de retorno (`-> impl Resumible`) solo permite devolver *un único tipo concreto* en todas las ramas `if`/`match`; si necesitas devolver tipos distintos en tiempo de ejecución, necesitarás *trait objects* (`Box<dyn Resumible>`, Capítulo 18).
]

#quiz(titulo: "Autoevaluación · Capítulo 10")[
  + ¿Por qué la siguiente función compila sin necesidad de anotar `'a` explícitamente?
    `fn primera_palabra(s: &str) -> &str`
  + ¿Qué ocurre si intentas devolver desde una función `-> impl Display` un `i32` en la rama `if` y un `String` en la rama `else`?
  + ¿Por qué la *Orphan Rule* impide escribir `impl Display for Vec<i32>` en tu propio crate?
]
