#import "/comun/bloques.typ": *
#show: base

#capitulo("nativas", "Native applications: permissions, security and desktop details", numero: 24)

An application made with Tauri compiles and opens a window, but it is not yet a real desktop application: it still lacks finely tuned permissions, web content security, per-operating-system behavior and the small details that users notice instantly. This chapter gathers what takes the most hours to discover on your own. Almost all of it comes from real problems of published applications (the project's architecture guide numbers them), and several can be checked with pure logic that you can write in standard Rust.

== The security model: capabilities

In Tauri v2, the interface cannot do anything you have not granted it. Each window has _capabilities_ (`capabilities/*.json`): a list of permissions for a list of windows.

#codigo("na-c0", ejecutable: false, ```json
{
  "identifier": "default",
  "windows": ["main", "doc-*"],
  "permissions": [
    "core:default",
    "core:window:allow-close",
    "core:window:allow-destroy",
    "dialog:allow-open"
  ]
}
```)

Rules worth keeping clear:

- `"windows"` filters by the window's _label_, with glob-like patterns (`doc-*`). A window created at run time with a label that does not match receives _no_ permissions, and fails with an ACL error.
- A permission for one operation does not cover a similar one: closing a window (`allow-close`) and destroying it (`allow-destroy`) are different permissions and sometimes both are needed.
- Going through `core:default` does not grant everything: only state reads. Permissions that modify something are requested one by one. It is the principle of _least privilege_.
- What works without permission in one web engine may require it in another (printing works in WebView2 and needs `core:webview:allow-print` in macOS's). Do not assume that what was tested on one platform holds for the others.

#codigo("na-c1", ejecutable: true, ```rust
fn encaja(patron: &str, etiqueta: &str) -> bool {
    match patron.strip_suffix('*') {
        Some(prefijo) => etiqueta.starts_with(prefijo),
        None => patron == etiqueta,
    }
}

fn permitido(ventanas: &[&str], permisos: &[&str], etiqueta: &str, permiso: &str) -> bool {
    ventanas.iter().any(|p| encaja(p, etiqueta)) && permisos.contains(&permiso)
}

fn main() {
    let ventanas = ["main", "doc-*"];
    let permisos = ["core:window:allow-destroy"];
    println!("{}", permitido(&ventanas, &permisos, "doc-7", "core:window:allow-destroy"));
    println!("{}", permitido(&ventanas, &permisos, "ajustes", "core:window:allow-destroy"));
    println!("{}", permitido(&ventanas, &permisos, "main", "core:window:allow-close"));
}
```)

#reto("na-r1", "predecir", "What does this program print?",
  codigo: ```rust
fn encaja(patron: &str, etiqueta: &str) -> bool {
    match patron.strip_suffix('*') {
        Some(prefijo) => etiqueta.starts_with(prefijo),
        None => patron == etiqueta,
    }
}

fn main() {
    println!("{} {}", encaja("doc-*", "doc-3"), encaja("main", "main2"));
}
```,
  respuesta: (imprime: "true false"),
  explicacion: "`doc-*` matches any label that starts with `doc-`; `main` without an asterisk requires exact equality, and `main2` is not `main`. It is exactly what Tauri does with window labels.")

#reto("na-r2", "explicar", "An AI “fixes” a `not allowed by ACL` error by adding the permission to all windows with `\"windows\": [\"*\"]` and a long list of permissions. What is the problem?",
  explicacion: "It grants to any window (including those that load content you do not control) permissions that only one needs. It breaks least privilege. The right thing is to find out which window needs which permission, and give it only to that one; and if it is a dynamic label, use a specific pattern (`doc-*`), not a general wildcard.")

// dialogo-24-apps-nativas

#dialogo(
  ("baby", "contento", [I gave my app permission to read the whole disk. Just in case.]),
  ("rust", "susto", [Just in case what? In case someone injects a script into the window and wants to read it too?]),
  ("baby", "serio", [Fine, fine… only the folder the user picks.]),
  ("rust", [That is a well-designed capability: the minimum the app needs, not one folder more.]),
)

== Web content inside an app

The interface is a web page, and as with any web page, you have to take care of what runs. Three defenses, all three present in this application:

- *Content Security Policy (CSP)* in `tauri.conf.json`: it says where the window can load each type of resource from. This app only allows `'self'` for scripts and only talks to its local core and to the Playground's execution service.
- *Sanitizing what is inserted as HTML*, on the already generated HTML (not on the original text, which would corrupt technical code with generics).
- *Commands with validation*, as we saw in chapter 23: the interface is not to be trusted.

== Desktop details learned the hard way

#table(
  columns: (1fr, 2fr),
  table.header([Symptom], [Most likely cause]),
  [“My interface changes do not show up”], [WebView2 cache (Windows) or a `cargo build` that said `Finished` without `Compiling`: the interface is embedded _at compile time_.],
  [The window cannot be closed with the X or with Alt+F4], [The permission `core:window:allow-destroy` is missing and there is an `onCloseRequested` without `preventDefault`.],
  [The app closes at startup with no error], [A window in `tauri.conf.json` without a `label`.],
  [`window.confirm()` always returns “true”], [With the dialog plugin, confirm is asynchronous: it returns a promise. Build your own modal.],
  [Ctrl + wheel does not zoom], [`zoomHotkeysEnabled` is `false` by default.],
  [“Open with” does not work on macOS], [Finder does not deliver the file through `argv`, but through an event (`RunEvent::Opened`).],
  [On macOS the menu appears duplicated], [Menus must live in the system bar and be hidden from the HTML header.],
  [The new icon does not appear in the `.exe`], [Changing only a resource does not invalidate Cargo's cache: `cargo clean -p <crate> --release`.],
)

