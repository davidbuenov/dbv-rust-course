#import "/comun/bloques.typ": *
#show: base

#capitulo("punteros", "Punteros inteligentes", numero: 16)

Un puntero inteligente es una estructura que se comporta como un puntero y, además, _posee_ lo que apunta y limpia al terminar. Ya conoces dos (`String` y `Vec`). Aquí aparecen `Box`, `Rc` y `RefCell`, justo los tipos con los que una IA «resuelve» errores del borrow checker (capítulo 5). Entenderlos es lo que te permite distinguir cuándo hacen falta de verdad.

#atribucion("rust-book", "capítulo 15, «Smart Pointers»")

== `Box<T>`: un valor en el montón

#codigo("pi-c1", ejecutable: true, ```rust
#[derive(Debug)]
enum Lista {
    Cons(i32, Box<Lista>),
    Fin,
}

use Lista::{Cons, Fin};

fn suma(l: &Lista) -> i32 {
    match l {
        Cons(n, resto) => n + suma(resto),
        Fin => 0,
    }
}

fn main() {
    let l = Cons(1, Box::new(Cons(2, Box::new(Cons(3, Box::new(Fin))))));
    println!("{}", suma(&l));
}
```)

Un tipo que se contiene a sí mismo tendría tamaño infinito; con `Box` el compilador sabe que ocupa el tamaño de un puntero. `Box` también sirve para guardar un valor grande sin copiarlo y para los objetos de rasgo (`Box<dyn Trait>`).

#reto("pi-r1", "predecir", "¿Compila este programa?",
  codigo: ```rust
enum Lista {
    Cons(i32, Lista),
    Fin,
}

fn main() {
    let _l = Lista::Fin;
}
```,
  respuesta: (compila: false),
  explicacion: "`Lista` contiene una `Lista` sin límite: tamaño infinito (error E0072, «recursive type has infinite size»). Con `Box<Lista>` sí compila.",
  pistas: ("¿Cuánto ocuparía `Cons`?",))

== `Rc<T>`: varios dueños

#codigo("pi-c2", ejecutable: true, ```rust
use std::rc::Rc;

fn main() {
    let datos = Rc::new(String::from("compartido"));
    println!("referencias: {}", Rc::strong_count(&datos));

    let a = Rc::clone(&datos);
    {
        let b = Rc::clone(&datos);
        println!("referencias: {} ({}, {})", Rc::strong_count(&datos), a, b);
    }
    println!("referencias: {}", Rc::strong_count(&datos));
}
```)

`Rc` (_reference counted_) permite varios dueños de lo mismo en un solo hilo. `Rc::clone` no copia los datos: aumenta un contador. Cuando el contador llega a cero, se liberan. Es de _solo lectura_: dentro de un `Rc` no puedes mutar.

#reto("pi-r2", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
use std::rc::Rc;

fn main() {
    let a = Rc::new(5);
    let b = Rc::clone(&a);
    let c = Rc::clone(&b);
    drop(b);
    println!("{}", Rc::strong_count(&a) + *c);
}
```,
  respuesta: (imprime: "7"),
  explicacion: "Hay tres dueños (`a`, `b`, `c`); `drop(b)` deja dos. El contador vale 2 y `*c` vale 5: 2 + 5 = 7.")

#dialogo(
  ("baby", "duda", [¿Y quién recoge la basura en Rust? ¿Tú?]),
  ("rust", "serio", [Nadie. Cada valor se libera cuando se va su dueño. Y si necesitas varios dueños, `Rc` lleva la cuenta.]),
  ("baby", "contento", [¡Como `shared_ptr` de C++!]),
  ("rust", [Como `shared_ptr`, con la misma pega: dos `Rc` que se apuntan entre sí no se liberan nunca. Para romper el círculo está `Weak`.]),
)

#comparacion("pi-k1", "Varios dueños, una cuenta", ```rust
use std::rc::Rc;

fn main() {
    let a = Rc::new(vec![1, 2, 3]);
    let b = Rc::clone(&a);
    println!("referencias: {}", Rc::strong_count(&a));
    drop(b);
    println!("referencias: {}", Rc::strong_count(&a));
}
```,
  salida: "referencias: 2\nreferencias: 1\n",
  python: (```python
import weakref


class Datos:
    pass


