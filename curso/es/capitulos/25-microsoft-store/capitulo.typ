#import "/comun/bloques.typ": *
#show: base

#capitulo("publicar", "Publicar en la Microsoft Store y en otros canales", numero: 25)

Una aplicación que solo funciona en tu equipo no es un producto. Publicarla es otra parte del trabajo, con sus propias reglas, plazos y formas de fallar. Este capítulo recorre los canales más habituales y se centra en la Microsoft Store, con la que sí hay experiencia real documentada en este proyecto: una publicación aprobada, con un rechazo por el camino.

Una advertencia de método: las condiciones de las tiendas (precios, formularios, requisitos) _cambian_. Lo que sigue refleja lo comprobado al redactar el capítulo (diciembre de 2026); antes de decidir, confírmalo en la documentación oficial de cada tienda.

== Los canales

#table(
  columns: (auto, 1fr, 1fr, 1fr),
  table.header([Canal], [Firma], [Revisión], [Actualizaciones]),
  [GitHub Releases (propio)], [Opcional], [Ninguna], [Las gestionas tú (por ejemplo con el plugin de actualización)],
  [Microsoft Store (MSIX)], [La tienda firma tras certificar], [Automática y manual, días], [Las gestiona la tienda],
  [Mac App Store], [Certificado propio obligatorio (Apple Developer Program, de pago anual)], [Manual y estricta], [Las gestiona la tienda],
  [Catálogos de terceros (por ejemplo Uptodown)], [Normalmente no exigen firma de plataforma], [Editorial, sin plazo garantizado], [No integradas: el usuario reinstala],
  [AppImageHub (Linux)], [No], [Automática: un bot prueba la app], [Enlaza a tus Releases],
)

Fuente de la tabla: la guía de publicación de este proyecto (`MARKETPLACE_PUBLISHING.md`, §1), que resume una publicación real. En cuanto al coste: Microsoft anunció en septiembre de 2025 el registro gratuito para desarrolladores individuales, y en mayo de 2026 retiró también la cuota de las empresas; con una salvedad, que la documentación oficial indica que depende del flujo de registro y del mercado, así que hay que mirar qué te muestra la consola en el momento de registrarte.

#reto("pu-r1", "explicar", "La guía dice: «antes de asumir que hace falta comprar un certificado de firma de código, comprueba si la tienda ofrece auto-firma tras certificación». ¿Qué ventaja y qué coste tiene esa vía?",
  explicacion: "Elimina el bloqueo más caro y lento (comprar y custodiar un certificado) a cambio de un empaquetado adicional (MSIX) y de pasar la certificación de la tienda. Ese empaquetado se puede automatizar. El coste es la dependencia de la tienda: revisiones, plazos y reglas propias, y que la actualización la hace la tienda, no tú.")

== De Tauri a MSIX

Tauri genera de serie instaladores NSIS, `.dmg`, `.deb` o AppImage, pero no MSIX. Para la Store hace falta un paso más, normalmente con una herramienta de terceros. Antes de instalarla, hay que auditarla como cualquier dependencia (capítulos 5 y 15):

- Licencia compatible (MIT, Apache…), sin cláusulas restrictivas.
- Señales de adopción real (descargas mensuales), no un paquete recién publicado.
- Cadena de suministro cuidada (publicación desde CI con identidad verificable, sin tokens manuales).
- Sin incidencias de seguridad abiertas relevantes.
- Comprobar cómo invoca al CLI de Tauri (por ejemplo, con un flag para usar `npm` si el proyecto no tiene `cargo-tauri`).

// dialogo-25-microsoft-store

#dialogo(
  ("baby", "contento", [¡Mi app ya está en la Store! Bueno, casi. Dice que la identidad no coincide.]),
  ("rust", "contento", [Bienvenido a la parte del desarrollo que no sale en los tutoriales.]),
  ("baby", "duda", [¿Y eso se arregla con Rust?]),
  ("rust", [Se arregla leyendo: el nombre, el editor y la versión del paquete tienen que ser exactamente los de la consola de socios. Ni el compilador más listo te salva de un guion de más.]),
)

== La identidad del paquete tiene que coincidir con la consola

El paquete MSIX lleva una identidad (nombre del paquete, editor) que _tiene que coincidir exactamente_ con la que reservaste en la consola de la tienda. Un nombre técnico interno (el del repositorio) puede no estar reservado aunque sí lo esté el comercial. Dos fallos reales documentados:

- El nombre del ejecutable esperado dentro del paquete se deriva del nombre visible. Si no coincide con el binario compilado, el empaquetado falla con «Executable not found», no con un aviso claro. Si renombras el producto de cara al usuario, renombra también el binario en el mismo cambio.
- La mayoría de las consolas permiten reservar _nombres adicionales_ bajo la misma identidad: es más sencillo que forzar el manifiesto a usar el nombre comercial si eso rompe otro canal ya publicado.

