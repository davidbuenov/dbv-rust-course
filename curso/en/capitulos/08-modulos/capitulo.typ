#import "/comun/bloques.typ": *
#show: base

#capitulo("modulos", "Packages, crates and modules", numero: 8)

When a program grows, it has to be organized. Rust does it with a hierarchy: a _package_ (what `cargo new` creates) contains _crates_ (compilation units) that contain _modules_ (namespaces with privacy). Here we practice modules, which can be written inside a single file.

#atribucion("rust-book", "capítulo 7, «Managing Growing Projects with Packages, Crates, and Modules»")

== Modules and privacy

Everything is _private by default_: it is only visible from its own module and its children. To expose something you have to write `pub`.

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

`cocina` is not `pub` and yet `sala` can use it: a child module sees the private items of its ancestors (`super::` goes up one level). From `main`, on the other hand, `restaurante::cocina` cannot be named.

#reto("mo-r1", "predecir", "Does this program compile?",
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
  explicacion: "`secreto` is private to module `a` and `main` is outside it. Error E0603: the function is private.",
  pistas: ("Who has permission to call a function without `pub`?",))

#dialogo(
  ("baby", "contento", [In Python I write `_balance` and everybody knows not to touch it.]),
  ("rust", "duda", [Everybody? Including whoever wrote `c._balance = 1000000` on Friday afternoon?]),
  ("baby", "serio", [Well… almost everybody.]),
  ("rust", [Here it is the compiler that knows. Everything is private except what you mark with `pub`, even the fields of a public `struct`.]),
)

#comparacion("mo-k1", "A field that must not be touched", ```rust
mod bank {
    pub struct Account {
        balance: i64,
    }

    impl Account {
        pub fn new() -> Account {
            Account { balance: 0 }
        }
    }
}

fn main() {
    let mut c = bank::Account::new();
    c.balance = 1_000_000;
}
```,
  compila: false,
  python: (```python
class Account:
    def __init__(self):
        self._balance = 0


c = Account()
c._balance = 1_000_000
print(c._balance)
```, "1000000\n"),
  javascript: (```javascript
class Account {
    balance = 0;
}

const c = new Account();
c.balance = 1_000_000;
console.log(c.balance);
```, "1000000\n"),
  trampa: "In Rust everything is private by default, including the fields of a public `struct`, and it is the compiler that checks it (error E0616). In Python, the underscore in `_balance` is only a convention; in JavaScript, a field is public unless you declare it with `#`.")

== Bringing names in with `use`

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

A `pub` struct does not make its fields public: each field needs its own `pub`. If a field is private, nobody outside the module can build the struct with braces: that is why a function like `origen()` or `nuevo(...)` is offered. It is the way to maintain _invariants_ (for example, “age is never negative”).

#reto("mo-r2", "senalar", "This program does not compile. On which line is the error? Write only the number.",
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
  explicacion: "The field `saldo` is private: from outside the module the struct cannot be built with braces. A constructor function would have to be offered inside the module.",
  pistas: ("The struct is `pub`; what about its fields?",))

== Your API is a boundary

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

Since the field is private, the only way to get an `Edad` is to go through `nueva`, which checks the range. That way the rest of the program does not need to validate again. It is the “parse, don’t validate” pattern.

#reto("mo-r3", "explicar", "An AI hands you a module where everything is `pub`, including all the fields of every struct “so that it compiles”. What is the problem?",
  explicacion: "Any part of the program can create invalid values or skip the module's rules, and changing the internal representation later breaks everyone who uses it. `pub` should be exposed on purpose, as little as necessary. It is the same reflex as in chapter 5: something that makes the code compile at the cost of removing a protection.")

#reto("mo-r4", "arreglar", "The struct `Temperatura` can be built with any value below absolute zero. Make the field private and add `nueva` that returns an `Option`.")

#ejercicio("mo-e1", "An encapsulated counter",
  enunciado: "Inside the module `contador`, complete `Contador` (private field) with `nuevo()`, `subir()` and `valor()`.",
  pistas: ("The field has no `pub`; the methods do.",))

#ejercicio("mo-e2", "A valid time",
  enunciado: "Complete `Hora::nueva(h, m) -> Option<Hora>`: valid if `h < 24` and `m < 60`. Add `texto()` that returns for example `\"07:05\"`.",
  pistas: ("`format!(\"{:02}:{:02}\", ...)` pads with zeros.",))

== When you move to several files

With `cargo`, a module can be moved into its own file: `mod sala;` looks for `sala.rs` or `sala/mod.rs`. The visibility rules do not change. Real projects usually split things this way, and the app's window only compiles one file; what matters here is understanding the hierarchy.
