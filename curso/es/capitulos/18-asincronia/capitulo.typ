#import "/comun/bloques.typ": *
#show: base

#capitulo("asincronia", "Programación asíncrona", numero: 18)

La asincronía sirve para esperar muchas cosas a la vez (peticiones de red, ficheros) sin tener un hilo del sistema por cada una. En Rust, `async` y `await` forman parte del lenguaje, pero _no hay un ejecutor en la biblioteca estándar_: hay que añadir uno (`tokio`, `async-std`, `smol`). Por eso los ejemplos de este capítulo son para leer, salvo uno hecho a mano con la biblioteca estándar.

#atribucion("rust-book", "capítulo 17, «Fundamentals of Asynchronous Programming»")

== Futuros

#codigo("as-c1", ejecutable: false, ```rust
// Necesita un ejecutor, p. ej. tokio = { version = "1", features = ["full"] }
async fn saludar(nombre: &str) -> String {
    format!("hola, {nombre}")
}

#[tokio::main]
async fn main() {
    let f = saludar("ana"); // todavía no hace nada: es un futuro
    let texto = f.await;    // aquí se ejecuta
    println!("{texto}");
}
```)

Una función `async` no se ejecuta al llamarla: devuelve un _futuro_ (algo que _podrá_ dar un valor) y es inerte hasta que alguien lo `await`ea o lo entrega a un ejecutor. Es la misma idea de los iteradores perezosos (capítulo 14).

#reto("as-r1", "explicar", "¿Qué imprime este programa y por qué?\n\n`async fn f() { println!(\"dentro\"); }`\n`fn main() { let _x = f(); println!(\"fuera\"); }`",
  explicacion: "Solo imprime «fuera»: `f()` crea un futuro, pero nadie lo ejecuta (ni siquiera hay un ejecutor). El cuerpo de una función `async` no corre hasta que se hace `await` dentro de un ejecutor.")

#dialogo(
  ("baby", "susto", [¡He llamado a mi función `async` y no ha hecho nada!]),
  ("rust", [Porque un futuro es perezoso: es una receta, no la comida. Hasta que alguien lo espera con `.await`, o un ejecutor como Tokio lo mueve, no pasa nada.]),
  ("baby", "duda", [En JavaScript, en cuanto llamo a la función, empieza.]),
  ("rust", "contento", [Y en Python no, como aquí. Cada uno tiene su carácter. Yo, por ejemplo, tampoco empiezo hasta el segundo café.]),
)

#comparacion("as-k1", "Llamar a una función asíncrona", ```rust
async fn saludar() {
    println!("hola desde async");
}

fn main() {
    let _futuro = saludar();
    println!("el futuro existe, pero no se ha ejecutado");
}
```,
  salida: "el futuro existe, pero no se ha ejecutado\n",
  python: (```python
async def saludar():
    print("hola desde async")


corrutina = saludar()
print("la corrutina existe, pero no se ha ejecutado")
corrutina.close()
```, "la corrutina existe, pero no se ha ejecutado\n"),
  javascript: (```javascript
async function saludar() {
    console.log("hola desde async");
}

saludar();
console.log("la promesa ya se ha puesto en marcha");
```, "hola desde async\nla promesa ya se ha puesto en marcha\n"),
  csharp: (```csharp
var tarea = Saludar();
Console.WriteLine("la tarea ya se ha puesto en marcha");
await tarea;

static async Task Saludar()
{
    Console.WriteLine("hola desde async");
    await Task.CompletedTask;
}
```, "hola desde async\nla tarea ya se ha puesto en marcha\n"),
  trampa: "Un futuro de Rust es perezoso: llamar a una función `async` no ejecuta nada hasta que alguien lo espera con `.await` o un ejecutor lo sondea. En JavaScript y C#, llamar a la función ya la pone en marcha hasta su primer `await`; en Python, como en Rust, la corrutina no arranca sola.")

== Qué hace un ejecutor

Un ejecutor llama repetidamente a `poll` sobre cada futuro: si está listo, devuelve `Ready(valor)`; si no, `Pending`, y el futuro avisa con un `Waker` cuando merece la pena volver a intentarlo. Se puede ver en pequeño con la biblioteca estándar:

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
    // SAFETY: el despertador no usa el puntero de datos, así que ninguna
    // función de la tabla lo desreferencia.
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

Aquí hay un `unsafe` con su comentario `SAFETY:` (capítulo 5): construir un `Waker` a mano es una de las cosas que solo se puede hacer así. En la práctica, nadie lo escribe: lo hace el ejecutor.

#reto("as-r2", "explicar", "En el ejemplo anterior, `CuentaAtras(3)` necesita 4 llamadas a `poll`. ¿Por qué 4 y no 3, y cuántas haría `CuentaAtras(0)`?",
  explicacion: "Con `CuentaAtras(n)` hay `n` respuestas `Pending` (cada una resta 1) y una última `Ready`: n + 1 llamadas. Con `CuentaAtras(0)` el primer `poll` ya devuelve `Ready`: una sola llamada.")

== Cuándo usar async y cuándo hilos

- *Hilos*: trabajo que usa la CPU (cálculos), pocos hilos, código más simple.
- *Async*: muchísimas esperas de entrada/salida (miles de conexiones). Cada tarea es mucho más barata que un hilo.
- *Mezclar* ambos es posible, pero no hay que bloquear un ejecutor con trabajo largo: se pierde el beneficio.

#reto("as-r3", "explicar", "Una IA te entrega un servidor con `async` en el que cada petición hace un cálculo de 2 segundos de CPU dentro de una función `async`. ¿Qué problema hay?",
  explicacion: "Una tarea async solo cede el turno en cada `await`. Un cálculo largo sin `await` bloquea el hilo del ejecutor y retrasa a todas las demás tareas que corren en él. Los cálculos pesados deben ir a un hilo aparte (en `tokio`, `spawn_blocking`) o a un grupo de hilos.")

#ejercicio("as-e1", "Una cuenta atrás perezosa",
  enunciado: "Completa `intentos(n: u32) -> u32`: cuántas llamadas a `poll` hace una cuenta atrás desde `n` hasta despegar (n + 1). Con desbordamiento seguro: si `n + 1` no cabe, devuelve `u32::MAX`.",
  pistas: ("`checked_add` o `saturating_add`.",))

#ejercicio("as-e2", "Mejor un hilo o un futuro",
  enunciado: "Completa `recomendar(esperas_de_red: u32, trabajo_cpu: bool) -> &'static str`: devuelve `\"hilos\"` si hay trabajo de CPU, `\"async\"` si no lo hay y las esperas pasan de 100, y `\"hilos\"` en el resto de los casos.",
  pistas: ("La CPU decide primero.",))
