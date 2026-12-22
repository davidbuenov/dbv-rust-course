#import "/comun/bloques.typ": *
#show: base

#capitulo("tauri", "Your first desktop application with Tauri", numero: 23)

So far you have written console programs. This chapter takes the leap to an application with a window, and does it with the same technology the app you are using right now is built with: *Tauri v2*. Tauri combines a Rust core with an interface made of HTML, CSS and JavaScript that is shown in the web engine the operating system already includes. You do not need to be a web expert: the Rust part is what decides what the application can do.

== How a Tauri app is built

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

- *Core (Rust)*: accesses files, network and processes. It never draws the interface.
- *Interface (WebView)*: drawn with HTML. On Windows it uses WebView2, on macOS WKWebView and on Linux WebKitGTK; that is why the installer is small (it does not carry a whole browser).
- *Bridge (IPC)*: the interface asks the core for things with `invoke("nombre", {args})`, and the core answers with a value or an error.

This division is the key to security: the interface is web code, which is treated as _untrusted_, and it can only do what the core explicitly exposes.

// dialogo-23-tauri

#dialogo(
  ("baby", "duda", [A desktop app with HTML? Is that not Electron?]),
  ("rust", [Similar on the outside. Inside, Tauri uses the browser the system already has and the logic is in Rust, so the installer is a few megabytes, not a hundred.]),
  ("baby", "contento", [And can the window do whatever it wants?]),
  ("rust", "serio", [Only what you allow it, command by command. The window asks; Rust decides.]),
)

== A command

A _command_ is a Rust function that the interface can call. It is marked with `#[tauri::command]` and registered at startup. This is the shape of this very app's command, the one that prepares the folder where your exercises are saved:

#codigo("ta-c1", ejecutable: false, ```rust
#[tauri::command]
fn exercise_workspace(app: tauri::AppHandle) -> Result<String, String> {
    let base = app.path().app_data_dir().map_err(|e| e.to_string())?;
    ensure_exercise_workspace(&base.join("ejercicios"))
        .map(|dir| dir.to_string_lossy().into_owned())
}

// at startup:
// tauri::Builder::default()
//     .invoke_handler(tauri::generate_handler![exercise_workspace])
```)

Note three decisions you already know from chapters 5 and 10:

- It returns `Result<String, String>`: if something fails, the interface receives an error and decides what to show. *A command must never `unwrap()`*: a `panic` inside a command takes down the thread and the window stops responding.
- It converts the error with `map_err(|e| e.to_string())` because what travels to the interface is serializable text.
- It propagates with `?` and leaves the real logic in a separate function (`ensure_exercise_workspace`) that can be tested without opening a window.

From JavaScript it is invoked like this (in this app, with `withGlobalTauri`, it is available in `window.__TAURI__`):

#codigo("ta-c2", ejecutable: false, ```js
const { invoke } = window.__TAURI__.core;

invoke("exercise_workspace")
  .then((ruta) => console.log("carpeta:", ruta))
  .catch((error) => console.error("falló:", error));
```)

== Testing the logic without the window

A Tauri command is hard to test with normal tests because it needs the application's environment. The solution is the separation you just saw: the _pure logic_ in normal functions and the command as a thin layer. That way it is tested with `cargo test`, and with this course's exercises.

#codigo("ta-c3", ejecutable: true, ```rust
use std::sync::Mutex;

// Shared application state (in Tauri it is registered with `.manage(...)`).
struct Contador(Mutex<u32>);

// Pure logic: it knows nothing about Tauri.
fn incrementar(c: &Contador) -> Result<u32, String> {
    let mut n = c.0.lock().map_err(|_| String::from("estado corrupto"))?;
    *n += 1;
    Ok(*n)
}

// The command would be just this:
// #[tauri::command]
// fn subir(c: tauri::State<Contador>) -> Result<u32, String> { incrementar(&c) }

