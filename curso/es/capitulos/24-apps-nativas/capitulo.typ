#import "/comun/bloques.typ": *
#show: base

#capitulo("nativas", "Aplicaciones nativas: permisos, seguridad y detalles de escritorio", numero: 24)

Una aplicación hecha con Tauri compila y abre una ventana, pero todavía no es una aplicación de escritorio de verdad: faltan los permisos bien afinados, la seguridad del contenido web, el comportamiento por sistema operativo y los pequeños detalles que los usuarios notan al instante. Este capítulo reúne lo que cuesta más horas descubrir por tu cuenta. Casi todo viene de problemas reales de aplicaciones publicadas (la guía de arquitectura del proyecto los numera), y varios se comprueban con lógica pura que sí puedes escribir en Rust estándar.

== El modelo de seguridad: capacidades

En Tauri v2, la interfaz no puede hacer nada que no le hayas concedido. Cada ventana tiene _capacidades_ (`capabilities/*.json`): una lista de permisos para una lista de ventanas.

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

Reglas que conviene tener claras:

- `"windows"` filtra por la _etiqueta_ de la ventana, con patrones tipo glob (`doc-*`). Una ventana creada en ejecución con una etiqueta que no case no recibe _ningún_ permiso, y falla con un error de ACL.
- Un permiso para una operación no cubre otra parecida: cerrar una ventana (`allow-close`) y destruirla (`allow-destroy`) son permisos distintos y a veces hacen falta los dos.
- Pasar por `core:default` no concede todo: solo lecturas de estado. Los permisos que modifican algo se piden uno a uno. Es el principio de _mínimo privilegio_.
- Lo que funciona sin permiso en un motor web puede exigirlo en otro (imprimir funciona en WebView2 y necesita `core:webview:allow-print` en el de macOS). No asumas que lo probado en una plataforma vale para las otras.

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

#reto("na-r1", "predecir", "¿Qué imprime este programa?",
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
  explicacion: "`doc-*` casa con cualquier etiqueta que empiece por `doc-`; `main` sin asterisco exige igualdad exacta, y `main2` no es `main`. Es justo lo que hace Tauri con las etiquetas de ventana.")

#reto("na-r2", "explicar", "Una IA «arregla» un error `not allowed by ACL` añadiendo el permiso a todas las ventanas con `\"windows\": [\"*\"]` y una lista larga de permisos. ¿Qué problema tiene?",
  explicacion: "Concede a cualquier ventana (incluidas las que carguen contenido que no controlas) permisos que solo necesita una. Rompe el mínimo privilegio. Lo correcto es averiguar qué ventana necesita qué permiso, y dárselo solo a esa; y si es una etiqueta dinámica, usar un patrón concreto (`doc-*`), no un comodín general.")

// dialogo-24-apps-nativas

#dialogo(
  ("baby", "contento", [Le he dado a mi app permiso para leer todo el disco. Por si acaso.]),
  ("rust", "susto", [¿Por si acaso qué? ¿Por si alguien mete un script en la ventana y quiere leerlo también?]),
  ("baby", "serio", [Vale, vale… solo la carpeta que elija el usuario.]),
  ("rust", [Eso es una capacidad bien pensada: lo mínimo para lo que hace la app, ni una carpeta más.]),
)

== Contenido web dentro de una app

La interfaz es una web, y como en cualquier web, hay que cuidar lo que se ejecuta. Tres defensas, las tres presentes en esta aplicación:

- *Política de seguridad de contenido (CSP)* en `tauri.conf.json`: dice de dónde puede cargar cada tipo de recurso la ventana. Esta app solo permite `'self'` para los scripts y solo habla con su núcleo local y con el servicio de ejecución del Playground.
- *Sanear lo que se inserta como HTML*, sobre el HTML ya generado (no sobre el texto original, que corrompería el código técnico con genéricos).
- *Comandos con validación*, como vimos en el capítulo 23: la interfaz no es de fiar.

== Detalles de escritorio que se aprenden por las malas

#table(
  columns: (1fr, 2fr),
  table.header([Síntoma], [Causa más probable]),
  [«Mis cambios de interfaz no aparecen»], [Caché del WebView2 (Windows) o un `cargo build` que dijo `Finished` sin `Compiling`: la interfaz se incrusta _al compilar_.],
  [La ventana no se puede cerrar con la X ni con Alt+F4], [Falta el permiso `core:window:allow-destroy` y hay un `onCloseRequested` sin `preventDefault`.],
  [La app se cierra al arrancar sin error], [Una ventana de `tauri.conf.json` sin `label`.],
  [`window.confirm()` siempre devuelve «verdadero»], [Con el plugin de diálogos el confirm es asíncrono: devuelve una promesa. Construye un modal propio.],
  [Ctrl + rueda no hace zoom], [`zoomHotkeysEnabled` vale `false` por defecto.],
  [«Abrir con» no funciona en macOS], [Finder no entrega el fichero por `argv`, sino por un evento (`RunEvent::Opened`).],
  [En macOS el menú aparece duplicado], [Los menús deben vivir en la barra del sistema y ocultarse de la cabecera HTML.],
  [El icono nuevo no aparece en el `.exe`], [Cambiar solo un recurso no invalida la caché de Cargo: `cargo clean -p <crate> --release`.],
)

