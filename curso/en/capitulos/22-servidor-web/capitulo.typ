#import "/comun/bloques.typ": *
#show: base

#capitulo("servidor-web", "Final project: a web server", numero: 22)

The last project puts everything together: a minimal HTTP server with sockets, threads and a pool of workers (_thread pool_). The app cannot open sockets on your behalf, so here the project is for reading and for running with `cargo` on your machine; the exercises work on the pure logic part (reading the request, choosing the response, validating paths), which is also where security flaws hide.

#atribucion("rust-book", "capítulo 21, «Final Project: Building a Multithreaded Web Server»")

== A single-threaded server

#codigo("sw-c1", ejecutable: false, ```rust
use std::io::{BufRead, BufReader, Write};
use std::net::{TcpListener, TcpStream};

fn main() {
    let escucha = TcpListener::bind("127.0.0.1:7878").expect("no se pudo abrir el puerto");
    for flujo in escucha.incoming().flatten() {
        manejar(flujo);
    }
}

fn manejar(mut flujo: TcpStream) {
    let lector = BufReader::new(&flujo);
    let primera = lector.lines().next();
    let respuesta = match primera {
        Some(Ok(l)) if l == "GET / HTTP/1.1" => "HTTP/1.1 200 OK\r\n\r\nhola",
        _ => "HTTP/1.1 404 NOT FOUND\r\n\r\nno encontrado",
    };
    let _ = flujo.write_all(respuesta.as_bytes());
}
```)

Note the decisions: it listens only on `127.0.0.1` (the local machine, not the whole network); errors on one connection do not stop the server (`flatten` discards failed connections and `let _ =` ignores the write error explicitly); and the `expect` on `bind` is justified, because without a port the program has nothing to do.

#reto("sw-r1", "explicar", "The server above handles connections one at a time. What happens if a request takes 10 seconds?",
  explicacion: "While that connection is being handled, all the others wait: a single slow client blocks the rest (an accidental denial of service). Each connection has to be handled in a thread or a pool of threads, or with `async`.")

== A thread pool

#codigo("sw-c2", ejecutable: true, ```rust
use std::sync::mpsc;
use std::sync::{Arc, Mutex};
use std::thread;

type Trabajo = Box<dyn FnOnce() -> u32 + Send + 'static>;

struct Grupo {
    emisor: Option<mpsc::Sender<Trabajo>>,
    hilos: Vec<thread::JoinHandle<()>>,
}

impl Grupo {
    fn nuevo(n: usize, resultados: mpsc::Sender<u32>) -> Grupo {
        let (emisor, receptor) = mpsc::channel::<Trabajo>();
        let receptor = Arc::new(Mutex::new(receptor));
        let mut hilos = Vec::new();
        for _ in 0..n {
            let rx = Arc::clone(&receptor);
            let res = resultados.clone();
            hilos.push(thread::spawn(move || loop {
                let msg = match rx.lock() {
                    Ok(r) => r.recv(),
                    Err(_) => break,
                };
                match msg {
                    Ok(trabajo) => {
                        res.send(trabajo()).ok();
                    }
                    Err(_) => break,
                }
            }));
        }
        Grupo { emisor: Some(emisor), hilos }
    }

    fn ejecutar<F: FnOnce() -> u32 + Send + 'static>(&self, f: F) {
        if let Some(e) = &self.emisor {
            e.send(Box::new(f)).ok();
        }
    }
}

impl Drop for Grupo {
    fn drop(&mut self) {
        drop(self.emisor.take());
        for h in self.hilos.drain(..) {
            h.join().ok();
        }
    }
}

fn main() {
    let (tx, rx) = mpsc::channel();
    {
        let grupo = Grupo::nuevo(3, tx);
        for i in 1..=5 {
            grupo.ejecutar(move || i * i);
        }
    }
    let mut r: Vec<u32> = rx.iter().collect();
    r.sort();
    println!("{r:?}");
}
```)

It is the book's version adapted to produce a verifiable result: jobs are distributed among fixed threads, and when the pool is dropped (`Drop`) the channel is closed and it waits for all of them to finish: an _orderly shutdown_. The threads end when `recv` fails because the sender no longer exists.

#reto("sw-r2", "predecir", "What does this program print?",
  codigo: ```rust