fn main() {
    let estado = Contador(Mutex::new(0));
    println!("{:?}", incrementar(&estado));
    println!("{:?}", incrementar(&estado));
}
```)

Tauri's shared state is a `Mutex` (chapter 17): several calls can run at the same time. Since `lock()` returns `Result`, the error is propagated instead of doing `unwrap()`.

#reto("ta-r1", "explicar", "The command `exercise_workspace` returns `Result<String, String>` and not `PathBuf`. Why a text, and what is lost by it?",
  explicacion: "What crosses the bridge between the core and the interface has to be convertible to JSON. A path may contain bytes that are not valid text (on some systems), so `to_string_lossy` replaces them with a replacement character: exactness is lost in rare cases in exchange for simplicity. The alternative is to return the bytes or a custom type with `serde`.")

#reto("ta-r2", "predecir", "Does this program compile?",
  codigo: ```rust
use std::sync::Mutex;

fn main() {
    let estado = Mutex::new(0u32);
    let n = estado.lock();
    println!("{}", *n + 1);
}
```,
  respuesta: (compila: false),
  explicacion: "`lock()` returns a `Result` (in case the lock is poisoned), not the guard directly. You have to handle the `Result`: `if let Ok(n) = estado.lock() { ... }` or propagate the error with `?`.",
  pistas: ("Look at the type `lock()` returns.",))

#reto("ta-r3", "arreglar", "This “command” does `unwrap()` when reading the state and crashes if the lock is poisoned. Make it return an `Err` with a message.")

#reto("ta-r4", "explicar", "An AI hands you a command that receives a path from the interface and reads it as is with `std::fs::read_to_string`. What is the first thing you look at?",
  explicacion: "That the path is not controlled by whoever should not control it: the interface is web code and, if it loads content from the internet or there is an injection, an attacker could ask for any file on the machine. You have to restrict to an allowed folder, reject paths with `..` or absolute ones, and return generic errors. It is the path traversal (CWE-22) you saw in chapter 22.")

== Running and packaging

With the Tauri CLI: `cargo tauri dev` opens the application in development mode with frontend reload, and `cargo tauri build` generates the installers (on Windows NSIS or MSIX, on macOS `.dmg` and on Linux `.deb` or AppImage). The final installer usually weighs between 10 and 20 MB, compared with the more than 100 MB typical of other approaches that bundle a browser (figures from the project's architecture guide, measured on a real app).

#ejercicio("ta-e1", "A safe greeting",
  enunciado: "Complete `saludar(nombre: &str) -> Result<String, String>`: `Err` if the name (without spaces at the start or end) is empty or longer than 40 characters; otherwise, `Ok(\"Hola, <nombre>\")`. The greeting `Hola` stays in Spanish because the tests compare it exactly.",
  pistas: ("`trim()` and `chars().count()`.",))

#ejercicio("ta-e2", "A counter with state",
  enunciado: "Complete `Contador` with `nuevo()`, `incrementar() -> Result<u32, String>` (returns the new value) and `valor() -> Result<u32, String>`, using a `Mutex`. No `unwrap`.",
  pistas: ("`lock().map_err(|_| ...)`.", "`incrementar` takes `&self`: the `Mutex` provides the mutability."))

#ejercicio("ta-e3", "An error that travels to the interface",
  enunciado: "Define `enum ErrorApp { Vacio, Largo(usize) }` and `impl From<ErrorApp> for String` with the messages `\"vacío\"` and `\"demasiado largo: <n>\"` (they stay in Spanish because the tests compare them exactly; they mean “empty” and “too long”). Complete `validar(&str) -> Result<(), String>` using `?` and the conversion.",
  pistas: ("`Err(ErrorApp::Vacio)?` converts with `From` automatically.",))

== Sources

- Official Tauri v2 documentation (`v2.tauri.app`): commands, state, capabilities and packaging.
- This project's native desktop architecture guide (`dbv-specs-ops/docs/NATIVE_DESKTOP_APPS.md`), extracted from a real published application.
- This application's code: `src-tauri/src/lib.rs` and `src-tauri/tauri.conf.json`.
