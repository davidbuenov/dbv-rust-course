#import "../estilos.typ": *

= Concurrencia sin miedo

La programación concurrente y paralela suele ser fuente de errores sutiles y difíciles de reproducir (*data races*, interbloqueos). En Rust, el mismo sistema de *Ownership* y tipos que garantiza la seguridad de memoria convierte la mayoría de los errores de concurrencia en *errores de compilación*: de ahí el lema *Fearless Concurrency* (concurrencia sin miedo).

== Ejecutar código en paralelo con hilos (`std::thread`)

La biblioteca estándar utiliza el modelo de hilos del sistema operativo 1:1. Se crean con `thread::spawn`, y para transferir variables locales al nuevo hilo debemos añadir `move` al closure para que el hilo sea propietario de los datos (evitando que el hilo principal los libere antes de tiempo):

```rust
use std::thread;
use std::time::Duration;

fn main() {
    let datos = vec![10, 20, 30];

    let manejador = thread::spawn(move || {
        for x in datos {
            println!("Hilo secundario procesando: {x}");
            thread::sleep(Duration::from_millis(10));
        }
    });

    println!("Hilo principal trabajando en paralelo...");
    manejador.join().unwrap(); // Espera a que termine el hilo secundario
}
```

== Paso de mensajes con canales (`std::sync::mpsc`)

Siguiendo el principio *«No te comuniques compartiendo memoria; comparte memoria comunicándote»*, Rust provee canales *multiple producer, single consumer* (`mpsc`):

```rust
use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();
    let tx_clon = tx.clone(); // Segundo productor

    thread::spawn(move || {
        let mensaje = String::from("Hola desde productor 1");
        tx.send(mensaje).unwrap();
        // `mensaje` se ha MOVIDO al canal: imposible modificarlo aquí tras enviarlo
    });

    thread::spawn(move || {
        tx_clon.send(String::from("Hola desde productor 2")).unwrap();
    });

    for recibido in rx {
        println!("Recibido: {recibido}");
    }
}
```

Observa la elegancia del *Ownership*: al llamar a `tx.send(mensaje)`, la propiedad de `mensaje` se transfiere al canal. Es imposible que el hilo emisor vuelva a leer o modificar ese `String` mientras el receptor lo procesa.

== Concurrencia con estado compartido: `Mutex<T>` y `Arc<T>`

Cuando varios hilos realmente necesitan mutar un estado común, combinamos:
- `Mutex<T>` (*mutual exclusion*): envuelve *los propios datos* (no es un candado separado que puedas olvidar bloquear). Al llamar a `.lock()`, devuelve un guardia `MutexGuard<T>` que implementa `Deref` y libera el candado automáticamente en `Drop`.
- `Arc<T>` (*Atomically Reference Counted*): la versión segura para hilos de `Rc<T>`, que usa operaciones atómicas de CPU para actualizar el contador de referencias.

```rust
use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let contador = Arc::new(Mutex::new(0));
    let mut hilos = vec![];

    for _ in 0..10 {
        let contador = Arc::clone(&contador);
        let h = thread::spawn(move || {
            let mut num = contador.lock().unwrap();
            *num += 1;
        }); // El candado se libera automáticamente al salir `num` de ámbito
        hilos.push(h);
    }

    for h in hilos {
        h.join().unwrap();
    }

    println!("Resultado final: {}", *contador.lock().unwrap()); // 10
}
```

#atencion(titulo: "Lo que Rust previene y lo que aún debes vigilar")[
  El compilador elimina por completo las *carreras de datos* (*data races*). Sin embargo, los *interbloqueos* (*deadlocks*: el hilo A espera al candado de B mientras B espera al de A) siguen siendo posibles en lógica de aplicación; mantén los bloqueos breves y adquiere múltiples `Mutex` siempre en un orden consistente.
]

== Concurrencia extensible: los traits `Send` y `Sync`

Sorprendentemente, casi toda la concurrencia de Rust vive en la biblioteca estándar y no en palabras clave del lenguaje, gracias a dos *marker traits* automáticos:

- *`Send`:* indica que la *propiedad* de un valor de tipo `T` puede transferirse con seguridad a otro hilo. Casi todos los tipos son `Send`, salvo excepciones como `Rc<T>` o punteros crudos.
- *`Sync`:* indica que es seguro acceder a `T` desde múltiples hilos simultáneamente mediante referencias inmutables (`&T` es `Send`). Por ejemplo, `Mutex<T>` es `Sync`, mientras que `RefCell<T>` no lo es.

Cualquier `struct` compuesto enteramente por tipos `Send` y `Sync` hereda automáticamente ambos traits sin escribir código extra.

#quiz(titulo: "Autoevaluación · Capítulo 16")[
  + ¿Por qué el compilador rechaza compartir un `Rc<Mutex<i32>>` entre varios hilos?
  + ¿Cómo garantiza `Mutex<T>` que nunca olvides liberar el candado aunque ocurra un retorno anticipado o un `panic!`?
  + ¿Cuál es la relación exacta entre `T: Sync` y `&T: Send`?
]
