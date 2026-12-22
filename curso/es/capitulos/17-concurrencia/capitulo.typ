#import "/comun/bloques.typ": *
#show: base

#capitulo("concurrencia", "Concurrencia sin miedo", numero: 17)

Rust impide en tiempo de compilación las _carreras de datos_ (dos hilos que acceden a lo mismo, uno escribiendo, sin coordinación). No impide los _bloqueos mutuos_ (_deadlocks_) ni los errores de lógica. Por eso es un buen sitio para entender qué comprueba el compilador y qué no (capítulo 5).

#atribucion("rust-book", "capítulo 16, «Fearless Concurrency»")

== Hilos

#codigo("co2-c1", ejecutable: true, ```rust
use std::thread;

fn main() {
    let manejador = thread::spawn(|| {
        let mut suma = 0u64;
        for i in 1..=100 {
            suma += i;
        }
        suma
    });

    let resultado = manejador.join();
    match resultado {
        Ok(s) => println!("suma = {s}"),
        Err(_) => println!("el hilo falló"),
    }
}
```)

`thread::spawn` ejecuta una closure en otro hilo y devuelve un manejador; `join` espera a que termine y devuelve su valor dentro de un `Result` (es `Err` si el hilo hizo `panic`). Sin `join`, el hilo principal podría terminar antes y cortar al secundario.

#reto("co2-r1", "predecir", "¿Compila este programa?",
  codigo: ```rust
use std::thread;

fn main() {
    let v = vec![1, 2, 3];
    let h = thread::spawn(|| println!("{:?}", v));
    h.join().ok();
}
```,
  respuesta: (compila: false),
  explicacion: "La closure solo _presta_ `v`, pero el hilo podría vivir más que `main`. El compilador exige `move` para que el hilo sea dueño de `v`. Es una carrera de datos evitada antes de ejecutar.",
  pistas: ("¿Quién garantiza que `v` sigue vivo cuando el hilo se ejecute?",))

== Pasar mensajes

#codigo("co2-c2", ejecutable: true, ```rust
use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    let mut hilos = Vec::new();
    for id in 0..3 {
        let tx = tx.clone();
        hilos.push(thread::spawn(move || {
            tx.send(id * 10).ok();
        }));
    }
    drop(tx);

    for h in hilos {
        h.join().ok();
    }

    let mut recibidos: Vec<i32> = rx.iter().collect();
    recibidos.sort();
    println!("{recibidos:?}");
}
```)

Un canal tiene un emisor (`tx`) y un receptor (`rx`). Enviar _mueve_ el valor: tras enviarlo no puedes usarlo, y eso evita compartirlo por accidente. El receptor termina cuando _todos_ los emisores se han soltado (por eso el `drop(tx)`). Los mensajes pueden llegar en cualquier orden, así que ordenamos antes de mostrar.

== Estado compartido: `Arc<Mutex<T>>`

#codigo("co2-c3", ejecutable: true, ```rust
use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let contador = Arc::new(Mutex::new(0));
    let mut hilos = Vec::new();

    for _ in 0..8 {
        let c = Arc::clone(&contador);
        hilos.push(thread::spawn(move || {
            for _ in 0..1000 {
                if let Ok(mut n) = c.lock() {
                    *n += 1;
                }
            }
        }));
    }
    for h in hilos {
        h.join().ok();
    }
    println!("{:?}", contador.lock().map(|n| *n));
}
```)

`Arc` es el `Rc` seguro para hilos (el contador es atómico). `Mutex` da acceso exclusivo: `lock()` devuelve un guardián que libera el cerrojo al soltarse. `lock()` devuelve `Result` porque un hilo que hizo `panic` con el cerrojo lo deja «envenenado»; muchos ejemplos usan `.unwrap()` ahí, y en código real conviene decidir qué hacer.

#reto("co2-r2", "predecir", "¿Compila este programa?",
  codigo: ```rust
use std::rc::Rc;
use std::thread;

fn main() {
    let a = Rc::new(5);
    let h = thread::spawn(move || println!("{a}"));
    h.join().ok();
}
```,
  respuesta: (compila: false),
  explicacion: "`Rc` no es seguro entre hilos: su contador no es atómico, y el rasgo `Send` no lo implementa. Se usa `Arc`. Es el compilador comprobando la concurrencia por ti: cambia `Rc` por `Arc` y compila.",
  pistas: ("¿Qué rasgo necesita un tipo para viajar a otro hilo?",))

#reto("co2-r3", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let total = Arc::new(Mutex::new(0));
    let hs: Vec<_> = (1..=4)
        .map(|i| {
            let t = Arc::clone(&total);
            thread::spawn(move || {
                if let Ok(mut n) = t.lock() { *n += i; }
            })
        })
        .collect();
    for h in hs { h.join().ok(); }
    println!("{}", *total.lock().unwrap());
}
```,
  respuesta: (imprime: "10"),
  explicacion: "Cada hilo suma su número (1, 2, 3 y 4) y el `Mutex` garantiza que las sumas no se pisen: 10 en total, en cualquier orden de ejecución.")