#reto("na-r3", "explicar", "An AI hands you a Tauri app with `unwrap()` in all the commands “to keep it simple”. Explain why it is worse in a desktop app than in a script, and what you would do.",
  explicacion: "A `panic` in a command does not close the window: it leaves the application alive but with a part unresponsive, and the user sees no message. It is a silent failure. Commands should return `Result<T, String>` and the interface should show the error. And the logic goes in separate functions that are tested with `cargo test` (chapter 23).")

== Watching files without losing events

Many editors save by writing a temporary file and renaming it. That is why a watcher pointed _at the file_ loses track after the first save, and one pointed at the _folder_ receives several events in a row for a single save. The robust pattern: watch the folder, filter by name and wait about 150 ms (_debounce_) before reacting.

#codigo("na-c2", ejecutable: true, ```rust
// Events (millisecond, name). Returns the names that must be processed:
// one per burst, waiting `espera` ms with no events of the same name.
fn con_debounce(eventos: &[(u64, &str)], espera: u64) -> Vec<String> {
    let mut resultado = Vec::new();
    let mut i = 0;
    while i < eventos.len() {
        let (mut ultimo, nombre) = eventos[i];
        let mut j = i + 1;
        while j < eventos.len() && eventos[j].1 == nombre && eventos[j].0 - ultimo <= espera {
            ultimo = eventos[j].0;
            j += 1;
        }
        resultado.push(nombre.to_string());
        i = j;
    }
    resultado
}

fn main() {
    let guardado = [(0, "nota.md"), (20, "nota.md"), (45, "nota.md"), (900, "nota.md")];
    println!("{:?}", con_debounce(&guardado, 150));
}
```)

#reto("na-r4", "predecir", "What does this program print?",
  codigo: ```rust
fn main() {
    let eventos = [10u64, 30, 60, 400, 420];
    let mut rafagas = 1;
    for par in eventos.windows(2) {
        if par[1] - par[0] > 150 {
            rafagas += 1;
        }
    }
    println!("{rafagas}");
}
```,
  respuesta: (imprime: "2"),
  explicacion: "The events are grouped into two bursts: (10, 30, 60) and (400, 420). Between 60 and 400 there are 340 ms (more than 150), so a new one starts.")

#reto("na-r5", "arreglar", "`es_de_tienda` should detect whether the executable lives in the Microsoft Store installation folder (`WindowsApps`) in order to hide “Check for updates”. Today it is case-sensitive and fails on `c:\\program files\\windowsapps\\...`.")

#ejercicio("na-e1", "Does it have permission?",
  enunciado: "Complete `permitido(ventanas: &[&str], permisos: &[&str], etiqueta: &str, permiso: &str) -> bool` with the rule from the example: the label must match some pattern in `ventanas` (a trailing `*` means “any suffix”) and the permission must be in the list.",
  pistas: ("`strip_suffix('*')` separates the prefix.",))

#ejercicio("na-e2", "Physical path, without prefix",
  enunciado: "Complete `sin_prefijo_verbatim(&str) -> String`: on Windows, `canonicalize` returns paths like `\\\\?\\C:\\datos` or `\\\\?\\UNC\\servidor\\carpeta`. Remove the `\\\\?\\` prefix (and for UNC return `\\\\servidor\\carpeta`). If there is no prefix, return the path unchanged.",
  pistas: ("Check the `\\\\?\\UNC\\` case first.", "`strip_prefix` returns an `Option`."))

#ejercicio("na-e3", "Grouping bursts",
  enunciado: "Complete `rafagas(&[u64], espera: u64) -> usize`: how many bursts there are if two events separated by at most `espera` ms belong to the same one. The list comes sorted; empty → 0.",
  pistas: ("Count how many gaps exceed `espera` and add 1.",))

== Details of the Definition of Done

Before considering a desktop app finished, the project guide requires six details that users notice immediately: the system's native file dialogs, an icon of your own (not Tauri's) generated with `npx tauri icon` from a 1024 × 1024 SVG, keyboard shortcuts that also work with focus in a text field, native menus on macOS without duplicates in the header, scrollbars styled with the app's theme and a layout that fills the whole window. None is required for it to _compile_, and none is detected by `cargo test`: that is why the guide treats them as acceptance criteria, not as polish.

#reto("na-r6", "explicar", "Why can an app “that compiles and passes the tests” be unfinished as a desktop application? Name three things that Rust tests do not detect.",
  explicacion: "Logic tests do not open the window, nor each system's web engine. They do not detect: a default icon, a permission missing in `capabilities` (it only fails when the function is used), differences between WebView2, WKWebView and WebKitGTK, a duplicated menu on macOS, zoom being disabled, or the app failing under the Store package. You have to test the real installer on each platform (and note what could not be tested).")

== Sources

- Official Tauri v2 documentation (`v2.tauri.app`): capabilities, permissions, windows and security (CSP).
- `dbv-specs-ops/docs/NATIVE_DESKTOP_APPS.md` (§4, §6 and §7): architecture lessons, 16 Tauri v2 pitfalls and the Definition of Done. They are the experience of a real published application, not a study; the specific behaviors of versions (for example the dialog plugin) must be re-checked with the version you use.
- `docs/ACCESIBILIDAD.md` and `docs/PUBLICACION.md` of this project: what was checked and what remained pending.
