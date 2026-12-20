#import "../estilos.typ": *

= Enums y Pattern Matching

Mientras un `struct` agrupa varios campos que existen *todos a la vez* (tipo producto), un `enum` define un tipo cuyo valor es *exactamente una* de entre varias variantes posibles (tipo suma o *tagged union*). Combinados con `match`, `if let` y `let...else`, los `enum` permiten expresar estados complejos de forma imposible de malinterpretar.

== Definir un `enum` con datos asociados

Cada variante de un `enum` puede contener datos de distintos tipos e incluso estructuras enteras, y los `enum` también pueden tener bloques `impl` con métodos:

```rust
enum Mensaje {
    Salir,                         // Sin datos asociados
    Mover { x: i32, y: i32 },      // Campos con nombre (como un struct)
    Escribir(String),              // Un único valor String
    CambiarColor(u8, u8, u8),      // Tupla de tres u8
}

impl Mensaje {
    fn describir(&self) -> String {
        match self {
            Mensaje::Salir => String::from("Cerrar sesión"),
            Mensaje::Mover { x, y } => format!("Mover a ({x}, {y})"),
            Mensaje::Escribir(texto) => format!("Texto: {texto}"),
            Mensaje::CambiarColor(r, g, b) => format!("RGB({r}, {g}, {b})"),
        }
    }
}
```

=== El `enum Option<T>` y por qué Rust no tiene `null`

Tony Hoare, inventor de la referencia nula, la llamó su «error de mil millones de dólares». En muchos lenguajes cualquier referencia puede ser `null` sin que el tipo lo advierta. Rust elimina `null` por completo y representa la ausencia opcional de valor con `Option<T>` (incluido en el preludio):

```rust
enum Option<T> {
    None,
    Some(T),
}
```

Como `Option<i32>` y `i32` son tipos *distintos*, el compilador te obliga a gestionar el caso `None` antes de operar con el número: nunca podrás sufrir un *NullPointerException* en producción.

== El constructo de control de flujo `match`

`match` compara un valor contra una serie de *patrones* en orden y ejecuta el brazo correspondiente al primero que coincida. Sus dos superpoderes son:

+ *Desestructuración de datos:* extrae directamente los valores contenidos en las variantes.
+ *Exhaustividad verificada al compilar:* debes cubrir *todos* los casos posibles. Para los casos restantes puedes usar un nombre comodín (`otro => ...`) o `_ => ...` si no necesitas el valor.

```rust
#[derive(Debug)]
enum PaisEuro { Espana, Francia, Alemania }

enum Moneda {
    Centimo,
    DiezCentimos,
    Euro(PaisEuro),
}

fn valor_en_centimos(moneda: Moneda) -> u32 {
    match moneda {
        Moneda::Centimo => 1,
        Moneda::DiezCentimos => 10,
        Moneda::Euro(pais) => {
            println!("Moneda de 1 € acuñada en {pais:?}");
            100
        }
    }
}
```

== Control de flujo conciso: `if let` y `let...else`

Cuando solo te interesa una variante y deseas ignorar el resto, `match` puede resultar verboso. Rust ofrece dos formas idiomáticas (con `let...else` consolidado como modismo central en Rust 2024):

```rust
fn describir_euro(moneda: Moneda) -> Option<String> {
    // `let...else`: extrae la variable en el ámbito actual o diverge (return/break/continue)
    let Moneda::Euro(pais) = moneda else {
        return None;
    };

    Some(format!("Euro procedente de {pais:?}"))
}

fn main() {
    let config_max = Some(3u8);

    // `if let`: útil cuando solo ejecutamos lógica en caso de coincidencia
    if let Some(max) = config_max {
        println!("Máximo configurado en {max}");
    }
}
```

#consejo(titulo: "Cuándo elegir if let frente a let...else")[
  - Usa `if let` cuando quieras realizar una acción opcional si el patrón encaja (y quizá otra en un `else`).
  - Usa `let...else` para *salidas anticipadas* (*happy path* sin anidamiento): mantienes el código principal plano y las variables extraídas quedan disponibles en el resto de la función.
]

#inventario(1, "Ownership en Structs, Enums y Match (Brown)")[
  Un error muy frecuente al comenzar con `match` sobre `Option<String>` es *mover sin querer* el valor interno:

  #etiqueta-compila(ok: false, texto: "No compila: s se mueve dentro del brazo Some(s)")
  ```rust
  let opt: Option<String> = Some(String::from("Rust"));
  match opt {
      Some(s) => println!("Hola {s}"), // Mueve el String fuera de opt
      None => println!("Vacío"),
  }
  println!("{opt:?}"); // ERROR: opt fue parcialmente movida
  ```

  *Regla práctica:* si solo quieres leer el contenido sin consumir `opt`, haz *match* sobre una referencia: `match &opt { Some(s) => ..., None => ... }`. Gracias a los *match ergonomics* de Rust, `s` tendrá automáticamente el tipo `&String` y `opt` conservará todos sus permisos intactos.
]

#quiz(titulo: "Autoevaluación · Capítulo 6")[
  + ¿Qué condición obligatoria debe cumplir el bloque `else` de una sentencia `let Patron = valor else { ... };`?
  + En el siguiente código, ¿qué tipo tiene la variable `texto` dentro del brazo `Some(texto)`?
    ```rust
    let mensaje = Some(String::from("hola"));
    if let Some(texto) = &mensaje {
        println!("{}", texto.len());
    }
    ```
  + ¿Por qué un `enum` en Rust ocupa en memoria el tamaño de su variante más grande más un pequeño discriminante (*tag*)?
]
