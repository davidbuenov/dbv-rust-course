#import "../estilos.typ": *

= Características orientadas a objetos en Rust

Rust está influenciado por muchos paradigmas, incluida la Programación Orientada a Objetos (POO), aunque rechaza la herencia clásica de clases en favor de la *composición*, los *traits* y el *sistema de tipos*. En este capítulo exploramos cómo lograr encapsulación y polimorfismo dinámico con *trait objects* (`dyn Trait`) y comparamos el patrón *State* clásico con la alternativa idiomática basada en tipos.

== Encapsulación y ausencia de herencia clásica

En Rust los `struct` y `enum` combinan datos con métodos en bloques `impl`, y los campos privados garantizan la encapsulación (por ejemplo, mantener un promedio precalculado actualizado internamente cada vez que se añade o elimina un elemento de un `Vec<i32>`).

En lugar de herencia de implementación, Rust ofrece:
- *Implementaciones por defecto en traits* para reutilizar comportamiento.
- *Genéricos con trait bounds* para polimorfismo estático (monomorfización).
- *Trait objects (`&dyn Trait` / `Box<dyn Trait>`)* para polimorfismo dinámico heterogéneo.

== *Trait Objects*: despacho dinámico para colecciones heterogéneas

Imagina una interfaz gráfica que debe almacenar botones, cuadros de texto y selectores en una misma lista y llamar a `.dibujar()` sobre todos ellos, incluyendo widgets que terceros definan en el futuro. Un genérico `Vec<T>` solo admitiría un tipo concreto a la vez; un *trait object* resuelve el problema:

```rust
pub trait Dibujable {
    fn dibujar(&self);
}

pub struct Pantalla {
    pub componentes: Vec<Box<dyn Dibujable>>,
}

impl Pantalla {
    pub fn renderizar(&self) {
        for componente in &self.componentes {
            componente.dibujar(); // Despacho dinámico mediante vtable en ejecución
        }
    }
}

pub struct Boton { pub etiqueta: String }
impl Dibujable for Boton {
    fn dibujar(&self) { println!("[Botón: {}]", self.etiqueta); }
}
```

#nota(titulo: "Despacho estático frente a despacho dinámico y dyn-compatibility")[
  - *Despacho estático (`impl Trait` / `<T: Trait>`):* el compilador sabe el tipo exacto, puede aplicar *inlining* y tiene coste cero en ejecución, a cambio de mayor tamaño del binario y colecciones homogéneas.
  - *Despacho dinámico (`dyn Trait`):* usa una tabla de métodos virtuales (*vtable*) en ejecución; permite colecciones heterogéneas y compilación más modular, con un mínimo coste de indirección. Solo los traits compatibles con `dyn` (*dyn-compatible*, antes llamados *object-safe*: sin métodos que devuelvan `Self` ni genéricos en métodos) pueden usarse como `dyn Trait`.
]

== Patrón *State* orientado a objetos frente a estados como tipos

En POO tradicional, un borrador de artículo de blog (`Post`) cambia internamente entre los estados `Borrador`, `PendienteRevision` y `Publicado` guardando `estado: Option<Box<dyn Estado>>`. Aunque funciona en Rust, obliga a comprobar estados en ejecución y devuelve cadenas vacías si llamas a `post.contenido()` demasiado pronto.

La alternativa *idiomática en Rust* codifica cada estado como un *tipo distinto* cuyos métodos *consumen* `self` para avanzar de fase:

```rust
pub struct Borrador { contenido: String }
pub struct PendienteRevision { contenido: String }
pub struct Publicado { contenido: String }

impl Borrador {
    pub fn nuevo() -> Self { Self { contenido: String::new() } }
    pub fn anadir_texto(&mut self, texto: &str) { self.contenido.push_str(texto); }
    pub fn solicitar_revision(self) -> PendienteRevision {
        PendienteRevision { contenido: self.contenido }
    }
}

impl PendienteRevision {
    pub fn aprobar(self) -> Publicado {
        Publicado { contenido: self.contenido }
    }
}

impl Publicado {
    pub fn contenido(&self) -> &str { &self.contenido }
}
```

Con este diseño, intentar llamar a `.contenido()` sobre un `Borrador` o volver a editar un `Borrador` tras llamar a `.solicitar_revision()` es *imposible que compile*: los errores de transición de estado desaparecen antes de ejecutar el programa.

#inventario(4, "Compromisos de Diseño en Rust (Design Trade-offs — Brown)")[
  En la edición experimental de Brown se destaca que muchas APIs en Rust presentan tres opciones clásicas de polimorfismo y propiedad:
  + *`enum` cerrado:* máximo rendimiento, *pattern matching* exhaustivo y sin asignaciones extra en el *heap*, ideal cuando el conjunto de variantes es fijo.
  + *Genéricos (`<T: Trait>`):* extensibles por terceros y sin coste en ejecución, pero todos los elementos de una colección deben compartir el mismo tipo `T`.
  + *`Box<dyn Trait>` / `&dyn Trait`:* extensibles y heterogéneos, con un coste ligero de indirección (y asignación en el *heap* si se usa `Box`).

  Elegir conscientemente entre estos tres ejes —extensibilidad, heterogeneidad y rendimiento— es una señal de madurez como desarrollador Rust.
]

#quiz(titulo: "Autoevaluación · Capítulo 18")[
  + ¿Por qué el trait `Clone` (cuyo método devuelve `Self`) no puede utilizarse directamente como `Box<dyn Clone>`?
  + ¿Qué ventaja de seguridad ofrece el patrón de *estados como tipos* frente al patrón *State* clásico con `Box<dyn Estado>`?
  + Si diseñas una librería de gráficos donde los usuarios deben poder crear sus propios tipos de figuras y mezclarlos en un mismo lienzo, ¿elegirías `enum`, genéricos `<T>` o `Box<dyn Figura>`?
]
