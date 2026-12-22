#import "/comun/bloques.typ": *
#show: base

#capitulo("asincronia", "Asynchronous programming", numero: 18)

Asynchrony is for waiting on many things at once (network requests, files) without one operating system thread for each. In Rust, `async` and `await` are part of the language, but _there is no executor in the standard library_: you have to add one (`tokio`, `async-std`, `smol`). That is why the examples in this chapter are for reading, except one made by hand with the standard library.

#atribucion("rust-book", "capítulo 17, «Fundamentals of Asynchronous Programming»")

== Futures

#codigo("as-c1", ejecutable: false, ```rust
// It needs an executor, e.g. tokio = { version = "1", features = ["full"] }
async fn saludar(nombre: &str) -> String {
    format!("hola, {nombre}")
}

#[tokio::main]
async fn main() {
    let f = saludar("ana"); // it does nothing yet: it is a future
    let texto = f.await;    // this is where it runs
    println!("{texto}");
}
```)

An `async` function does not run when you call it: it returns a _future_ (something that _will be able to_ give a value) and is inert until someone `await`s it or hands it to an executor. It is the same idea as lazy iterators (chapter 14).

#reto("as-r1", "explicar", "What does this program print and why?\n\n`async fn f() { println!(\"dentro\"); }`\n`fn main() { let _x = f(); println!(\"fuera\"); }`",
  explicacion: "It only prints “fuera”: `f()` creates a future, but nobody runs it (there is not even an executor). The body of an `async` function does not run until it is `await`ed inside an executor.")

#dialogo(
  ("baby", "susto", [I called my `async` function and it did nothing!]),
  ("rust", [Because a future is lazy: it is a recipe, not the meal. Until someone awaits it with `.await`, or an executor like Tokio drives it, nothing happens.]),
  ("baby", "duda", [In JavaScript, as soon as I call the function, it starts.]),
  ("rust", "contento", [And in Python it does not, like here. Everyone has their own temperament. I, for one, do not start until the second coffee either.]),
)

#comparacion("as-k1", "Calling an async function", ```rust
async fn greet() {
    println!("hello from async");
}

fn main() {
    let _future = greet();
    println!("the future exists, but it has not run");
}
```,
  salida: "the future exists, but it has not run\n",
  python: (```python
async def greet():
    print("hello from async")


coroutine = greet()
print("the coroutine exists, but it has not run")
coroutine.close()
```, "the coroutine exists, but it has not run\n"),
  javascript: (```javascript
async function greet() {
    console.log("hello from async");
}

greet();
console.log("the promise has already started");
```, "hello from async\nthe promise has already started\n"),
  csharp: (```csharp
var task = Greet();
Console.WriteLine("the task has already started");
await task;

static async Task Greet()
{
    Console.WriteLine("hello from async");
    await Task.CompletedTask;
}
```, "hello from async\nthe task has already started\n"),
  trampa: "A Rust future is lazy: calling an `async` function runs nothing until someone awaits it with `.await` or an executor polls it. In JavaScript and C#, calling the function already starts it, up to its first `await`; in Python, as in Rust, the coroutine does not start by itself.")

== What an executor does

An executor repeatedly calls `poll` on each future: if it is ready, it returns `Ready(value)`; if not, `Pending`, and the future signals with a `Waker` when it is worth trying again. You can see it in miniature with the standard library:

#codigo("as-c2", ejecutable: true, ```rust
use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, RawWaker, RawWakerVTable, Waker};

struct CuentaAtras(u32);

impl Future for CuentaAtras {
    type Output = &'static str;

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Self::Output> {
        if self.0 == 0 {
            Poll::Ready("despegue")
        } else {
            self.0 -= 1;
            cx.waker().wake_by_ref();
            Poll::Pending
        }
    }
}

fn despertador_nulo() -> Waker {
    fn clonar(_: *const ()) -> RawWaker { RawWaker::new(std::ptr::null(), &VTABLE) }
    fn nada(_: *const ()) {}
    static VTABLE: RawWakerVTable = RawWakerVTable::new(clonar, nada, nada, nada);
    // SAFETY: the waker does not use the data pointer, so none
    // of the table functions dereferences it.
    unsafe { Waker::from_raw(RawWaker::new(std::ptr::null(), &VTABLE)) }
}

fn main() {
    let waker = despertador_nulo();
    let mut cx = Context::from_waker(&waker);
    let mut f = CuentaAtras(3);
    let mut intentos = 0;
    loop {
        intentos += 1;
        match Pin::new(&mut f).poll(&mut cx) {
            Poll::Ready(m) => {
                println!("{m} tras {intentos} intentos");
                break;
            }
            Poll::Pending => {}
        }
    }
}
```)

There is an `unsafe` here with its `SAFETY:` comment (chapter 5): building a `Waker` by hand is one of the things that can only be done this way. In practice, nobody writes it: the executor does.

#reto("as-r2", "explicar", "In the previous example, `CuentaAtras(3)` needs 4 calls to `poll`. Why 4 and not 3, and how many would `CuentaAtras(0)` make?",
  explicacion: "With `CuentaAtras(n)` there are `n` `Pending` answers (each subtracts 1) and a last `Ready`: n + 1 calls. With `CuentaAtras(0)` the first `poll` already returns `Ready`: a single call.")

== When to use async and when threads

- *Threads*: CPU-bound work (calculations), few threads, simpler code.
- *Async*: very many input/output waits (thousands of connections). Each task is much cheaper than a thread.
- *Mixing* both is possible, but you must not block an executor with long work: the benefit is lost.

#reto("as-r3", "explicar", "An AI hands you a server with `async` where each request does a 2-second CPU calculation inside an `async` function. What is the problem?",
  explicacion: "An async task only yields at each `await`. A long calculation without `await` blocks the executor's thread and delays all the other tasks running on it. Heavy calculations should go to a separate thread (in `tokio`, `spawn_blocking`) or to a thread pool.")

#ejercicio("as-e1", "A lazy countdown",
  enunciado: "Complete `intentos(n: u32) -> u32`: how many calls to `poll` a countdown from `n` to liftoff makes (n + 1). With safe overflow: if `n + 1` does not fit, it returns `u32::MAX`.",
  pistas: ("`checked_add` or `saturating_add`.",))

#ejercicio("as-e2", "Better a thread or a future",
  enunciado: "Complete `recomendar(esperas_de_red: u32, trabajo_cpu: bool) -> &'static str`: it returns `\"hilos\"` (threads) if there is CPU work, `\"async\"` if there is not and the waits exceed 100, and `\"hilos\"` in all other cases. The strings stay in Spanish because the tests compare them exactly.",
  pistas: ("The CPU decides first.",))