#reto("co2-r4", "explicar", "Una IA «resuelve» un error de hilos envolviendo todo en `Arc<Mutex<...>>` y haciendo `lock().unwrap()` en cada acceso. ¿Qué miras?",
  explicacion: "Si había una alternativa más simple (pasar mensajes con un canal, o dar a cada hilo su porción de datos); si el cerrojo se mantiene mientras se hace algo lento (bloquea a los demás); si hay dos cerrojos que se toman en distinto orden (riesgo de bloqueo mutuo, que el compilador no detecta); y qué pasa si un hilo hace panic con el cerrojo (`unwrap` sobre un cerrojo envenenado propaga el fallo a todos).")

#reto("co2-r5", "arreglar", "`sumar_en_hilos` intenta repartir la suma entre dos hilos pero no compila. Arréglalo.")

#ejercicio("co2-e1", "Un hilo que calcula",
  enunciado: "Completa `cuadrado_en_hilo(n: u64) -> u64`: calcula `n * n` en un hilo nuevo y devuelve el resultado. Si el hilo falla, devuelve 0.",
  pistas: ("`thread::spawn(move || ...)` y `join()`.", "`unwrap_or(0)` sobre el `Result` del `join`."))

#ejercicio("co2-e2", "Sumar en paralelo",
  enunciado: "Completa `suma_paralela(&[u64]) -> u64`: parte el slice en dos mitades, suma cada una en un hilo y devuelve el total.",
  pistas: ("`std::thread::scope` permite usar préstamos dentro de los hilos.", "`split_at(len / 2)` parte el slice."))

#ejercicio("co2-e3", "Contar con un cerrojo",
  enunciado: "Completa `contar(hilos: usize, veces: usize) -> usize`: lanza `hilos` hilos, cada uno suma 1 a un contador compartido `veces` veces, y devuelve el total.",
  pistas: ("`Arc<Mutex<usize>>`.", "El resultado debe ser `hilos * veces`."))

#dialogo(
  ("baby", "contento", [Cuatro hilos sumando a la vez en Java. ¡Cuatro veces más rápido!]),
  ("rust", "duda", [¿Y cuánto te ha dado?]),
  ("baby", "susto", [La primera vez 3712, la segunda 3998… ¡Java está borracho!]),
  ("rust", "serio", [Es una carrera de datos. En Rust ese código no compila: para compartir el contador entre hilos tienes que decir cómo (`Arc<Mutex<T>>` o un atómico). El compilador vigila por ti.]),
)

#comparacion("co2-k1", "Sumar desde varios hilos", ```rust
use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let total = Arc::new(Mutex::new(0));
    let mut hilos = Vec::new();
    for _ in 0..4 {
        let total = Arc::clone(&total);
        hilos.push(thread::spawn(move || {
            for _ in 0..1000 {
                *total.lock().unwrap() += 1;
            }
        }));
    }
    for h in hilos {
        h.join().unwrap();
    }
    println!("{}", *total.lock().unwrap());
}
```,
  salida: "4000\n",
  python: (```python
import threading

total = 0
cerrojo = threading.Lock()


def sumar():
    global total
    for _ in range(1000):
        with cerrojo:
            total += 1


hilos = [threading.Thread(target=sumar) for _ in range(4)]
for h in hilos:
    h.start()
for h in hilos:
    h.join()
print(total)
```, "4000\n"),
  csharp: (```csharp
int total = 0;
var hilos = new List<Thread>();
for (int i = 0; i < 4; i++)
{
    var h = new Thread(() =>
    {
        for (int j = 0; j < 1000; j++) Interlocked.Increment(ref total);
    });
    hilos.Add(h);
    h.Start();
}
foreach (var h in hilos) h.Join();
Console.WriteLine(total);
```, "4000\n"),
  java: (```java
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        AtomicInteger total = new AtomicInteger();
        Thread[] hilos = new Thread[4];
        for (int i = 0; i < 4; i++) {
            hilos[i] = new Thread(() -> {
                for (int j = 0; j < 1000; j++) total.incrementAndGet();
            });
            hilos[i].start();
        }
        for (Thread h : hilos) h.join();
        System.out.println(total.get());
    }
}
```, "4000\n"),
  cpp: (```cpp
#include <iostream>
#include <mutex>
#include <thread>
#include <vector>

int main() {
    int total = 0;
    std::mutex m;
    std::vector<std::thread> hilos;
    for (int i = 0; i < 4; i++) {
        hilos.emplace_back([&] {
            for (int j = 0; j < 1000; j++) {
                std::lock_guard<std::mutex> g(m);
                total++;
            }
        });
    }
    for (auto& h : hilos) h.join();
    std::cout << total << "\n";
}
```, "4000\n"),
  trampa: "Todos dan 4000 porque todos protegen el contador. La diferencia: en Rust, quitar el `Mutex` no compila (el compilador rechaza la carrera de datos); en Python, C#, Java o C++, el código sin cerrojo compila, se ejecuta y da un resultado distinto cada vez.")
