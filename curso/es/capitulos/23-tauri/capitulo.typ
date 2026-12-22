#import "/comun/bloques.typ": *
#show: base

#capitulo("tauri", "Tu primera aplicación de escritorio con Tauri", numero: 23)

Hasta aquí has escrito programas de consola. Este capítulo da el salto a una aplicación con ventana, y lo hace con la misma tecnología con la que está construida la app que estás usando ahora: *Tauri v2*. Tauri combina un núcleo en Rust con una interfaz hecha de HTML, CSS y JavaScript que se muestra en el motor web que ya trae el sistema operativo. No necesitas ser experto en web: la parte de Rust es la que decide qué puede hacer la aplicación.

== Cómo está hecha una app Tauri

#codigo("ta-c0", ejecutable: false, ```text
mi-app/
├── src/                    # la interfaz: index.html, estilos y scripts
│   └── index.html
└── src-tauri/              # el núcleo en Rust
    ├── Cargo.toml          # dependencias de Rust (tauri, serde...)
    ├── tauri.conf.json     # nombre, identificador, ventanas, seguridad
    ├── capabilities/       # qué puede hacer cada ventana (permisos)
    ├── icons/              # iconos de la aplicación
    └── src/lib.rs          # los comandos que la interfaz puede invocar
```)

- *Núcleo (Rust)*: accede a ficheros, red y procesos. Nunca dibuja la interfaz.
- *Interfaz (WebView)*: se dibuja con HTML. En Windows usa WebView2, en macOS WKWebView y en Linux WebKitGTK; por eso el instalador es pequeño (no lleva un navegador entero).
- *Puente (IPC)*: la interfaz le pide cosas al núcleo con `invoke("nombre", {args})`, y el núcleo responde con un valor o con un error.

Esta división es la clave de la seguridad: la interfaz es código web, que se trata como _no fiable_, y solo puede hacer lo que el núcleo expone de forma explícita.

// dialogo-23-tauri

#dialogo(
  ("baby", "duda", [¿Una app de escritorio con HTML? ¿Eso no es Electron?]),
  ("rust", [Parecido por fuera. Por dentro, Tauri usa el navegador que ya trae el sistema y la lógica va en Rust, así que el instalador ocupa unos pocos megas, no cien.]),
  ("baby", "contento", [¿Y la ventana puede hacer lo que quiera?]),
  ("rust", "serio", [Solo lo que le permitas, comando a comando. La ventana pide; Rust decide.]),
)

== Un comando

Un _comando_ es una función de Rust que la interfaz puede llamar. Se marca con `#[tauri::command]` y se registra al arrancar. Esta es la forma del comando de esta misma app, el que prepara la carpeta donde se guardan tus ejercicios:

#codigo("ta-c1", ejecutable: false, ```rust
#[tauri::command]
fn exercise_workspace(app: tauri::AppHandle) -> Result<String, String> {
    let base = app.path().app_data_dir().map_err(|e| e.to_string())?;
    ensure_exercise_workspace(&base.join("ejercicios"))
        .map(|dir| dir.to_string_lossy().into_owned())
}

// al arrancar:
// tauri::Builder::default()
//     .invoke_handler(tauri::generate_handler![exercise_workspace])
```)

Fíjate en tres decisiones que ya conoces de los capítulos 5 y 10:

- Devuelve `Result<String, String>`: si algo falla, la interfaz recibe un error y decide qué mostrar. *Un comando nunca debe hacer `unwrap()`*: un `panic` dentro de un comando tira del hilo y la ventana se queda sin respuesta.
- Convierte el error con `map_err(|e| e.to_string())` porque lo que viaja a la interfaz es texto serializable.
- Propaga con `?` y deja la lógica real en una función aparte (`ensure_exercise_workspace`) que se puede probar sin abrir una ventana.

Desde JavaScript se invoca así (en esta app, con `withGlobalTauri`, está disponible en `window.__TAURI__`):

#codigo("ta-c2", ejecutable: false, ```js
const { invoke } = window.__TAURI__.core;

invoke("exercise_workspace")
  .then((ruta) => console.log("carpeta:", ruta))
  .catch((error) => console.error("falló:", error));
```)

== Probar la lógica sin la ventana

Un comando de Tauri es difícil de probar con tests normales porque necesita el entorno de la aplicación. La solución es la separación que acabas de ver: la _lógica pura_ en funciones normales y el comando como una capa delgada. Así se prueba con `cargo test`, y con los ejercicios de este curso.

#codigo("ta-c3", ejecutable: true, ```rust
use std::sync::Mutex;

// Estado compartido de la aplicación (en Tauri se registra con `.manage(...)`).
struct Contador(Mutex<u32>);

