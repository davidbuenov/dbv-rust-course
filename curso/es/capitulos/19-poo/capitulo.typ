#import "/comun/bloques.typ": *
#show: base

#capitulo("poo", "Orientación a objetos en Rust", numero: 19)

¿Es Rust orientado a objetos? Depende de la definición. Tiene _encapsulación_ (módulos y campos privados) y _polimorfismo_ (rasgos y objetos de rasgo), pero no _herencia_ de implementación: en su lugar compones y compartes comportamiento con rasgos. Este capítulo muestra cómo se resuelven en Rust los problemas para los que otros lenguajes usan herencia.

#atribucion("rust-book", "capítulo 18, «Object-Oriented Programming Features of Rust»")

== Encapsulación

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

Los campos son privados: nadie fuera del módulo puede dejar `suma` desincronizada de `lista`. La representación interna puede cambiar (por ejemplo, guardar solo la suma y el número) sin romper a quien la usa.

#reto("po-r1", "explicar", "En el ejemplo, ¿qué pasaría si `suma` fuese `pub`? ¿Qué principio se rompe?",
  explicacion: "Cualquiera podría modificar `suma` sin pasar por `agregar`, y el promedio dejaría de corresponder a la lista. Se rompe el _invariante_ de la estructura («suma es la suma de lista»). El encapsulamiento existe para que el módulo pueda garantizarlo.")

== Polimorfismo con objetos de rasgo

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

El `Vec<Box<dyn Dibujable>>` mezcla tipos distintos: la elección del método se hace en ejecución (_despacho dinámico_), con un pequeño coste. Con genéricos (`Vec<T>`) todos los elementos serían del mismo tipo.

#reto("po-r2", "predecir", "¿Compila este programa?",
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
  explicacion: "Un rasgo con un método que devuelve `Self` no es _compatible con objetos_ (`dyn`): el compilador no sabe qué tamaño tendría `Self`. Hay que devolver `Box<dyn Duplicar>` o no usar `dyn`.",
  pistas: ("¿Qué tipo concreto es `Self` cuando solo conoces `dyn Duplicar`?",))

== El patrón estado, sin herencia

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

En Rust es frecuente modelar los estados con un `enum` y `match` (exhaustivo: no se te olvida ninguno), o con _tipos distintos_ para cada estado, de modo que las operaciones inválidas ni siquiera compilen.

#reto("po-r3", "predecir", "¿Qué imprime este programa?",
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
  explicacion: "Cada elemento del `Vec` responde con su propia implementación; `join` los une con un guion.")

#reto("po-r4", "arreglar", "`Entrada::publicar` permite publicar una entrada que todavía es borrador. Haz que solo se pueda publicar si está en revisión.")

#ejercicio("po-e1", "Una pantalla de componentes",
  enunciado: "Define el rasgo `Componente` con `fn ancho(&self) -> usize` y las estructuras `Etiqueta(String)` y `Boton(String)` (el botón mide la etiqueta + 2). Completa `ancho_total(&[Box<dyn Componente>]) -> usize`.",
  pistas: ("`iter().map(|c| c.ancho()).sum()`.", "Usa `chars().count()` para el ancho del texto."))

#ejercicio("po-e2", "Un semáforo",
  enunciado: "Define `enum Semaforo { Rojo, Verde, Amarillo }` con el método `siguiente(&self) -> Semaforo` (Rojo → Verde → Amarillo → Rojo) y `segundos(&self) -> u32` (30, 25, 5).",
  pistas: ("Un `match` exhaustivo en cada método.",))

#ejercicio("po-e3", "Composición en lugar de herencia",
  enunciado: "Completa `Empleado { nombre: String, base: f64, extra: Option<f64> }` con el método `sueldo(&self) -> f64` (base más el extra, si lo hay).",
  pistas: ("`unwrap_or(0.0)` sobre el extra.",))
