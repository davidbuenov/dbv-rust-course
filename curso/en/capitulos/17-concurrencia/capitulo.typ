#import "/comun/bloques.typ": *
#show: base

#capitulo("concurrencia", "Fearless concurrency", numero: 17)

Rust prevents _data races_ at compile time (two threads accessing the same thing, one of them writing, without coordination). It does not prevent _deadlocks_ or logic errors. That is why it is a good place to understand what the compiler checks and what it does not (chapter 5).

#atribucion("rust-book", "capítulo 16, «Fearless Concurrency»")

== Threads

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

`thread::spawn` runs a closure in another thread and returns a handle; `join` waits for it to finish and returns its value inside a `Result` (it is `Err` if the thread `panic`ked). Without `join`, the main thread could finish first and cut off the secondary one.

#reto("co2-r1", "predecir", "Does this program compile?",
  codigo: ```rust
use std::thread;

fn main() {
    let v = vec![1, 2, 3];
    let h = thread::spawn(|| println!("{:?}", v));
    h.join().ok();
}
```,
  respuesta: (compila: false),
  explicacion: "The closure only _borrows_ `v`, but the thread could outlive `main`. The compiler requires `move` so that the thread owns `v`. It is a data race avoided before running.",
  pistas: ("Who guarantees that `v` is still alive when the thread runs?",))

== Passing messages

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

A channel has a sender (`tx`) and a receiver (`rx`). Sending _moves_ the value: after sending it you cannot use it, and that prevents sharing it by accident. The receiver ends when _all_ the senders have been dropped (hence the `drop(tx)`). Messages can arrive in any order, so we sort before showing them.

== Shared state: `Arc<Mutex<T>>`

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

`Arc` is the thread-safe `Rc` (the counter is atomic). `Mutex` gives exclusive access: `lock()` returns a guard that releases the lock when dropped. `lock()` returns `Result` because a thread that `panic`ked holding the lock leaves it “poisoned”; many examples use `.unwrap()` there, and in real code you should decide what to do.

#reto("co2-r2", "predecir", "Does this program compile?",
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
  explicacion: "`Rc` is not safe between threads: its counter is not atomic, and the `Send` trait does not implement it. `Arc` is used. It is the compiler checking concurrency for you: change `Rc` to `Arc` and it compiles.",
  pistas: ("What trait does a type need to travel to another thread?",))

#reto("co2-r3", "predecir", "What does this program print?",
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
  explicacion: "Each thread adds its number (1, 2, 3 and 4) and the `Mutex` guarantees that the sums do not overwrite each other: 10 in total, in any order of execution.")

#reto("co2-r4", "explicar", "An AI “solves” a thread error by wrapping everything in `Arc<Mutex<...>>` and doing `lock().unwrap()` on every access. What do you look at?",
  explicacion: "Whether there was a simpler alternative (passing messages with a channel, or giving each thread its portion of data); whether the lock is held while doing something slow (it blocks the others); whether there are two locks taken in different order (deadlock risk, which the compiler does not detect); and what happens if a thread panics holding the lock (`unwrap` on a poisoned lock propagates the failure to everyone).")

#reto("co2-r5", "arreglar", "`sumar_en_hilos` tries to split the sum between two threads but does not compile. Fix it.")

#ejercicio("co2-e1", "A thread that computes",
  enunciado: "Complete `cuadrado_en_hilo(n: u64) -> u64`: it computes `n * n` in a new thread and returns the result. If the thread fails, it returns 0.",
  pistas: ("`thread::spawn(move || ...)` and `join()`.", "`unwrap_or(0)` on the `Result` of the `join`."))

#ejercicio("co2-e2", "Summing in parallel",
  enunciado: "Complete `suma_paralela(&[u64]) -> u64`: split the slice into two halves, sum each in a thread and return the total.",
  pistas: ("`std::thread::scope` lets you use borrows inside the threads.", "`split_at(len / 2)` splits the slice."))

#ejercicio("co2-e3", "Counting with a lock",
  enunciado: "Complete `contar(hilos: usize, veces: usize) -> usize`: launch `hilos` threads, each adds 1 to a shared counter `veces` times, and return the total.",
  pistas: ("`Arc<Mutex<usize>>`.", "The result must be `hilos * veces`."))