fn main() {
    let ruta = "/../secreto.txt";
    println!("{}", ruta.contains(".."));
}
```,
  respuesta: (imprime: "true"),
  explicacion: "That path tries to leave the served folder: it is a _path traversal_ attack (CWE-22). A server that serves files must reject `..` or, better, normalize the path and check that it is still inside the allowed folder.")

== Security is in the details

- *Paths*: reject `..`, absolute paths and null bytes before touching the disk.
- *Sizes*: limit what you read from a request; a line of gigabytes would exhaust the memory.
- *Errors*: do not show them to the client as they are (they reveal internal paths).
- *Concurrency*: a thread that fails must not bring the server down; `join` returns the error.

#reto("sw-r3", "explicar", "An AI hands you a server with `unwrap()` on `bind`, on reading the request and on writing the response. Which would you keep and which would you change?",
  explicacion: "The `expect` on `bind` can stay with a clear message: if there is no port, there is no server. Reading and writing, on the other hand, fail with real clients (dropped connection, malformed request): with `unwrap` a single client can bring down the thread, or the whole server if there is no pool. They must return `Result` and, at most, log the error and carry on. It is the `CWE-252` case from chapter 5.")

#reto("sw-r4", "arreglar", "`ruta_segura` returns `true` for paths with `..`. Make it reject paths that leave the folder, absolute ones and those containing null characters.")

#ejercicio("sw-e1", "Reading the first line",
  enunciado: "Complete `parsear_peticion(&str) -> Option<(String, String)>`: from `\"GET /hola HTTP/1.1\"` it returns `(\"GET\", \"/hola\")`. `None` if it does not have exactly three parts.",
  pistas: ("`split_whitespace()` and check the number of parts.",))

#ejercicio("sw-e2", "Choosing the response",
  enunciado: "Complete `respuesta(metodo: &str, ruta: &str) -> (u16, &'static str)`: `(200, \"OK\")` for GET `/`, `(404, \"NOT FOUND\")` for other routes with GET, and `(405, \"METHOD NOT ALLOWED\")` for any method other than GET.",
  pistas: ("First the method, then the route.",))

#ejercicio("sw-e3", "A size limit",
  enunciado: "Complete `leer_limitado(&[u8], maximo: usize) -> Result<&[u8], String>`: it returns the data if it does not exceed the maximum and `Err` if it does.",
  pistas: ("It is the cheapest defense against memory exhaustion.",))

#dialogo(
  ("baby", "contento", [To read the request I do `method, path, _ = line.split()` and off I go.]),
  ("rust", "duda", [And what if someone sends you just "GET"?]),
  ("baby", "susto", [Well… the server crashes?]),
  ("rust", "serio", [With luck, only that request. With `if let [method, path, _] = parts[..]` you cannot use `path` without having checked there are three parts. Security starts in the boring details.]),
)

#comparacion("sw-k1", "Reading the first line of a request", ```rust
fn main() {
    for request in ["GET /hello HTTP/1.1\r\nHost: x\r\n\r\n", "GET\r\n\r\n"] {
        let first = request.lines().next().unwrap_or("");
        let parts: Vec<&str> = first.split_whitespace().collect();
        if let [method, path, _version] = parts[..] {
            println!("{method} {path}");
        } else {
            println!("malformed request");
        }
    }
}
```,
  salida: "GET /hello\nmalformed request\n",
  python: (```python
for request in ["GET /hello HTTP/1.1\r\nHost: x\r\n\r\n", "GET\r\n\r\n"]:
    first = request.splitlines()[0]
    try:
        method, path, _version = first.split()
        print(method, path)
    except ValueError:
        print("malformed request")
```, "GET /hello\nmalformed request\n"),
  javascript: (```javascript
for (const request of ["GET /hello HTTP/1.1\r\nHost: x\r\n\r\n", "GET\r\n\r\n"]) {
    const first = request.split("\r\n")[0];
    const [method, path] = first.split(" ");
    console.log(method, path);
}
```, "GET /hello\nGET undefined\n"),
  trampa: "`if let [method, path, _version] = parts[..]` checks there are exactly three parts; if not, it does not enter, and there is no way to use `path` without that check. In Python, unpacking with a different number of parts raises `ValueError` (if you do not catch it, the request brings down the thread); in JavaScript, the missing part is `undefined` and the program carries on as if nothing happened.")
