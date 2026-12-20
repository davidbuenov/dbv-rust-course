#import "../estilos.typ": *

= Punteros inteligentes (*Smart Pointers*)

Una referencia ordinaria (`&T`) solo presta datos. Un *puntero inteligente* (*smart pointer*) es una estructura que se comporta como un puntero pero suele *poseer* los datos a los que apunta y mantiene metadatos o capacidades extra (como conteo de referencias o verificación de préstamos en tiempo de ejecución). De hecho, `String` y `Vec<T>` ya son punteros inteligentes. Técnicamente, implementan los traits `Deref` y `Drop`.

== `Box<T>`: almacenar datos en el *heap*

`Box<T>` es el puntero inteligente más sencillo: aloja un valor de tipo `T` en el *heap* y guarda únicamente el puntero en el *stack*. Sus tres usos principales son:
+ Tipos cuyo tamaño no se conoce en tiempo de compilación, como los *tipos recursivos*.
+ Transferir la propiedad de una estructura grande sin copiar sus bytes en el *stack*.
+ Poseer un valor únicamente por el trait que implementa (`Box<dyn Trait>`, Capítulo 18).

```rust
// Una lista enlazada recursiva requiere indirección con Box para tener tamaño finito
enum Lista {
    Cons(i32, Box<Lista>),
    Nil,
}

use Lista::{Cons, Nil};

fn main() {
    let lista = Cons(1, Box::new(Cons(2, Box::new(Cons(3, Box::new(Nil))))));
    let _ = lista;
}
```

== Tratar punteros inteligentes como referencias: el trait `Deref`

Implementar `Deref` permite personalizar el operador de desreferenciación `*` y habilita las *coerciones Deref* automáticas: por ejemplo, pasar `&String` donde se espera `&str`, o `&Box<String>` donde se espera `&str`, resolviéndose todo en compilación sin coste en tiempo de ejecución.

```rust
use std::ops::Deref;

struct MiCaja<T>(T);

impl<T> MiCaja<T> {
    fn new(x: T) -> Self { Self(x) }
}

impl<T> Deref for MiCaja<T> {
    type Target = T;
    fn deref(&self) -> &Self::Target {
        &self.0 // Rust traduce `*y` internamente a `*(y.deref())`
    }
}
```

== Limpieza determinista con el trait `Drop`

El trait `Drop` define qué código se ejecuta automáticamente cuando un valor sale de ámbito (patrón *RAII*: liberar memoria, cerrar ficheros, sockets o candados `Mutex`). Las variables se liberan en *orden inverso* al de su creación. Si necesitas liberar un valor antes del final del bloque, llama a la función estándar `std::mem::drop(valor)` (nunca `valor.drop()` manualmente, para evitar doble liberación).

== `Rc<T>`: propiedad compartida mediante conteo de referencias

En grafos o árboles compartidos, un mismo dato puede tener múltiples propietarios simultáneos dentro de un *único hilo*. `Rc<T>` (*Reference Counted*) mantiene un contador de cuántos dueños apuntan al valor y lo libera cuando el contador llega a cero:

```rust
use std::rc::Rc;

enum ListaCompartida {
    Cons(i32, Rc<ListaCompartida>),
    Nil,
}

fn main() {
    use ListaCompartida::{Cons, Nil};
    let a = Rc::new(Cons(5, Rc::new(Cons(10, Rc::new(Nil)))));
    let _b = Cons(3, Rc::clone(&a)); // Incrementa el contador en O(1), NO clona datos
    let _c = Cons(4, Rc::clone(&a));
    println!("Referencias activas a `a`: {}", Rc::strong_count(&a)); // 3
}
```

== `RefCell<T>` y el patrón de *Mutabilidad Interior*

A veces sabes que un código es seguro en tiempo de ejecución aunque el *borrow checker* estático no pueda probarlo (por ejemplo, en objetos *mock* de pruebas o estructuras compartidas `Rc<RefCell<T>>`). `RefCell<T>` traslada la comprobación de las reglas de préstamo de *tiempo de compilación* a *tiempo de ejecución*:
- `.borrow()` devuelve `Ref<T>` (préstamo inmutable).
- `.borrow_mut()` devuelve `RefMut<T>` (préstamo mutable).
- Si violas las reglas en ejecución (dos `borrow_mut()` simultáneos), `RefCell<T>` dispara `panic!` inmediatamente en lugar de causar corrupción de memoria.

#table(
  columns: (auto, auto, auto, auto),
  table.header([Tipo], [Propietarios], [Mutabilidad], [Verificación de préstamos]),
  [`Box<T>`], [Único], [Inmutable o mutable], [Compilación],
  [`Rc<T>`], [Múltiples (1 hilo)], [Solo inmutable], [Compilación],
  [`RefCell<T>`], [Único (1 hilo)], [Inmutable o *interior mutable*], [Ejecución (`panic!` si falla)],
  [`Arc<Mutex<T>>`], [Múltiples (multihilo)], [Interior mutable seguro], [Ejecución (bloqueo)],
)

== Ciclos de referencias y `Weak<T>`

Combinar `Rc<RefCell<T>>` puede crear *ciclos de referencias* (A apunta a B y B apunta a A) donde el contador fuerte nunca llega a 0, causando fugas de memoria (*memory leaks*, que Rust considera seguras en memoria aunque indeseables). Para relaciones no propietarias (como el puntero de un nodo hijo hacia su padre en un árbol), usa referencias débiles `Weak<T>` creadas con `Rc::downgrade(&rc)` y accedidas con `.upgrade() -> Option<Rc<T>>`.

#quiz(titulo: "Autoevaluación · Capítulo 15")[
  + ¿Por qué se recomienda escribir `Rc::clone(&a)` en lugar de `a.clone()`?
  + ¿Qué ocurre si llamas a `celda.borrow_mut()` dos veces en el mismo ámbito sobre un `RefCell<T>`?
  + ¿Por qué `Rc<T>` y `RefCell<T>` no son seguros para enviar entre varios hilos, y qué tipos los reemplazan en código multihilo?
]
