#import "/comun/bloques.typ": *
#show: base

#capitulo("glosario", "Glosario")

Los términos están en orden alfabético. En la aplicación puedes buscarlos escribiendo su nombre en español o en inglés, y cada resultado te lleva al capítulo donde se explica.

#termino("box", "Box", "Puntero inteligente que coloca un valor en el montón; el `Box` es su único dueño.", capitulo: "punteros", alias: ("box", "puntero inteligente",))
#termino("cargo", "Cargo", "Gestor de proyectos y dependencias de Rust: compila, ejecuta, prueba y publica.", capitulo: "primeros-pasos", alias: ("cargo", "gestor de paquetes",))
#termino("data-race", "Carrera de datos (data race)", "Dos hilos acceden a la vez a un dato y al menos uno escribe, sin sincronización. En Rust seguro no compila.", capitulo: "concurrencia", alias: ("race condition", "carrera",))
#termino("clippy", "Clippy", "Analizador de código que detecta errores y malas prácticas; se puede configurar para rechazar `unwrap` o `unsafe` sin explicar.", capitulo: "revisar-codigo-ia", alias: ("lint", "analizador estático",))
#termino("clone", "Clone", "Rasgo para duplicar un valor de forma explícita con `.clone()`, a veces con coste.", capitulo: "ownership", alias: ("clonar",))
#termino("closure", "Closure", "Función anónima que puede capturar variables de su entorno.", capitulo: "iteradores", alias: ("clausura", "lambda", "función anónima",))
#termino("borrow-checker", "Comprobador de préstamos (borrow checker)", "Parte del compilador que verifica las reglas de propiedad y préstamos antes de generar el programa.", capitulo: "ownership", alias: ("borrow checker", "verificador de préstamos",))
#termino("copy", "Copy", "Rasgo de los tipos que se copian bit a bit al asignarlos (enteros, `bool`…) en lugar de moverse.", capitulo: "ownership", alias: ("copiar",))
#termino("crate", "Crate", "Unidad de compilación de Rust: una biblioteca o un programa. Se publican en crates.io.", capitulo: "cargo", alias: ("crate", "paquete", "biblioteca",))
#termino("cwe-252", "CWE-252", "Valor de retorno sin comprobar; en Rust, típicamente el `unwrap` o `expect` que ignora un posible error.", capitulo: "revisar-codigo-ia", alias: ("unwrap sin comprobar", "cwe",))
#termino("drop", "Drop", "Rasgo cuyo método se ejecuta justo antes de liberar un valor; sirve para limpiar recursos.", capitulo: "punteros", alias: ("liberar", "destructor",))
#termino("enum", "Enumeración (enum)", "Tipo que vale exactamente una de varias variantes, cada una con sus propios datos.", capitulo: "enumeraciones", alias: ("enum", "variante",))
#termino("struct", "Estructura (struct)", "Tipo que agrupa varios campos con nombre bajo un solo nombre.", capitulo: "estructuras", alias: ("struct", "registro",))
#termino("expresion", "Expresión", "Fragmento de código que produce un valor; en Rust casi todo es una expresión, incluidos `if` y los bloques.", capitulo: "conceptos-comunes", alias: ("expression", "sentencia",))
#termino("ffi", "FFI", "Interfaz para llamar a código escrito en otro lenguaje, normalmente C.", capitulo: "avanzadas", alias: ("foreign function interface", "extern",))
#termino("future", "Future y async/await", "Un `Future` es un valor que estará disponible más tarde; `async` los crea y `await` espera su resultado.", capitulo: "asincronia", alias: ("async", "await", "asincronía", "futuro",))
#termino("generico", "Genérico", "Código escrito para varios tipos a la vez mediante parámetros de tipo (`T`).", capitulo: "genericos", alias: ("generics", "parámetro de tipo",))
#termino("hashmap", "HashMap", "Colección de pares clave-valor con búsqueda rápida por clave.", capitulo: "colecciones", alias: ("diccionario", "mapa",))
#termino("iterador", "Iterador", "Objeto que produce valores uno a uno; es perezoso: no hace nada hasta que algo lo consume.", capitulo: "iteradores", alias: ("iterator", "lazy", "perezoso",))
#termino("macro", "Macro", "Código que genera código en tiempo de compilación; se reconoce por el signo `!` (`println!`).", capitulo: "primeros-pasos", alias: ("macro", "println",))
#termino("match", "match", "Expresión que compara un valor con patrones y obliga a cubrir todos los casos.", capitulo: "enumeraciones", alias: ("pattern matching", "emparejamiento",))
#termino("monomorfizacion", "Monomorfización", "El compilador genera una copia especializada del código genérico para cada tipo concreto que se usa.", capitulo: "genericos", alias: ("monomorphization",))
#termino("move", "Movimiento (move)", "Transferir la propiedad de un valor a otra variable; la variable original deja de ser válida.", capitulo: "ownership", alias: ("move", "mover",))
#termino("msix", "MSIX", "Formato de paquete de Windows con el que se publica una aplicación en la Microsoft Store.", capitulo: "publicar", alias: ("microsoft store", "paquete windows",))
#termino("mutabilidad", "Mutabilidad", "Capacidad de cambiar un valor; en Rust las variables son inmutables salvo que se declaren con `mut`.", capitulo: "conceptos-comunes", alias: ("mutable", "mut", "inmutable",))
#termino("mutex", "Mutex", "Candado que permite que un solo hilo a la vez acceda a un dato compartido.", capitulo: "concurrencia", alias: ("candado", "exclusión mutua", "lock",))
#termino("metodo", "Método", "Función asociada a un tipo cuyo primer parámetro es `self`, `&self` o `&mut self`.", capitulo: "estructuras", alias: ("method", "impl",))
#termino("modulo", "Módulo", "Agrupación de elementos con su propia visibilidad; organiza el código dentro de un crate.", capitulo: "modulos", alias: ("mod", "privacidad", "pub",))
#termino("trait-object", "Objeto de rasgo (dyn Trait)", "Valor cuyo tipo concreto se decide en ejecución y se usa a través de un rasgo (`Box<dyn Figura>`).", capitulo: "poo", alias: ("dyn", "dynamic dispatch", "polimorfismo",))
#termino("operador-interrogacion", "Operador ?", "Devuelve el error al llamador si la operación falló y, si no, continúa con el valor.", capitulo: "errores", alias: ("propagar errores", "question mark",))
#termino("option", "Option", "Enumeración estándar `Some(valor)` o `None`: expresa que un valor puede no existir, sin nulos.", capitulo: "enumeraciones", alias: ("option", "nulo", "null", "some", "none",))
#termino("ownership", "Ownership (propiedad)", "Regla de Rust por la que cada valor tiene una única variable dueña; cuando el dueño sale de ámbito, el valor se libera.", capitulo: "ownership", alias: ("ownership", "propiedad", "dueño",))
#termino("patron", "Patrón", "Forma que puede tener un valor, usada en `match`, `if let`, `let` y parámetros.", capitulo: "patrones", alias: ("pattern", "refutable",))
#termino("stack-heap", "Pila y montón (stack y heap)", "Dos zonas de memoria: la pila guarda valores de tamaño fijo y se libera sola al salir de la función; el montón guarda datos de tamaño dinámico.", capitulo: "ownership", alias: ("stack", "heap", "pila", "montón",))
#termino("test", "Prueba (test)", "Función marcada con `#[test]` que verifica un comportamiento; se ejecuta con `cargo test`.", capitulo: "pruebas", alias: ("testing", "assert", "prueba unitaria",))
#termino("borrow", "Préstamo (borrow)", "Referencia a un valor sin tomar su propiedad: compartida (`&T`) o mutable (`&mut T`).", capitulo: "ownership", alias: ("borrow", "prestar", "referencia",))
#termino("panic", "Pánico (panic)", "Fallo irrecuperable: el programa se detiene. Se produce con `panic!`, `unwrap` sobre un error o un índice fuera de rango.", capitulo: "errores", alias: ("panic!", "unwrap", "expect",))
#termino("rasgo", "Rasgo (trait)", "Conjunto de métodos que un tipo se compromete a ofrecer; es el mecanismo de abstracción de Rust.", capitulo: "genericos", alias: ("trait", "interfaz",))
#termino("rc", "Rc y Arc", "Contadores de referencias para tener varios dueños de un valor; `Arc` es la versión segura entre hilos.", capitulo: "punteros", alias: ("rc", "arc", "contador de referencias",))
#termino("refcell", "RefCell", "Mutabilidad interior: las reglas de préstamo se comprueban en ejecución en lugar de al compilar.", capitulo: "punteros", alias: ("interior mutability", "mutabilidad interior",))
#termino("result", "Result", "Enumeración estándar `Ok(valor)` o `Err(error)` para operaciones que pueden fallar.", capitulo: "errores", alias: ("result", "error recuperable",))
#termino("send-sync", "Send y Sync", "Rasgos marcadores que dicen si un tipo se puede mover a otro hilo (`Send`) o compartir entre hilos (`Sync`).", capitulo: "concurrencia", alias: ("send", "sync", "hilos",))
#termino("shadowing", "Sombreado (shadowing)", "Declarar una variable con el mismo nombre que otra anterior; la nueva «tapa» a la anterior.", capitulo: "conceptos-comunes", alias: ("shadowing", "sombrear",))
#termino("string", "String y &str", "`String` es texto propio y ampliable en el montón; `&str` es una vista prestada de texto UTF-8.", capitulo: "colecciones", alias: ("cadena", "texto", "utf-8",))
#termino("tauri", "Tauri", "Marco para crear aplicaciones de escritorio con interfaz web y núcleo en Rust.", capitulo: "tauri", alias: ("webview", "aplicación de escritorio",))
#termino("unsafe", "unsafe", "Bloque donde el programador, y no el compilador, garantiza ciertas condiciones de seguridad de memoria.", capitulo: "avanzadas", alias: ("inseguro", "código inseguro",))
#termino("vec", "Vec", "Vector: lista de tamaño variable de elementos del mismo tipo, en el montón.", capitulo: "colecciones", alias: ("vector", "lista",))
#termino("lifetime", "Vida (lifetime)", "Tramo del programa durante el que una referencia es válida; el compilador lo comprueba y a veces hay que anotarlo (`'a`).", capitulo: "genericos", alias: ("lifetime", "vida de una referencia", "tiempo de vida",))

// dialogo-27-glosario

#dialogo(
  ("baby", "contento", [¡Me he leído el glosario entero! Ya sé qué es un _lifetime_.]),
  ("rust", "duda", [¿Y sabrías escribir uno?]),
  ("baby", "serio", […Sé dónde está la definición.]),
  ("rust", "contento", [Es un principio. Ahora vuelve al capítulo y haz el ejercicio: las palabras se aprenden usándolas.]),
)
