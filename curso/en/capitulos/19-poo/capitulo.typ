#import "/comun/bloques.typ": *
#show: base

#capitulo("poo", "Object orientation in Rust", numero: 19)

Is Rust object-oriented? It depends on the definition. It has _encapsulation_ (modules and private fields) and _polymorphism_ (traits and trait objects), but not implementation _inheritance_: instead you compose and share behavior with traits. This chapter shows how the problems for which other languages use inheritance are solved in Rust.

#atribucion("rust-book", "capítulo 18, «Object-Oriented Programming Features of Rust»")

== Encapsulation

#codigo("po-c1", ejecutable: true, ```rust
mod coleccion {
    pub struct ConPromedio {
        lista: Vec<i32>,
        suma: i32,
    }

    impl ConPromedio {
        pub fn nueva() -> Self {
            ConPromedio { lista: Vec::new(), suma: 0 }
        }

        pub fn agregar(&mut self, v: i32) {
            self.lista.push(v);
            self.suma += v;
        }

        pub fn promedio(&self) -> Option<f64> {
            if self.lista.is_empty() {
                None
            } else {
                Some(f64::from(self.suma) / self.lista.len() as f64)
            }
        }
    }
}

use coleccion::ConPromedio;

fn main() {
    let mut c = ConPromedio::nueva();
    c.agregar(3);
    c.agregar(5);
    println!("{:?}", c.promedio());
}
```)

The fields are private: nobody outside the module can leave `suma` out of sync with `lista`. The internal representation can change (for example, storing only the sum and the count) without breaking whoever uses it.

#reto("po-r1", "explicar", "In the example, what would happen if `suma` were `pub`? What principle is broken?",
  explicacion: "Anyone could modify `suma` without going through `agregar`, and the average would no longer match the list. The structure's _invariant_ (“suma is the sum of lista”) is broken. Encapsulation exists so that the module can guarantee it.")

== Polymorphism with trait objects

#codigo("po-c2", ejecutable: true, ```rust
trait Dibujable {
    fn dibujar(&self) -> String;
}

struct Boton(String);
struct Etiqueta(String);

impl Dibujable for Boton {
    fn dibujar(&self) -> String { format!("[{}]", self.0) }
}

impl Dibujable for Etiqueta {
    fn dibujar(&self) -> String { self.0.clone() }
}

fn main() {
    let pantalla: Vec<Box<dyn Dibujable>> = vec![
        Box::new(Etiqueta(String::from("Nombre:"))),
        Box::new(Boton(String::from("Aceptar"))),
    ];
    for c in &pantalla {
        println!("{}", c.dibujar());
    }
}
```)

The `Vec<Box<dyn Dibujable>>` mixes different types: the choice of method is made at run time (_dynamic dispatch_), at a small cost. With generics (`Vec<T>`) all the elements would be of the same type.

#reto("po-r2", "predecir", "Does this program compile?",
  codigo: ```rust
trait Duplicar {
    fn copia(&self) -> Self;
}

struct A;
impl Duplicar for A {
    fn copia(&self) -> Self { A }
}

fn main() {
    let v: Vec<Box<dyn Duplicar>> = vec![Box::new(A)];
    println!("{}", v.len());
}
```,
  respuesta: (compila: false),
  explicacion: "A trait with a method that returns `Self` is not _object-safe_ (`dyn`): the compiler does not know what size `Self` would have. You have to return `Box<dyn Duplicar>` or not use `dyn`.",
  pistas: ("What concrete type is `Self` when you only know `dyn Duplicar`?",))

== The state pattern, without inheritance

#codigo("po-c3", ejecutable: true, ```rust
enum Estado {
    Borrador,
    Revision,
    Publicada,
}

struct Entrada {
    estado: Estado,
    texto: String,
}

impl Entrada {
    fn nueva() -> Self {
        Entrada { estado: Estado::Borrador, texto: String::new() }
    }

    fn escribir(&mut self, t: &str) {
        if let Estado::Borrador = self.estado {
            self.texto.push_str(t);
        }
    }

    fn avanzar(&mut self) {
        self.estado = match self.estado {
            Estado::Borrador => Estado::Revision,
            Estado::Revision => Estado::Publicada,
            Estado::Publicada => Estado::Publicada,
        };
    }

    fn visible(&self) -> &str {
        match self.estado {
            Estado::Publicada => &self.texto,
            _ => "",
        }
    }
}

fn main() {
    let mut e = Entrada::nueva();
    e.escribir("Hola");
    println!("[{}]", e.visible());
    e.avanzar();
    e.avanzar();
    println!("[{}]", e.visible());
}
```)

In Rust it is common to model states with an `enum` and `match` (exhaustive: you do not forget any), or with _different types_ for each state, so that invalid operations do not even compile.

#reto("po-r3", "predecir", "What does this program print?",
  codigo: ```rust
trait Voz { fn habla(&self) -> String; }
struct Gato;
struct Loro(String);
impl Voz for Gato { fn habla(&self) -> String { String::from("miau") } }
impl Voz for Loro { fn habla(&self) -> String { self.0.clone() } }

fn main() {
    let coro: Vec<Box<dyn Voz>> = vec![Box::new(Gato), Box::new(Loro(String::from("hola")))];
    let texto: Vec<String> = coro.iter().map(|v| v.habla()).collect();
    println!("{}", texto.join("-"));
}
```,
  respuesta: (imprime: "miau-hola"),
  explicacion: "Each element of the `Vec` answers with its own implementation; `join` joins them with a hyphen.")

#reto("po-r4", "arreglar", "`Entrada::publicar` allows publishing an entry that is still a draft. Make it so that it can only be published if it is under review.")

#ejercicio("po-e1", "A screen of components",
  enunciado: "Define the trait `Componente` with `fn ancho(&self) -> usize` and the structs `Etiqueta(String)` and `Boton(String)` (the button measures the label + 2). Complete `ancho_total(&[Box<dyn Componente>]) -> usize`.",
  pistas: ("`iter().map(|c| c.ancho()).sum()`.", "Use `chars().count()` for the text width."))

#ejercicio("po-e2", "A traffic light",
  enunciado: "Define `enum Semaforo { Rojo, Verde, Amarillo }` with the method `siguiente(&self) -> Semaforo` (Rojo → Verde → Amarillo → Rojo) and `segundos(&self) -> u32` (30, 25, 5).",
  pistas: ("An exhaustive `match` in each method.",))

#ejercicio("po-e3", "Composition instead of inheritance",
  enunciado: "Complete `Empleado { nombre: String, base: f64, extra: Option<f64> }` with the method `sueldo(&self) -> f64` (base plus the extra, if there is one).",
  pistas: ("`unwrap_or(0.0)` on the extra.",))