a = Datos()
b = a
weakref.finalize(a, print, "liberado")
del b
print("queda a")
del a
print("fin")
```, "queda a\nliberado\nfin\n"),
  cpp: (```cpp
#include <iostream>
#include <memory>
#include <vector>

int main() {
    auto a = std::make_shared<std::vector<int>>(std::vector<int>{1, 2, 3});
    auto b = a;
    std::cout << "referencias: " << a.use_count() << "\n";
    b.reset();
    std::cout << "referencias: " << a.use_count() << "\n";
}
```, "referencias: 2\nreferencias: 1\n"),
  trampa: "`Rc<T>` cuenta referencias, como `std::shared_ptr` de C++ o el propio CPython, y libera el valor en cuanto la cuenta llega a cero, sin recolector de basura. Java, C# y JavaScript usan un recolector: no sabes cuándo se libera algo. Como en C++, dos `Rc` que se apuntan entre sí no se liberan nunca; para eso está `Weak`.")

== `RefCell<T>`: mutar con comprobación en ejecución

#codigo("pi-c3", ejecutable: true, ```rust
use std::cell::RefCell;
use std::rc::Rc;

fn main() {
    let lista = Rc::new(RefCell::new(vec![1, 2]));
    let otra = Rc::clone(&lista);

    otra.borrow_mut().push(3);
    println!("{:?}", lista.borrow());

    let lectura = lista.borrow();
    println!("{}", lista.try_borrow_mut().is_err());
    println!("{}", lectura.len());
}
```)

`RefCell` mueve las reglas del préstamo de la compilación a la ejecución: si las incumples, hay `panic`. Combinado con `Rc` permite «varios dueños que además modifican», y es entonces cuando conviene preguntarse si el diseño no se podía simplificar.

#reto("pi-r3", "senalar", "Este programa no compila. ¿En qué línea está el error? Escribe solo el número.",
  codigo: ```rust
use std::rc::Rc;

fn main() {
    let a = Rc::new(vec![1, 2]);
    a.push(3);
    println!("{:?}", a);
}
```,
  respuesta: (linea: 5),
  explicacion: "Un `Rc` solo da acceso de lectura: puede haber otros dueños. Para modificar hay que envolver el valor en un `RefCell` (o usar `Rc::get_mut` si eres el único dueño).",
  pistas: ("¿Qué permiso da un `Rc` sobre su contenido?",))

== Ciclos y fugas

Un ciclo de `Rc` (A apunta a B y B a A) nunca llega a cero y la memoria no se libera: una _fuga_ de memoria. Rust la considera «segura» (no es un acceso inválido), así que el compilador no la impide. `Weak<T>` es una referencia que no suma al contador y evita el ciclo.

#reto("pi-r4", "explicar", "Una IA te entrega una estructura de árbol donde cada nodo es `Rc<RefCell<Nodo>>` y el hijo guarda otro `Rc` hacia el padre. ¿Qué problema tiene y cómo se arregla?",
  explicacion: "Padre e hijo se apuntan con `Rc`: ningún contador llega a cero y el árbol nunca se libera (fuga). El enlace hacia el padre debe ser `Weak<RefCell<Nodo>>`. Además, hay que revisar si hacía falta `RefCell` (mutación compartida) o bastaban referencias o un diseño por índices.")

#reto("pi-r5", "arreglar", "`Pila` guarda los valores en un `Vec` pero `ver_cima` devuelve una copia del `String`. Cambia su tipo de retorno para devolver una referencia y no copiar.")

#ejercicio("pi-e1", "Una pila con `Box`",
  enunciado: "Completa `Lista` (lista enlazada con `Box`): `nueva()`, `apilar(i32)`, `desapilar() -> Option<i32>` y `longitud()`.",
  pistas: ("`Option<Box<Nodo>>` representa «puede no haber siguiente».", "`take()` saca el valor de un `Option` dejando `None`."))

#ejercicio("pi-e2", "Un contador compartido",
  enunciado: "Completa `contador_compartido() -> (Rc<RefCell<u32>>, Rc<RefCell<u32>>)`: dos manejadores del mismo contador, que empieza en 0.",
  pistas: ("Crea uno y clónalo con `Rc::clone`.",))

#ejercicio("pi-e3", "Cuántos dueños",
  enunciado: "Completa `dueños(&Rc<String>) -> usize`: cuántos dueños tiene el valor en ese momento.",
  pistas: ("`Rc::strong_count`.",))
