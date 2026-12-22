#import "/comun/bloques.typ": *
#show: base

#capitulo("glosario", "Glossary")

The terms are in alphabetical order. In the app you can search for them by typing their name in English or in Spanish, and each result takes you to the chapter where it is explained.

#termino("borrow", "Borrow", "A reference to a value without taking its ownership: shared (`&T`) or mutable (`&mut T`).", capitulo: "ownership", alias: ("borrow", "préstamo", "prestar", "referencia", "reference",))
#termino("borrow-checker", "Borrow checker", "The part of the compiler that verifies the ownership and borrowing rules before generating the program.", capitulo: "ownership", alias: ("borrow checker", "comprobador de préstamos", "verificador de préstamos",))
#termino("box", "Box", "A smart pointer that places a value on the heap; the `Box` is its only owner.", capitulo: "punteros", alias: ("box", "puntero inteligente", "smart pointer",))
#termino("cargo", "Cargo", "Rust's project and dependency manager: it builds, runs, tests and publishes.", capitulo: "primeros-pasos", alias: ("cargo", "gestor de paquetes", "package manager",))
#termino("clippy", "Clippy", "A code analyzer that detects errors and bad practices; it can be configured to reject `unwrap` or `unsafe` without explanation.", capitulo: "revisar-codigo-ia", alias: ("lint", "analizador estático", "static analyzer",))
#termino("clone", "Clone", "A trait to duplicate a value explicitly with `.clone()`, sometimes at a cost.", capitulo: "ownership", alias: ("clonar", "clone",))
#termino("closure", "Closure", "An anonymous function that can capture variables from its environment.", capitulo: "iteradores", alias: ("clausura", "lambda", "función anónima", "anonymous function",))
#termino("copy", "Copy", "A trait for types that are copied bit by bit on assignment (integers, `bool`…) instead of being moved.", capitulo: "ownership", alias: ("copiar", "copy",))
#termino("crate", "Crate", "Rust's compilation unit: a library or a program. They are published on crates.io.", capitulo: "cargo", alias: ("crate", "paquete", "biblioteca", "library",))
#termino("cwe-252", "CWE-252", "Unchecked return value; in Rust, typically the `unwrap` or `expect` that ignores a possible error.", capitulo: "revisar-codigo-ia", alias: ("unwrap sin comprobar", "unchecked unwrap", "cwe",))
#termino("data-race", "Data race", "Two threads access a piece of data at the same time and at least one writes, without synchronization. In safe Rust it does not compile.", capitulo: "concurrencia", alias: ("carrera de datos", "race condition", "carrera",))
#termino("drop", "Drop", "A trait whose method runs right before a value is freed; it is used to clean up resources.", capitulo: "punteros", alias: ("liberar", "destructor", "free",))
#termino("enum", "Enum", "A type that is exactly one of several variants, each with its own data.", capitulo: "enumeraciones", alias: ("enumeración", "enum", "variante", "variant",))
#termino("expresion", "Expression", "A fragment of code that produces a value; in Rust almost everything is an expression, including `if` and blocks.", capitulo: "conceptos-comunes", alias: ("expresión", "expression", "sentencia", "statement",))
#termino("ffi", "FFI", "An interface for calling code written in another language, normally C.", capitulo: "avanzadas", alias: ("foreign function interface", "extern",))
#termino("future", "Future and async/await", "A `Future` is a value that will be available later; `async` creates them and `await` waits for their result.", capitulo: "asincronia", alias: ("async", "await", "asincronía", "futuro", "future",))
#termino("generico", "Generic", "Code written for several types at once through type parameters (`T`).", capitulo: "genericos", alias: ("genérico", "generics", "parámetro de tipo", "type parameter",))
#termino("hashmap", "HashMap", "A collection of key-value pairs with fast lookup by key.", capitulo: "colecciones", alias: ("diccionario", "dictionary", "mapa", "map",))
#termino("iterador", "Iterator", "An object that produces values one by one; it is lazy: it does nothing until something consumes it.", capitulo: "iteradores", alias: ("iterador", "iterator", "lazy", "perezoso",))
#termino("lifetime", "Lifetime", "The stretch of the program during which a reference is valid; the compiler checks it and sometimes it has to be annotated (`'a`).", capitulo: "genericos", alias: ("vida (lifetime)", "vida de una referencia", "tiempo de vida", "lifetime",))
#termino("macro", "Macro", "Code that generates code at compile time; recognizable by the `!` sign (`println!`).", capitulo: "primeros-pasos", alias: ("macro", "println",))
#termino("match", "match", "An expression that compares a value with patterns and forces you to cover every case.", capitulo: "enumeraciones", alias: ("pattern matching", "emparejamiento",))
#termino("metodo", "Method", "A function associated with a type whose first parameter is `self`, `&self` or `&mut self`.", capitulo: "estructuras", alias: ("método", "method", "impl",))
#termino("modulo", "Module", "A grouping of items with its own visibility; it organizes the code inside a crate.", capitulo: "modulos", alias: ("módulo", "mod", "privacidad", "privacy", "pub",))
#termino("monomorfizacion", "Monomorphization", "The compiler generates a specialized copy of the generic code for each concrete type that is used.", capitulo: "genericos", alias: ("monomorfización", "monomorphization",))
#termino("move", "Move", "Transferring the ownership of a value to another variable; the original variable stops being valid.", capitulo: "ownership", alias: ("movimiento", "move", "mover",))
#termino("msix", "MSIX", "A Windows package format used to publish an application on the Microsoft Store.", capitulo: "publicar", alias: ("microsoft store", "paquete windows", "windows package",))
#termino("mutabilidad", "Mutability", "The ability to change a value; in Rust variables are immutable unless declared with `mut`.", capitulo: "conceptos-comunes", alias: ("mutabilidad", "mutable", "mut", "inmutable", "immutable",))
#termino("mutex", "Mutex", "A lock that lets only one thread at a time access shared data.", capitulo: "concurrencia", alias: ("candado", "exclusión mutua", "mutual exclusion", "lock",))
#termino("operador-interrogacion", "The ? operator", "It returns the error to the caller if the operation failed and, if not, continues with the value.", capitulo: "errores", alias: ("operador ?", "propagar errores", "error propagation", "question mark",))
#termino("option", "Option", "The standard enum `Some(value)` or `None`: it expresses that a value may not exist, without nulls.", capitulo: "enumeraciones", alias: ("option", "nulo", "null", "some", "none",))
#termino("ownership", "Ownership", "Rust's rule that each value has a single owning variable; when the owner goes out of scope, the value is freed.", capitulo: "ownership", alias: ("ownership", "propiedad", "dueño", "owner",))
#termino("panic", "Panic", "An unrecoverable failure: the program stops. It is caused by `panic!`, by `unwrap` on an error or by an index out of range.", capitulo: "errores", alias: ("pánico", "panic!", "unwrap", "expect",))
#termino("patron", "Pattern", "A shape a value can have, used in `match`, `if let`, `let` and parameters.", capitulo: "patrones", alias: ("patrón", "pattern", "refutable",))
#termino("stack-heap", "Stack and heap", "Two areas of memory: the stack holds fixed-size values and is freed on its own when leaving the function; the heap holds dynamically sized data.", capitulo: "ownership", alias: ("pila y montón", "stack", "heap", "pila", "montón",))
#termino("rasgo", "Trait", "A set of methods that a type commits to offering; it is Rust's abstraction mechanism.", capitulo: "genericos", alias: ("rasgo", "trait", "interfaz", "interface",))
#termino("rc", "Rc and Arc", "Reference counters for having several owners of a value; `Arc` is the thread-safe version.", capitulo: "punteros", alias: ("rc", "arc", "contador de referencias", "reference counting",))
#termino("refcell", "RefCell", "Interior mutability: the borrowing rules are checked at run time instead of at compile time.", capitulo: "punteros", alias: ("interior mutability", "mutabilidad interior",))
#termino("result", "Result", "The standard enum `Ok(value)` or `Err(error)` for operations that can fail.", capitulo: "errores", alias: ("result", "error recuperable", "recoverable error",))
#termino("send-sync", "Send and Sync", "Marker traits that say whether a type can be moved to another thread (`Send`) or shared between threads (`Sync`).", capitulo: "concurrencia", alias: ("send", "sync", "hilos", "threads",))
#termino("shadowing", "Shadowing", "Declaring a variable with the same name as an earlier one; the new one “covers” the previous one.", capitulo: "conceptos-comunes", alias: ("shadowing", "sombreado", "sombrear",))
#termino("string", "String and &str", "`String` is owned, growable text on the heap; `&str` is a borrowed view of UTF-8 text.", capitulo: "colecciones", alias: ("cadena", "texto", "text", "utf-8",))
#termino("struct", "Struct", "A type that groups several named fields under a single name.", capitulo: "estructuras", alias: ("estructura", "struct", "registro", "record",))
#termino("tauri", "Tauri", "A framework for building desktop applications with a web interface and a Rust core.", capitulo: "tauri", alias: ("webview", "aplicación de escritorio", "desktop application",))
#termino("test", "Test", "A function marked with `#[test]` that verifies a behavior; it runs with `cargo test`.", capitulo: "pruebas", alias: ("prueba", "prueba unitaria", "unit test", "testing", "assert",))
#termino("trait-object", "Trait object (dyn Trait)", "A value whose concrete type is decided at run time and is used through a trait (`Box<dyn Figura>`).", capitulo: "poo", alias: ("objeto de rasgo", "dyn", "dynamic dispatch", "polimorfismo", "polymorphism",))
#termino("unsafe", "unsafe", "A block where the programmer, not the compiler, guarantees certain memory-safety conditions.", capitulo: "avanzadas", alias: ("inseguro", "código inseguro", "unsafe code",))
#termino("vec", "Vec", "Vector: a variable-size list of elements of the same type, on the heap.", capitulo: "colecciones", alias: ("vector", "lista", "list",))

// dialogo-27-glosario

#dialogo(
  ("baby", "contento", [I read the whole glossary! Now I know what a _lifetime_ is.]),
  ("rust", "duda", [And could you write one?]),
  ("baby", "serio", […I know where the definition is.]),
  ("rust", "contento", [It is a start. Now go back to the chapter and do the exercise: words are learnt by using them.]),
)