#codigo("pu-c1", ejecutable: true, ```rust
struct Identidad<'a> {
    nombre_paquete: &'a str,
    editor: &'a str,
    nombre_visible: &'a str,
}

// Devuelve los campos que NO coinciden con lo reservado en la consola.
fn diferencias(manifiesto: &Identidad, consola: &Identidad) -> Vec<&'static str> {
    let mut d = Vec::new();
    if manifiesto.nombre_paquete != consola.nombre_paquete {
        d.push("nombre_paquete");
    }
    if manifiesto.editor != consola.editor {
        d.push("editor");
    }
    if manifiesto.nombre_visible != consola.nombre_visible {
        d.push("nombre_visible");
    }
    d
}

fn main() {
    let consola = Identidad {
        nombre_paquete: "Autor.CursoDeRust",
        editor: "CN=ABC123",
        nombre_visible: "Curso de Rust",
    };
    let manifiesto = Identidad {
        nombre_paquete: "Autor.CursoDeRust",
        editor: "CN=ABC123",
        nombre_visible: "dbv-rust-course",
    };
    println!("{:?}", diferencias(&manifiesto, &consola));
}
```)

(Los valores del ejemplo son inventados.) La comprobación es trivial; lo difícil es acordarse de hacerla _antes_ de enviar el paquete a certificación, no después de un rechazo.

#reto("pu-r2", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
fn main() {
    let consola = "Curso de Rust";
    let manifiesto = "curso de rust";
    println!("{}", consola == manifiesto);
}
```,
  respuesta: (imprime: "false"),
  explicacion: "La comparación distingue mayúsculas de minúsculas. «Coincidir exactamente» significa exactamente: el nombre del manifiesto y el reservado en la consola deben ser idénticos, carácter a carácter.")

== La trampa de la virtualización (VFS)

Un paquete MSIX redirige de forma transparente lo que la app escribe en `AppData\Roaming`, `AppData\Local` y `%TEMP%` a una carpeta virtual del paquete (`...\Packages\<familia>\LocalCache\...`). En `tauri dev` y con el instalador NSIS no ocurre, así que *este fallo solo aparece en la Store*. Rompe cualquier flujo en que tu app escribe un fichero temporal y le pasa la ruta a otro programa (el compilador de Rust de este curso, `typst`, `ffmpeg`…): el proceso externo busca en la ruta física y no encuentra nada.

Las reglas que la guía fija para apps que lanzan procesos externos:

+ Preferir `stdin` a ficheros temporales de entrada, si la herramienta lo admite.
+ Resolver la ruta física real con `canonicalize` y quitar el prefijo `\\?\` (ejercicio del capítulo 24).
+ Nombres temporales _únicos por invocación_ (`prefijo-pid-contador`) con limpieza automática (`Drop`), nunca nombres fijos.
+ No creer que moverlo a otra carpeta de `AppData` o a `%TEMP%` lo evita: también se virtualizan.

#codigo("pu-c2", ejecutable: true, ```rust
use std::sync::atomic::{AtomicU64, Ordering};

static CONTADOR: AtomicU64 = AtomicU64::new(0);

fn nombre_temporal(prefijo: &str, pid: u32) -> String {
    let n = CONTADOR.fetch_add(1, Ordering::Relaxed);
    format!("{prefijo}-{pid}-{n}")
}

