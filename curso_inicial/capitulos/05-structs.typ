#import "../estilos.typ": *

= Estructuras (`struct`) y métodos

Una estructura (`struct`) permite agrupar múltiples valores relacionados bajo un único tipo con nombre propio. En Rust, los `struct` constituyen la base para modelar entidades de dominio con precisión, combinando datos claros y métodos asociados en bloques `impl`.

== Definir e instanciar estructuras

```rust
struct Usuario {
    activo: bool,
    nombre_usuario: String,
    correo: String,
    inicios_sesion: u64,
}

fn crear_usuario(correo: String, nombre_usuario: String) -> Usuario {
    Usuario {
        activo: true,
        nombre_usuario, // Sintaxis abreviada (field init shorthand)
        correo,
        inicios_sesion: 1,
    }
}
```

Observa dos detalles importantes de diseño y Ownership:

- *Mutabilidad a nivel de instancia:* en Rust no se marcan campos individuales como `mut`; toda la instancia debe declararse `let mut usuario = ...` para poder modificar cualquiera de sus campos.
- *Sintaxis de actualización de estructuras (`..`):* permite crear una instancia nueva reutilizando campos de otra. ¡Cuidado con los movimientos! Si los campos reutilizados no son `Copy` (como `String`), la instancia original queda *parcialmente movida* y ya no podrá usarse como un todo (aunque sí podrás seguir leyendo sus campos no movidos):

```rust
let u1 = crear_usuario(String::from("ana@rust.dev"), String::from("ana"));
let u2 = Usuario {
    correo: String::from("otro@rust.dev"),
    ..u1 // Mueve `u1.nombre_usuario` a `u2`; `u1.activo` e `inicios_sesion` se copian
};
// println!("{}", u1.nombre_usuario); // ERROR: campo movido
println!("u1 activo: {}, u2 nombre: {}", u1.activo, u2.nombre_usuario);
```

=== Tuple Structs y Unit-Like Structs

Además de las estructuras con campos nombrados, Rust ofrece dos variantes muy útiles:

```rust
// Tuple structs: tipos distintos aunque tengan los mismos campos internos
struct Color(u8, u8, u8);
struct Punto3D(f64, f64, f64);

// Unit-like struct: sin campos (ocupa 0 bytes), ideal para implementar traits marcadores
struct SiempreIgual;
```

== Programa ejemplo: depuración con `#[derive(Debug)]` y `dbg!`

Veamos cómo refactorizar un cálculo geométrico pasando de variables sueltas a una estructura clara y fácil de depurar:

```rust
#[derive(Debug)]
struct Rectangulo {
    ancho: u32,
    alto: u32,
}

fn main() {
    let escala = 2;
    let rect = Rectangulo {
        ancho: dbg!(30 * escala), // Imprime fichero, línea, expresión y valor en stderr
        alto: 50,
    };

    println!("Resumen: {rect:?}");
    println!("Formato legible:\n{rect:#?}");
}
```

#nota(titulo: "Cómo interactúa dbg! con el Ownership")[
  La macro `dbg!` *toma la propiedad* de la expresión que recibe, imprime su resultado y *devuelve la propiedad*. Por eso en `ancho: dbg!(30 * escala)` funciona en línea; si no quieres mover un `struct`, pasa una referencia: `dbg!(&rect);`.
]

== Sintaxis de métodos y funciones asociadas (`impl`)

Los métodos se definen dentro de uno o varios bloques `impl NombreTipo` y reciben siempre una forma de `self` como primer parámetro:

- `&self` (abreviatura de `self: &Self`): presta la instancia en modo solo lectura. Es el caso más habitual.
- `&mut self`: presta la instancia con permiso de escritura para mutar sus campos.
- `self`: *consume* la propiedad de la instancia (útil para transformar el objeto en otro tipo o cerrarlo impidiendo reutilizarlo).

```rust
impl Rectangulo {
    // Función asociada (sin self): actúa como constructor
    fn cuadrado(lado: u32) -> Self {
        Self { ancho: lado, alto: lado }
    }

    // Método de solo lectura
    fn area(&self) -> u32 {
        self.ancho * self.alto
    }

    // Método que muta el propio struct
    fn escalar(&mut self, factor: u32) {
        self.ancho *= factor;
        self.alto *= factor;
    }

    // Método con parámetros adicionales
    fn puede_contener(&self, otro: &Rectangulo) -> bool {
        self.ancho > otro.ancho && self.alto > otro.alto
    }
}
```

=== Referenciación y desreferenciación automática

A diferencia de C/C++ (donde debes distinguir entre `obj.metodo()` y `ptr->metodo()`), Rust aplica *referenciación y desreferenciación automática* al llamar a un método con `.`. Si `r` es `Rectangulo` o `&Rectangulo` o `Box<Rectangulo>`, escribir `r.area()` ajusta automáticamente `&`, `&mut` o `*` para coincidir con la firma del método.

#atencion(titulo: "Permisos de métodos y préstamos de campos")[
  Recuerda cómo se relacionan los métodos con los permisos R/W/O:
  - Llamar a `r.area()` requiere permiso `R` sobre `r`.
  - Llamar a `r.escalar(2)` requiere permisos `R` y `W` sobre `r`.
  - Llamar a un método que recibe `self` por valor requiere `R` y `O` (consume `r`).
]

#quiz(titulo: "Autoevaluación · Capítulo 5")[
  + ¿Por qué `u1` queda parcialmente movido tras `let u2 = Usuario { correo: String::from("x"), ..u1 };`? ¿Qué campos de `u1` siguen siendo accesibles?
  + ¿Cuándo tiene sentido definir un método que tome `self` por valor en lugar de `&self` o `&mut self`?
  + Si `rect` es `let rect = Rectangulo::cuadrado(10);` (sin `mut`), ¿compila `rect.escalar(2)`? ¿Qué permiso falta?
]
