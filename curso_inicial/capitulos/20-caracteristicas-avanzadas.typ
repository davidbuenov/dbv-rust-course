#import "../estilos.typ": *

= Características avanzadas

A lo largo del curso hemos dominado el 95 % de Rust que utilizarás en el día a día. En este capítulo abordamos las herramientas avanzadas diseñadas para escenarios especializados: código `unsafe` e interoperabilidad con C, traits y tipos avanzados, punteros a función y el sistema de macros.

== Rust `unsafe`: los cinco superpoderes

El compilador es conservador por naturaleza y rechaza código de muy bajo nivel cuya seguridad depende de invariantes del hardware o de librerías C. Para esos casos existe el bloque `unsafe { ... }`, que *NO desactiva el borrow checker ni las comprobaciones de tipos*, sino que habilita exactamente *cinco capacidades*:

+ *Desreferenciar un puntero crudo* (`*const T` o `*mut T`).
+ *Llamar a una función o método `unsafe`* (incluidas funciones externas vía FFI `extern "C"`).
+ *Acceder o modificar una variable `static mut`*.
+ *Implementar un trait `unsafe`* (como `Send` o `Sync`).
+ *Acceder a campos de una `union`* (utilizada principalmente para interoperar con C).

```rust
use std::slice;

// Envoltorio SEGURO sobre una implementación interna `unsafe` (patrón idiomático)
fn dividir_en_dos_mut(valores: &mut [i32], mitad: usize) -> (&mut [i32], &mut [i32]) {
    let len = valores.len();
    let ptr = valores.as_mut_ptr();
    assert!(mitad <= len); // Garantiza la precondición antes del bloque unsafe

    unsafe {
        (
            slice::from_raw_parts_mut(ptr, mitad),
            slice::from_raw_parts_mut(ptr.add(mitad), len - mitad),
        )
    }
}
```

#nota(titulo: "Cambio importante en Rust Edition 2024: unsafe extern")[
  A partir de *Rust 2024*, los bloques de declaración de funciones externas FFI deben escribirse explícitamente como `unsafe extern "C" { ... }` para dejar claro que las firmas declaradas deben coincidir con la ABI externa. Además, los atributos no seguros como `#[unsafe(no_mangle)]` también requieren `unsafe(...)`.
]

#consejo(titulo: "Minimiza y encapsula siempre unsafe")[
  Mantén los bloques `unsafe` lo más pequeños posible, documenta sus invariantes en un comentario `// SAFETY: ...` y envuélvelos siempre dentro de una API segura verificada por pruebas (como hace la propia biblioteca estándar).
]

== Traits avanzados

- *Tipos asociados (`type Item;` en `Iterator`):* a diferencia de los parámetros genéricos (`trait Foo<T>`), un tipo asociado garantiza que un tipo solo puede implementar el trait *una única vez*, evitando anotaciones repetitivas en cada uso.
- *Sobrecarga de operadores y parámetros de tipo por defecto:* los traits de `std::ops` (como `Add<Rhs = Self>`) permiten sobrecargar `+`, `-`, `*`, etc.
- *Supertraits (`trait OutlinePrint: fmt::Display`):* exige que cualquier tipo que implemente `OutlinePrint` implemente también `Display`.
- *Patrón Newtype (`struct Envoltorio(Vec<String>);`):* permite sortear la *Orphan Rule* sin coste en tiempo de ejecución para implementar traits externos sobre tipos externos.

== Tipos avanzados

- *Alias de tipos (`type Kilometros = i32;`):* sinónimos útiles para acortar firmas largas como `type Resultado<T> = std::result::Result<T, std::io::Error>;`.
- *El tipo nunca (`!`, *Never Type*):* indica que una expresión nunca devuelve un valor (`return`, `continue`, `panic!`, `loop {}`), por lo que puede coercionarse a cualquier tipo en un brazo de `match`.
- *Tipos dinámicamente dimensionados (`DST`) y el trait `Sized`:* tipos como `str` o `dyn Trait` no tienen tamaño conocido en compilación y deben manipularse siempre detrás de un puntero (`&str`, `Box<dyn Trait>`). Por defecto todo genérico `<T>` lleva implícito `T: Sized`; escribe `T: ?Sized` si deseas relajar ese requisito.

== Punteros a función y devolución de closures

Además de los traits `Fn`/`FnMut`/`FnOnce`, Rust dispone del tipo puntero a función `fn(i32) -> i32`, que implementa los tres traits de closure. Para devolver un closure desde una función sin exponer su tipo anónimo, devuelve `impl Fn(i32) -> i32` (si hay una única implementación) o `Box<dyn Fn(i32) -> i32>` (si varía en ejecución).

== Macros: metaprogramación en compilación

Las macros escriben código Rust que genera más código Rust antes de comprobar tipos. Existen dos familias:

+ *Macros declarativas (`macro_rules!`):* funcionan por coincidencia de patrones sintácticos (similar a un `match` sobre tokens). Ejemplo simplificado de `vec!`:

```rust
#[macro_export]
macro_rules! mi_vec {
    ( $( $x:expr ),* ) => {
        {
            let mut temp_vec = Vec::new();
            $( temp_vec.push($x); )*
            temp_vec
        }
    };
}
```

+ *Macros procedimentales (*procedural macros*):* funciones Rust compiladas en un crate especial (`proc-macro = true`) que reciben y devuelven flujos de tokens (`TokenStream`), usando típicamente `syn` y `quote`. Existen en tres sabores:
  - *`#[derive(MiTrait)]`* (macros de derivación personalizadas, como `serde::Serialize`).
  - *Macros tipo atributo* (`#[route(GET, "/")]`).
  - *Macros tipo función* (`sql!(SELECT * FROM usuarios)`).

#quiz(titulo: "Autoevaluación · Capítulo 20")[
  + ¿Desactiva un bloque `unsafe { ... }` el *borrow checker* de Rust?
  + ¿Cuándo prefieres un *tipo asociado* en un trait en lugar de un *parámetro genérico* en el trait?
  + ¿Por qué el tipo nunca (`!`) permite que un brazo de `match` con `continue` o `panic!` conviva con otro brazo que devuelve `u32`?
]