// Lógica pura: no sabe nada de Tauri.
fn incrementar(c: &Contador) -> Result<u32, String> {
    let mut n = c.0.lock().map_err(|_| String::from("estado corrupto"))?;
    *n += 1;
    Ok(*n)
}

// El comando sería solo esto:
// #[tauri::command]
// fn subir(c: tauri::State<Contador>) -> Result<u32, String> { incrementar(&c) }

fn main() {
    let estado = Contador(Mutex::new(0));
    println!("{:?}", incrementar(&estado));
    println!("{:?}", incrementar(&estado));
}
```)

El estado compartido de Tauri es `Mutex` (capítulo 17): varias llamadas pueden ejecutarse a la vez. Como `lock()` devuelve `Result`, el error se propaga en vez de hacer `unwrap()`.

#reto("ta-r1", "explicar", "El comando `exercise_workspace` devuelve `Result<String, String>` y no `PathBuf`. ¿Por qué un texto, y qué se pierde con ello?",
  explicacion: "Lo que cruza el puente entre el núcleo y la interfaz tiene que poder convertirse a JSON. Una ruta puede contener bytes que no son texto válido (en algunos sistemas), así que `to_string_lossy` los sustituye por un carácter de reemplazo: se pierde exactitud en casos raros a cambio de simplicidad. La alternativa es devolver los bytes o un tipo propio con `serde`.")

#reto("ta-r2", "predecir", "¿Compila este programa?",
  codigo: ```rust
use std::sync::Mutex;

fn main() {
    let estado = Mutex::new(0u32);
    let n = estado.lock();
    println!("{}", *n + 1);
}
```,
  respuesta: (compila: false),
  explicacion: "`lock()` devuelve un `Result` (por si el cerrojo está envenenado), no el guardián directamente. Hay que tratar el `Result`: `if let Ok(n) = estado.lock() { ... }` o propagar el error con `?`.",
  pistas: ("Mira el tipo que devuelve `lock()`.",))

#reto("ta-r3", "arreglar", "Este «comando» hace `unwrap()` al leer el estado y se cae si el cerrojo está envenenado. Haz que devuelva un `Err` con un mensaje.")

#reto("ta-r4", "explicar", "Una IA te entrega un comando que recibe una ruta de la interfaz y la lee tal cual con `std::fs::read_to_string`. ¿Qué es lo primero que miras?",
  explicacion: "Que la ruta no la controle quien no debe: la interfaz es código web y, si carga contenido de internet o hay una inyección, un atacante podría pedir cualquier fichero del equipo. Hay que restringir a una carpeta permitida, rechazar rutas con `..` o absolutas, y devolver errores genéricos. Es el recorrido de rutas (CWE-22) que viste en el capítulo 22.")

== Ejecutar y empaquetar

Con el CLI de Tauri: `cargo tauri dev` abre la aplicación en modo desarrollo con recarga del frontend, y `cargo tauri build` genera los instaladores (en Windows NSIS o MSIX, en macOS `.dmg` y en Linux `.deb` o AppImage). El instalador final suele pesar entre 10 y 20 MB, frente a más de 100 MB típicos de otros enfoques con navegador incluido (cifras de la guía de arquitectura del proyecto, medidas en una app real).

#ejercicio("ta-e1", "Un saludo seguro",
  enunciado: "Completa `saludar(nombre: &str) -> Result<String, String>`: `Err` si el nombre (sin espacios al principio ni al final) está vacío o tiene más de 40 caracteres; en otro caso, `Ok(\"Hola, <nombre>\")`.",
  pistas: ("`trim()` y `chars().count()`.",))

#ejercicio("ta-e2", "Un contador con estado",
  enunciado: "Completa `Contador` con `nuevo()`, `incrementar() -> Result<u32, String>` (devuelve el nuevo valor) y `valor() -> Result<u32, String>`, usando un `Mutex`. Sin `unwrap`.",
  pistas: ("`lock().map_err(|_| ...)`.", "`incrementar` toma `&self`: el `Mutex` da la mutabilidad."))

#ejercicio("ta-e3", "Un error que viaja a la interfaz",
  enunciado: "Define `enum ErrorApp { Vacio, Largo(usize) }` y `impl From<ErrorApp> for String` con los mensajes `\"vacío\"` y `\"demasiado largo: <n>\"`. Completa `validar(&str) -> Result<(), String>` usando `?` y la conversión.",
  pistas: ("`Err(ErrorApp::Vacio)?` convierte con `From` automáticamente.",))

== Fuentes

- Documentación oficial de Tauri v2 (`v2.tauri.app`): comandos, estado, capacidades y empaquetado.
- Guía de arquitectura de escritorio nativo de este proyecto (`dbv-specs-ops/docs/NATIVE_DESKTOP_APPS.md`), extraída de una aplicación real publicada.
- El código de esta aplicación: `src-tauri/src/lib.rs` y `src-tauri/tauri.conf.json`.
