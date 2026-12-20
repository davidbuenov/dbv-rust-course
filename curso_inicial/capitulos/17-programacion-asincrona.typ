#import "../estilos.typ": *

= Programación asíncrona: `async`, `await`, `Future` y `Stream`

Una de las grandes novedades de *The Rust Programming Language* actualizado a *Rust Edition 2024* es la incorporación de un capítulo completo dedicado a la programación asíncrona. Mientras que los hilos del Capítulo 16 son ideales para paralelismo intensivo en CPU, `async`/`await` permite gestionar decenas de miles de operaciones concurrentes limitadas por E/S (red, bases de datos, temporizadores) con un consumo mínimo de memoria.

== Futuros (`Future`) y la sintaxis `async` / `await`

Un *futuro* (*Future*) representa un valor que puede no estar listo todavía, pero que eventualmente se resolverá. A diferencia de las *Promises* en JavaScript, los futuros en Rust son *perezosos* (*lazy*): no hacen absolutamente nada hasta que alguien los consulta (*poll*) usando `.await` dentro de un *runtime* asíncrono (como `tokio`, `smol`, `async-std` o el crate didáctico `trpl` usado en el libro oficial).

```rust
use std::time::Duration;

// Una función `async fn` devuelve implícitamente un `impl Future<Output = T>`
async fn descargar_titulo(url: &str) -> String {
    // Simulamos una operación de red no bloqueante
    trpl::sleep(Duration::from_millis(50)).await;
    format!("Título simulado de {url}")
}

fn main() {
    // Rust no incluye un runtime async en std: lo invocamos explícitamente
    trpl::run(async {
        let titulo = descargar_titulo("https://www.rust-lang.org").await;
        println!("{titulo}");
    });
}
```

Cada punto `.await` marca un lugar donde la tarea puede *ceder el control* (*yield*) al ejecutor mientras espera la respuesta de E/S, permitiendo que el mismo hilo del sistema operativo avance otras tareas pendientes.

== Concurrencia con `async`: `join!`, `race` y canales asíncronos

Llamar a dos `.await` uno tras otro los ejecuta de forma *secuencial*. Para ejecutar múltiples futuros de forma *concurrente* dentro de un mismo hilo o grupo de hilos, utilizamos combinadores:

- *`join!` (o `join_all`):* espera a que *todos* los futuros terminen y devuelve una tupla o vector con sus resultados.
- *`race` (o `select!`):* ejecuta varios futuros en competencia y devuelve el resultado del *primero* que termine, cancelando limpiamente los demás al descartarlos (*drop*).
- *Canales asíncronos:* permiten comunicar tareas concurrentes con `rx.recv().await` sin bloquear el hilo del sistema operativo.

```rust
async fn consultar_concurrente() {
    let fut1 = descargar_titulo("https://doc.rust-lang.org/book/");
    let fut2 = descargar_titulo("https://rust-book.cs.brown.edu/");

    // Ambos futuros progresan concurrentemente
    let (res1, res2) = trpl::join(fut1, fut2).await;
    println!("Resultados:\n- {res1}\n- {res2}");
}
```

#atencion(titulo: "Nunca bloquees un hilo dentro de una función async")[
  Llamar a `std::thread::sleep(...)` o a operaciones síncronas pesadas dentro de un bloque `async` bloquea el hilo completo del ejecutor e impide que avancen las demás tareas. Usa siempre equivalentes asíncronos (`.await`) o delega el trabajo pesado de CPU a un pool de hilos bloqueantes (`spawn_blocking`).
]

== *Streams*: futuros en secuencia

Si un `Future<Output = T>` es el equivalente asíncrono de un único valor `T`, un *`Stream<Item = T>`* es el equivalente asíncrono de un `Iterator<Item = T>`: produce una secuencia de valores a lo largo del tiempo (mensajes de un WebSocket, filas de una consulta o eventos de un sensor). Se consumen con `while let Some(item) = stream.next().await` y admiten adaptadores como `.map`, `.filter`, `.throttle` y `.timeout`.

== Bajo el capó: `Future`, `Pin` y `Unpin`

Cuando compilas una función `async fn`, `rustc` la transforma en una *máquina de estados* compacta que implementa el trait estándar:

```rust
pub trait Future {
    type Output;
    fn poll(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Self::Output>;
}

pub enum Poll<T> {
    Ready(T),
    Pending,
}
```

¿Por qué aparece `Pin<&mut Self>`? Porque una máquina de estados generada por `async` puede guardar *referencias internas a sus propias variables locales* entre un `.await` y el siguiente (estructuras *autorreferenciales*). Si ese futuro se moviera a otra dirección de memoria, esas referencias internas quedarían colgantes. `Pin<P>` garantiza en el sistema de tipos que el valor no se moverá en memoria una vez anclado, mientras que el trait automático `Unpin` marca los tipos ordinarios que sí pueden moverse sin peligro.

== ¿Cuándo elegir hilos, tareas `async` o ambos?

#table(
  columns: (auto, 1fr),
  table.header([Escenario], [Herramienta recomendada]),
  [*Cálculo intensivo en CPU* (compresión, vídeo, simulación)], [*Hilos del SO* (`std::thread` o paralelismo de datos con `rayon`).],
  [*Alta concurrencia de E/S* (servidores web, clientes HTTP, chats, proxies)], [*`async`/`await`* sobre un runtime como `tokio`.],
  [*Sistemas híbridos* (servidor API que además procesa imágenes)], [*Combinación:* runtime `async` para la red + pool de hilos dedicados para CPU.],
)

#quiz(titulo: "Autoevaluación · Capítulo 17")[
  + ¿Qué ocurre si llamas a una función `async fn hacer_algo()` pero olvidas escribir `.await` ni pasar el futuro a un ejecutor?
  + ¿Por qué el método `Future::poll` exige `self: Pin<&mut Self>` en lugar de `&mut self`?
  + ¿Cuál es la diferencia fundamental entre `Future` y `Stream`?
]