fn main() {
    println!("{}", nombre_temporal("curso", 4242));
    println!("{}", nombre_temporal("curso", 4242));
}
```)

#reto("pu-r3", "explicar", "Tu app funciona perfecta con `tauri dev` y con el instalador normal, pero con el MSIX de la Store el botón «Ejecutar» falla con «input file not found». ¿Qué sospechas y cómo lo compruebas?",
  explicacion: "La virtualización de ficheros de MSIX: la app escribe el temporal en una ruta que el sistema redirige, y el proceso externo mira en la ruta física. Se comprueba instalando el MSIX real (no el modo desarrollo), preferiblemente en un equipo donde ya existe la carpeta de datos de la app, y mirando las rutas con las que se llama al proceso. La solución es pasar la entrada por stdin o resolver la ruta física antes de lanzarlo. Este curso lo tiene marcado como prueba pendiente (P2).")

#reto("pu-r4", "arreglar", "`nombre_temporal` usa un nombre fijo, así que dos ejecuciones simultáneas se pisan. Haz que cada invocación obtenga un nombre distinto.")

== Un solo binario, dos canales

Si distribuyes el mismo programa por la Store y por tu web, la Store se encarga de actualizar la versión de la Store. Si el botón «Buscar actualizaciones» sigue activo y apunta a tus Releases, el usuario podría acabar con una instalación paralela. La solución de la guía: detectar si el ejecutable vive en la carpeta de instalación de la Store (`WindowsApps`) y ocultar la actualización manual. Es el ejercicio `na-r5` del capítulo anterior. Y ojo con renombrar el producto: los usuarios existentes pueden ver una instalación nueva en lugar de una actualización.

== La lista de envío

#table(
  columns: (auto, 1fr),
  table.header([Paso], [Detalle]),
  [1], [Reservar el nombre y la identidad en la consola.],
  [2], [Copiar la identidad real al empaquetado y verificar que el manifiesto coincide _exactamente_.],
  [3], [Regenerar el paquete.],
  [4], [Publicar una política de privacidad y enlazarla (casi todas las tiendas la exigen si la app trata datos de cualquier modo).],
  [5], [Rellenar la ficha con los límites reales de _esa_ tienda; no reutilizar sin revisar el texto de otra.],
  [6], [Comprobar _a ojo_ los iconos y recursos generados: pueden ser marcadores de posición silenciosos.],
  [7], [Pasar el kit de certificación local de la tienda (Windows App Certification Kit).],
  [8], [Probar el MSIX instalado de verdad, no solo `tauri dev`.],
  [9], [Enviar. Si lo rechazan, leer la política citada literalmente antes de suponer la causa.],
)

El rechazo real del proyecto de referencia fue «tile con imagen por defecto»; la causa no era una omisión de subida, sino un fallo silencioso al generar los recursos: todos los iconos eran del mismo color. Por eso el paso 6 existe.

#reto("pu-r5", "explicar", "¿Qué debe decir, como mínimo, la política de privacidad de esta aplicación (curso con progreso local, Playground opcional y asistente de IA opcional)? Redacta los puntos, no el texto legal.",
  explicacion: "Que no hay cuentas ni telemetría; que el progreso se guarda solo en el equipo y se puede borrar; que el código se ejecuta localmente y solo se envía al servicio público del Playground al pulsar «Ejecutar» y con permiso previo; que el asistente de IA está desactivado hasta que se conecta uno y, si se conecta, qué datos se le envían (pregunta, texto del capítulo, código y salida del compilador), a qué modelo (local o de nube con clave propia) y dónde se guarda la clave (llavero del sistema). La política concreta está en `docs/PUBLICACION.md`.")

#ejercicio("pu-e1", "Comparar identidades",
  enunciado: "Completa `diferencias(manifiesto, consola) -> Vec<&'static str>`: los nombres de los campos que no coinciden (`\"nombre_paquete\"`, `\"editor\"`, `\"nombre_visible\"`), en ese orden. La estructura `Identidad` ya está definida.",
  pistas: ("Comparación exacta con `!=`.",))

#ejercicio("pu-e2", "Temporal único",
  enunciado: "Completa `NombreTemporal::siguiente(prefijo, pid) -> String` con formato `prefijo-pid-n`, donde `n` empieza en 0 y sube en cada llamada de la misma instancia.",
  pistas: ("Guarda un contador en la estructura.",))

#ejercicio("pu-e3", "Límites de la ficha",
  enunciado: "Completa `recortar(texto: &str, maximo: usize) -> String`: si el texto tiene más de `maximo` caracteres, devuelve los primeros `maximo - 1` seguidos de `…`; si no, lo devuelve igual. Con `maximo == 0`, cadena vacía. Cuenta caracteres, no bytes.",
  pistas: ("`chars().take(n).collect::<String>()`.",))

#ejercicio("pu-e4", "Lista de envío",
  enunciado: "Completa `pendientes(hechos: &[bool]) -> Vec<usize>`: los números de paso (empezando en 1) que aún no están hechos.",
  pistas: ("`enumerate()` y `filter`.",))

== Fuentes

- Guía de publicación en marketplaces del proyecto (`dbv-specs-ops/docs/MARKETPLACE_PUBLISHING.md`): comparativa de canales, MSIX, virtualización y lista de envío, a partir de una publicación real en la Microsoft Store (con un rechazo) y un envío a Uptodown. Es experiencia de práctica, no un estudio.
- Windows Developer Blog: «Free developer registration for individual developers on Microsoft Store» (10 de septiembre de 2025) y «Publish to Microsoft Store as a company now with free registration and faster onboarding» (7 de mayo de 2026).
- `docs/PUBLICACION.md` de este proyecto: su lista concreta y lo que sigue sin comprobar (no se ha generado ni probado el MSIX de este curso).
- *Por verificar*: los detalles de la firma automática de la Store y las condiciones de registro vigentes; confirmarlos en la documentación oficial antes de publicar.
