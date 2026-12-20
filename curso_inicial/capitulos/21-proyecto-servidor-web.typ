#import "../estilos.typ": *

= Proyecto final: Servidor web multihilo

Para culminar el curso construiremos desde cero un *servidor HTTP/1.1 multihilo* con apagado elegante (*graceful shutdown*), utilizando únicamente la biblioteca estándar de Rust. Este proyecto integra redes (`std::net`), E/S de archivos, closures, `Box<dyn FnOnce() + Send + 'static>`, canales `mpsc`, `Arc<Mutex<...>>`, hilos y el trait `Drop`.

== Paso 1: Servidor monohilo con `TcpListener`

Un servidor web escucha conexiones TCP en un puerto, lee la primera línea de la petición HTTP (por ejemplo `GET / HTTP/1.1`) y devuelve una respuesta formateada según el estándar HTTP:

```rust
// src/main.rs
use std::{
    fs,
    io::{BufReader, prelude::*},
    net::{TcpListener, TcpStream},
    thread,
    time::Duration,
};

use servidor_web::ThreadPool;

fn main() {
    let listener = TcpListener::bind("127.0.0.1:7878").unwrap();
    let pool = ThreadPool::new(4);

    // Atendemos 2 peticiones de demostración y luego ejecutamos apagado elegante
    // (elimina `.take(2)` para ejecutar indefinidamente)
    for stream in listener.incoming().take(2) {
        let stream = stream.unwrap();

        pool.execute(|| {
            manejar_conexion(stream);
        });
    }

    println!("Cerrando el servidor...");
}

fn manejar_conexion(mut stream: TcpStream) {
    let buf_reader = BufReader::new(&stream);
    let linea_peticion = buf_reader.lines().next().unwrap().unwrap();

    let (linea_estado, archivo) = match &linea_peticion[..] {
        "GET / HTTP/1.1" => ("HTTP/1.1 200 OK", "hola.html"),
        "GET /lento HTTP/1.1" => {
            thread::sleep(Duration::from_secs(5));
            ("HTTP/1.1 200 OK", "hola.html")
        }
        _ => ("HTTP/1.1 404 NOT FOUND", "404.html"),
    };

    let contenido = fs::read_to_string(archivo).unwrap();
    let longitud = contenido.len();
    let respuesta = format!("{linea_estado}\r\nContent-Length: {longitud}\r\n\r\n{contenido}");

    stream.write_all(respuesta.as_bytes()).unwrap();
}
```

== Paso 2: De monohilo a `ThreadPool` (previniendo ataques DoS)

Crear un hilo nuevo por cada conexión con `thread::spawn` abriría la puerta a un ataque de denegación de servicio: miles de peticiones simultáneas agotarían la memoria y los hilos del sistema operativo. La solución clásica de producción es un *ThreadPool* con un número fijo de *workers* (por ejemplo, 4) que comparten el extremo receptor de un canal `mpsc` protegido por `Arc<Mutex<mpsc::Receiver<Job>>>`.

== Paso 3: Implementación completa de `src/lib.rs` con apagado elegante (`Drop`)

Cuando `pool` sale de ámbito al final de `main`, implementamos `Drop` para:
+ Cerrar el extremo emisor del canal (`drop(self.sender.take())`), lo que provoca que `receiver.lock().unwrap().recv()` devuelva `Err` en todos los *workers*.
+ Esperar ordenadamente con `.join()` a que cada *worker* termine la petición que estaba procesando en ese instante.

```rust
// src/lib.rs
use std::{
    sync::{Arc, Mutex, mpsc},
    thread,
};

type Job = Box<dyn FnOnce() + Send + 'static>;

pub struct ThreadPool {
    workers: Vec<Worker>,
    sender: Option<mpsc::Sender<Job>>,
}

impl ThreadPool {
    /// Crea un nuevo ThreadPool con `size` hilos trabajadores.
    ///
    /// # Panics
    ///
    /// La función `new` lanzará pánico si `size` es cero.
    pub fn new(size: usize) -> ThreadPool {
        assert!(size > 0);

        let (sender, receiver) = mpsc::channel();
        let receiver = Arc::new(Mutex::new(receiver));
        let mut workers = Vec::with_capacity(size);

        for id in 0..size {
            workers.push(Worker::new(id, Arc::clone(&receiver)));
        }

        ThreadPool {
            workers,
            sender: Some(sender),
        }
    }

    pub fn execute<F>(&self, f: F)
    where
        F: FnOnce() + Send + 'static,
    {
        let job = Box::new(f);
        self.sender.as_ref().unwrap().send(job).unwrap();
    }
}

impl Drop for ThreadPool {
    fn drop(&mut self) {
        // 1. Cerramos el canal para señalizar a los workers que no habrá más trabajos
        drop(self.sender.take());

        // 2. Esperamos a que cada worker finalice limpiamente su tarea actual
        for worker in self.workers.drain(..) {
            println!("Apagando worker {}", worker.id);
            worker.thread.join().unwrap();
        }
    }
}

struct Worker {
    id: usize,
    thread: thread::JoinHandle<()>,
}

impl Worker {
    fn new(id: usize, receiver: Arc<Mutex<mpsc::Receiver<Job>>>) -> Worker {
        let thread = thread::spawn(move || loop {
            // IMPORTANTE: usamos `let message = ...;` para liberar el Mutex ANTES de ejecutar `job()`
            let message = receiver.lock().unwrap().recv();

            match message {
                Ok(job) => {
                    println!("Worker {id} obtuvo un trabajo; ejecutando.");
                    job();
                }
                Err(_) => {
                    println!("Worker {id} desconectado; finalizando.");
                    break;
                }
            }
        });

        Worker { id, thread }
    }
}
```

#atencion(titulo: "Un detalle sutil y brillante de Rust sobre MutexGuard y while let")[
  ¿Por qué escribimos `let message = receiver.lock().unwrap().recv();` dentro de un `loop` en lugar de `while let Ok(job) = receiver.lock().unwrap().recv()`?
  Porque en `let`, los valores temporales (como el `MutexGuard`) se liberan *al final de la sentencia* (`;`), permitiendo que otro worker adquiera el candado inmediatamente mientras el primero ejecuta `job()`. En `while let`, en cambio, el `MutexGuard` permanecería bloqueado durante todo el cuerpo del bucle, serializando el servidor completo!
]

#ejercicio(titulo: "Retos de ampliación del proyecto final")[
  + Cambia `ThreadPool::new` por `ThreadPool::build(size: usize) -> Result<ThreadPool, PoolCreationError>` evitando el `panic!`.
  + Añade documentación completa con `///` y pruebas de integración en `tests/`.
  + Reescribe el servidor de forma *asíncrona* usando `tokio::net::TcpListener` aplicando lo aprendido en el Capítulo 17 y compara el consumo de memoria bajo 1 000 conexiones simultáneas.
]
