#import "/comun/bloques.typ": *
#show: base

#capitulo("servidor-web", "Proyecto final: un servidor web", numero: 22)

El último proyecto junta todo: un servidor HTTP mínimo con sockets, hilos y un grupo de trabajadores (_thread pool_). La app no puede abrir sockets en tu nombre, así que aquí el proyecto es para leer y para ejecutar con `cargo` en tu equipo; los ejercicios trabajan la parte de lógica pura (leer la petición, elegir la respuesta, validar rutas) que es, además, donde se esconden los fallos de seguridad.

#atribucion("rust-book", "capítulo 21, «Final Project: Building a Multithreaded Web Server»")

== Un servidor de un solo hilo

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

Fíjate en las decisiones: se escucha solo en `127.0.0.1` (la máquina local, no toda la red); los errores de una conexión no detienen el servidor (`flatten` descarta las conexiones fallidas y `let _ =` ignora el error de escritura de forma explícita); y el `expect` de `bind` está justificado, porque sin puerto el programa no tiene nada que hacer.

#reto("sw-r1", "explicar", "El servidor de arriba atiende las conexiones de una en una. ¿Qué pasa si una petición tarda 10 segundos?",
  explicacion: "Mientras se atiende esa conexión, todas las demás esperan: un solo cliente lento bloquea al resto (denegación de servicio sin querer). Hay que atender cada conexión en un hilo o en un grupo de hilos, o con `async`.")

== Un grupo de hilos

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

Es la versión del libro adaptada para producir un resultado comprobable: los trabajos se reparten entre hilos fijos, y al soltar el grupo (`Drop`) se cierra el canal y se espera a que todos terminen: _apagado ordenado_. Los hilos acaban cuando `recv` falla porque el emisor ya no existe.

#reto("sw-r2", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
fn main() {
    let ruta = "/../secreto.txt";
    println!("{}", ruta.contains(".."));
}
```,
  respuesta: (imprime: "true"),
  explicacion: "Esa ruta intenta salir de la carpeta servida: es un ataque de _recorrido de rutas_ (_path traversal_, CWE-22). Un servidor que sirve ficheros debe rechazar `..` o, mejor, normalizar la ruta y comprobar que sigue dentro de la carpeta permitida.")

== La seguridad está en los detalles

- *Rutas*: rechaza `..`, rutas absolutas y bytes nulos antes de tocar el disco.
- *Tamaños*: limita lo que lees de una petición; una línea de gigabytes agotaría la memoria.
- *Errores*: no los muestres al cliente tal cual (revelan rutas internas).
- *Concurrencia*: un hilo que falla no debe tumbar el servidor; el `join` devuelve el error.

#reto("sw-r3", "explicar", "Una IA te entrega un servidor con `unwrap()` en `bind`, en la lectura de la petición y en la escritura de la respuesta. ¿Cuáles dejarías y cuáles cambiarías?",
  explicacion: "El `expect` de `bind` puede quedarse con un mensaje claro: si no hay puerto, no hay servidor. La lectura y la escritura, en cambio, fallan con clientes reales (conexión cortada, petición malformada): con `unwrap` un solo cliente puede derribar el hilo, o todo el servidor si no hay grupo. Deben devolver `Result` y, como mucho, registrar el error y seguir. Es el caso `CWE-252` del capítulo 5.")

#reto("sw-r4", "arreglar", "`ruta_segura` devuelve `true` para rutas con `..`. Haz que rechace las rutas que salen de la carpeta, las absolutas y las que contienen caracteres nulos.")

#ejercicio("sw-e1", "Leer la primera línea",
  enunciado: "Completa `parsear_peticion(&str) -> Option<(String, String)>`: de `\"GET /hola HTTP/1.1\"` devuelve `(\"GET\", \"/hola\")`. `None` si no tiene exactamente tres partes.",
  pistas: ("`split_whitespace()` y comprobar el número de partes.",))

#ejercicio("sw-e2", "Elegir la respuesta",
  enunciado: "Completa `respuesta(metodo: &str, ruta: &str) -> (u16, &'static str)`: `(200, \"OK\")` para GET `/`, `(404, \"NOT FOUND\")` para otras rutas con GET, y `(405, \"METHOD NOT ALLOWED\")` para cualquier método distinto de GET.",
  pistas: ("Primero el método, luego la ruta.",))

#ejercicio("sw-e3", "Un límite de tamaño",
  enunciado: "Completa `leer_limitado(&[u8], maximo: usize) -> Result<&[u8], String>`: devuelve los datos si no superan el máximo y `Err` si lo hacen.",
  pistas: ("Es la defensa más barata contra el agotamiento de memoria.",))

#dialogo(
  ("baby", "contento", [Para leer la petición hago `metodo, ruta, _ = linea.split()` y a correr.]),
  ("rust", "duda", [¿Y si alguien te manda solo «GET»?]),
  ("baby", "susto", [Pues… ¿se cae el servidor?]),
  ("rust", "serio", [Con suerte, solo esa petición. Con `if let [metodo, ruta, _] = partes[..]` no puedes usar `ruta` sin haber comprobado que hay tres partes. La seguridad empieza en los detalles aburridos.]),
)

#comparacion("sw-k1", "Leer la primera línea de una petición", ```rust
fn main() {
    for peticion in ["GET /hola HTTP/1.1\r\nHost: x\r\n\r\n", "GET\r\n\r\n"] {
        let primera = peticion.lines().next().unwrap_or("");
        let partes: Vec<&str> = primera.split_whitespace().collect();
        if let [metodo, ruta, _version] = partes[..] {
            println!("{metodo} {ruta}");
        } else {
            println!("peticion mal formada");
        }
    }
}
```,
  salida: "GET /hola\npeticion mal formada\n",
  python: (```python
for peticion in ["GET /hola HTTP/1.1\r\nHost: x\r\n\r\n", "GET\r\n\r\n"]:
    primera = peticion.splitlines()[0]
    try:
        metodo, ruta, _version = primera.split()
        print(metodo, ruta)
    except ValueError:
        print("peticion mal formada")
```, "GET /hola\npeticion mal formada\n"),
  javascript: (```javascript
for (const peticion of ["GET /hola HTTP/1.1\r\nHost: x\r\n\r\n", "GET\r\n\r\n"]) {
    const primera = peticion.split("\r\n")[0];
    const [metodo, ruta] = primera.split(" ");
    console.log(metodo, ruta);
}
```, "GET /hola\nGET undefined\n"),
  trampa: "`if let [metodo, ruta, _version] = partes[..]` comprueba que hay exactamente tres partes; si no, no entra, y no hay forma de usar `ruta` sin esa comprobación. En Python, desempaquetar con otro número de partes lanza `ValueError` (si no lo capturas, la petición tumba el hilo); en JavaScript, la parte que falta queda `undefined` y el programa sigue como si nada.")
