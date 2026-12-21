#import "/comun/bloques.typ": *
#show: base

#capitulo("modulos", "Paquetes, crates y módulos", numero: 8)

Cuando un programa crece, hay que organizarlo. Rust lo hace con una jerarquía: un _paquete_ (lo que crea `cargo new`) contiene _crates_ (unidades de compilación) que contienen _módulos_ (espacios de nombres con privacidad). Aquí practicamos los módulos, que se pueden escribir dentro de un solo fichero.

#atribucion("rust-book", "capítulo 7, «Managing Growing Projects with Packages, Crates, and Modules»")

== Módulos y privacidad

Todo es _privado por defecto_: solo se ve desde el propio módulo y sus hijos. Para exponer algo hay que escribir `pub`.

#codigo("mo-c1", ejecutable: true, ```rust
mod restaurante {
    pub mod sala {
        pub fn sentar(mesa: u32) -> String {
            format!("mesa {mesa} sentada, {}", super::cocina::avisar())
        }
    }

    mod cocina {
        pub fn avisar() -> &'static str {
            "cocina avisada"
        }
    }
}

fn main() {
    println!("{}", restaurante::sala::sentar(3));
}
```)

`cocina` no es `pub` y, aun así, `sala` puede usarla: un módulo hijo ve lo privado de sus ancestros (`super::` sube un nivel). Desde `main`, en cambio, `restaurante::cocina` no se puede nombrar.

#reto("mo-r1", "predecir", "¿Compila este programa?",
  codigo: ```rust
mod a {
    fn secreto() -> u32 { 7 }
    pub fn publico() -> u32 { 1 }
}

fn main() {
    println!("{}", a::publico() + a::secreto());
}
```,
  respuesta: (compila: false),
  explicacion: "`secreto` es privada del módulo `a` y `main` está fuera. Error E0603: la función es privada.",
  pistas: ("¿Quién tiene permiso para llamar a una función sin `pub`?",))

== Traer nombres con `use`

#codigo("mo-c2", ejecutable: true, ```rust
mod geometria {
    pub struct Punto {
        pub x: i32,
        pub y: i32,
    }

    impl Punto {
        pub fn origen() -> Self {
            Punto { x: 0, y: 0 }
        }
    }
}

use geometria::Punto;

fn main() {
    let p = Punto::origen();
    println!("({}, {})", p.x, p.y);
}
```)

Una estructura `pub` no hace públicos sus campos: cada campo necesita su propio `pub`. Si un campo es privado, nadie fuera del módulo puede construir la estructura con llaves: por eso se ofrece una función como `origen()` o `nuevo(...)`. Es la forma de mantener _invariantes_ (por ejemplo, «la edad nunca es negativa»).

#reto("mo-r2", "senalar", "Este programa no compila. ¿En qué línea está el error? Escribe solo el número.",
  codigo: ```rust
mod cuenta {
    pub struct Cuenta {
        saldo: i64,
    }
}

fn main() {
    let c = cuenta::Cuenta { saldo: 5 };
    let _ = c;
}
```,
  respuesta: (linea: 8),
  explicacion: "El campo `saldo` es privado: desde fuera del módulo no se puede construir la estructura con llaves. Habría que ofrecer una función constructora dentro del módulo.",
  pistas: ("La estructura es `pub`; ¿y sus campos?",))

== Tu API es una frontera

#codigo("mo-c3", ejecutable: true, ```rust
mod edad {
    pub struct Edad(u8);

    impl Edad {
        pub fn nueva(n: u8) -> Result<Edad, String> {
            if n > 150 {
                return Err(format!("{n} no es una edad creíble"));
            }
            Ok(Edad(n))
        }

        pub fn valor(&self) -> u8 {
            self.0
        }
    }
}

fn main() {
    match edad::Edad::nueva(200) {
        Ok(e) => println!("{}", e.valor()),
        Err(m) => println!("{m}"),
    }
}
```)

Como el campo es privado, la única forma de obtener una `Edad` es pasar por `nueva`, que comprueba el rango. Así el resto del programa no necesita volver a validar. Es el patrón «parsear, no validar».

#reto("mo-r3", "explicar", "Una IA te entrega un módulo donde todo es `pub`, incluidos todos los campos de cada estructura «para que compile». ¿Qué problema tiene?",
  explicacion: "Cualquier parte del programa puede crear valores inválidos o saltarse las reglas del módulo, y cambiar la representación interna más adelante rompe a todos los que la usan. `pub` debería exponerse a propósito, lo mínimo necesario. Es el mismo reflejo del capítulo 5: algo que hace compilar a costa de retirar una protección.")

#reto("mo-r4", "arreglar", "La estructura `Temperatura` se puede construir con cualquier valor por debajo del cero absoluto. Haz privado el campo y añade `nueva` que devuelva `Option`.")

#ejercicio("mo-e1", "Un contador encapsulado",
  enunciado: "Dentro del módulo `contador`, completa `Contador` (campo privado) con `nuevo()`, `subir()` y `valor()`.",
  pistas: ("El campo no lleva `pub`; los métodos, sí.",))

#ejercicio("mo-e2", "Una hora válida",
  enunciado: "Completa `Hora::nueva(h, m) -> Option<Hora>`: válida si `h < 24` y `m < 60`. Añade `texto()` que devuelva por ejemplo `\"07:05\"`.",
  pistas: ("`format!(\"{:02}:{:02}\", ...)` rellena con ceros.",))

== Cuando pasas a varios ficheros

Con `cargo`, un módulo se puede mover a su propio fichero: `mod sala;` busca `sala.rs` o `sala/mod.rs`. Las reglas de visibilidad no cambian. Los proyectos reales suelen separar así, y la ventana de la app solo compila un fichero; lo importante aquí es entender la jerarquía.