#reto("na-r3", "explicar", "Una IA te entrega una app Tauri con `unwrap()` en todos los comandos «para simplificar». Explica por qué es peor en una app de escritorio que en un script, y qué harías.",
  explicacion: "Un `panic` en un comando no cierra la ventana: deja la aplicación viva pero con una parte sin responder, y el usuario no ve ningún mensaje. Es un fallo silencioso. Los comandos deben devolver `Result<T, String>` y la interfaz mostrar el error. Y la lógica va en funciones separadas que se prueban con `cargo test` (capítulo 23).")

== Vigilar ficheros sin perder eventos

Muchos editores guardan escribiendo un fichero temporal y renombrándolo. Por eso un vigilante apuntado _al fichero_ pierde el rastro tras el primer guardado, y uno apuntado a la _carpeta_ recibe varios eventos seguidos por un solo guardado. El patrón robusto: vigilar la carpeta, filtrar por nombre y esperar unos 150 ms (_debounce_) antes de reaccionar.

#codigo("na-c2", ejecutable: true, ```rust
// Eventos (milisegundo, nombre). Devuelve los nombres que hay que procesar:
// uno por ráfaga, esperando `espera` ms sin eventos del mismo nombre.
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

#reto("na-r4", "predecir", "¿Qué imprime este programa?",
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
  explicacion: "Los eventos se agrupan en dos ráfagas: (10, 30, 60) y (400, 420). Entre 60 y 400 hay 340 ms (más que 150), así que empieza una nueva.")

#reto("na-r5", "arreglar", "`es_de_tienda` debería detectar si el ejecutable vive en la carpeta de instalación de la Microsoft Store (`WindowsApps`) para ocultar «Buscar actualizaciones». Hoy distingue mayúsculas de minúsculas y falla en `c:\\program files\\windowsapps\\...`.")

#ejercicio("na-e1", "¿Tiene permiso?",
  enunciado: "Completa `permitido(ventanas: &[&str], permisos: &[&str], etiqueta: &str, permiso: &str) -> bool` con la regla del ejemplo: la etiqueta debe casar con algún patrón de `ventanas` (un `*` final significa «cualquier sufijo») y el permiso debe estar en la lista.",
  pistas: ("`strip_suffix('*')` separa el prefijo.",))

#ejercicio("na-e2", "Ruta física, sin prefijo",
  enunciado: "Completa `sin_prefijo_verbatim(&str) -> String`: en Windows, `canonicalize` devuelve rutas como `\\\\?\\C:\\datos` o `\\\\?\\UNC\\servidor\\carpeta`. Quita el prefijo `\\\\?\\` (y para UNC devuelve `\\\\servidor\\carpeta`). Si no hay prefijo, devuelve la ruta igual.",
  pistas: ("Comprueba primero el caso `\\\\?\\UNC\\`.", "`strip_prefix` devuelve un `Option`."))

#ejercicio("na-e3", "Agrupar ráfagas",
  enunciado: "Completa `rafagas(&[u64], espera: u64) -> usize`: cuántas ráfagas hay si dos eventos separados como máximo `espera` ms pertenecen a la misma. La lista viene ordenada; vacía → 0.",
  pistas: ("Cuenta cuántos saltos superan `espera` y suma 1.",))

== Detalles de la Definición de Hecho

Antes de dar por terminada una app de escritorio, la guía del proyecto exige seis detalles que los usuarios notan de inmediato: diálogos de archivo nativos del sistema, un icono propio (no el de Tauri) generado con `npx tauri icon` desde un SVG de 1024 × 1024, atajos de teclado que funcionen también con el foco en un campo de texto, menús nativos en macOS sin duplicados en la cabecera, barras de desplazamiento con el tema de la app y un diseño que ocupe toda la ventana. Ninguno es obligatorio para que _compile_, y ninguno se detecta con `cargo test`: por eso la guía los trata como criterios de aceptación, no como pulido.

#reto("na-r6", "explicar", "¿Por qué una app «que compila y pasa los tests» puede no estar terminada como aplicación de escritorio? Nombra tres cosas que los tests de Rust no detectan.",
  explicacion: "Los tests de lógica no abren la ventana, ni el motor web de cada sistema. No detectan: un icono por defecto, un permiso que falta en `capabilities` (falla solo al usar la función), diferencias entre WebView2, WKWebView y WebKitGTK, un menú duplicado en macOS, que el zoom esté desactivado o que la app falle bajo el paquete de la Store. Hay que probar el instalador real en cada plataforma (y anotar lo que no se pudo probar).")

== Fuentes

- Documentación oficial de Tauri v2 (`v2.tauri.app`): capacidades, permisos, ventanas y seguridad (CSP).
- `dbv-specs-ops/docs/NATIVE_DESKTOP_APPS.md` (§4, §6 y §7): lecciones de arquitectura, 16 trampas de Tauri v2 y Definición de Hecho. Son experiencia de una aplicación real publicada, no un estudio; los comportamientos concretos de versiones (por ejemplo el plugin de diálogos) hay que volver a comprobarlos con la versión que uses.
- `docs/ACCESIBILIDAD.md` y `docs/PUBLICACION.md` de este proyecto: lo que se comprobó y lo que quedó pendiente.
