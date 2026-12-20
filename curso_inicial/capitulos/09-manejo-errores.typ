#import "../estilos.typ": *

= Manejo de errores

La fiabilidad es uno de los pilares de Rust. En lugar de excepciones invisibles que pueden explotar en cualquier punto de la pila de llamadas, Rust clasifica explícitamente los fallos en dos categorías verificadas por el sistema de tipos: errores *irrecuperables* (`panic!`) y errores *recuperables* (`Result<T, E>`).

== Errores irrecuperables con `panic!`

Cuando ocurre un fallo del que el programa no puede recuperarse con seguridad (por ejemplo, violación de un invariante interno o acceso fuera de rango en un array), Rust dispara un *pánico* (`panic!`): imprime un mensaje, desenrolla la pila (*unwinding*) liberando recursos de cada marco, y termina el proceso.

```rust
fn dividir_estricto(a: i32, b: i32) -> i32 {
    if b == 0 {
        panic!("Violación de contrato: el divisor nunca debe ser cero");
    }
    a / b
}
```

Para inspeccionar la traza completa de llamadas donde ocurrió un pánico, ejecuta con la variable de entorno:

```bash
RUST_BACKTRACE=1 cargo run
```

Si buscas binarios lo más pequeños posibles en producción (por ejemplo, en sistemas embebidos), puedes sustituir el *unwinding* por aborto inmediato en `Cargo.toml`:

```toml
[profile.release]
panic = 'abort'
```

== Errores recuperables con `Result<T, E>`

La mayoría de los errores (un archivo que no existe, una conexión rechazada, un JSON mal formado) son esperables y deben gestionarse explícitamente mediante el `enum` estándar `Result<T, E>`:

```rust
enum Result<T, E> {
    Ok(T),
    Err(E),
}
```

=== Gestión detallada por tipo de error

```rust
use std::fs::File;
use std::io::ErrorKind;

fn abrir_o_crear_config() -> File {
    File::open("config.toml").unwrap_or_else(|error| {
        if error.kind() == ErrorKind::NotFound {
            File::create("config.toml")
                .expect("No se pudo crear config.toml")
        } else {
            panic!("Error inesperado al abrir el archivo: {error:?}");
        }
    })
}
```

=== Atajos `unwrap()` y `expect()`

- `.unwrap()`: extrae el valor de `Ok(v)` o dispara `panic!` si es `Err`. Útil en prototipos rápidos y pruebas.
- `.expect("mensaje")`: idéntico a `unwrap()`, pero documenta *por qué* el programador espera que esa operación no falle. En código real, prefiere siempre `expect` frente a `unwrap`.

=== Propagación ergonómica con el operador `?`

Cuando una función prefiere delegar el manejo del error a quien la llama, el operador `?` ofrece una sintaxis limpia y concisa: si el `Result` es `Ok(v)`, evalúa a `v`; si es `Err(e)`, convierte automáticamente `e` mediante el trait `From` al tipo de error de retorno y retorna `Err(e)` de inmediato.

```rust
use std::fs::File;
use std::io::{self, Read};

fn leer_usuario_de_archivo(ruta: &str) -> Result<String, io::Error> {
    let mut contenido = String::new();
    File::open(ruta)?.read_to_string(&mut contenido)?;
    Ok(contenido)
}
```

#nota(titulo: "Dónde puede usarse el operador ?")[
  El operador `?` solo puede utilizarse dentro de funciones cuyo tipo de retorno sea compatible (`Result`, `Option`, u otro tipo que implemente `FromResidual`). Incluso `fn main()` puede devolver `Result<(), Box<dyn std::error::Error>>` para permitir `?` directamente en `main`!
]

```rust
use std::error::Error;
use std::fs;

fn main() -> Result<(), Box<dyn Error>> {
    let texto = fs::read_to_string("datos.txt")?;
    println!("Leídos {} bytes", texto.len());
    Ok(())
}
```

== ¿Cuándo usar `panic!` y cuándo `Result`?

#table(
  columns: (auto, 1fr),
  table.header([Mecanismo], [Cuándo es la elección correcta]),
  [*`Result<T, E>`*], [*Por defecto* en librerías, E/S, red, análisis sintáctico (*parsing*) y cualquier fallo que el llamador pueda reintentar, registrar o comunicar al usuario.],
  [*`panic!`*], [Ejemplos didácticos, prototipos, pruebas (`assert!`), *bugs* internos que rompen invariantes del contrato, o casos donde tú sabes por construcción que `Err` es imposible (ej. `"127.0.0.1".parse::<IpAddr>().expect("IP literal válida")`).],
)

=== Tipos personalizados para validación en el sistema de tipos

En lugar de comprobar repetidamente en veinte funciones si un valor está entre 1 y 100, encapsula la validación en un tipo dedicado cuyo constructor devuelva `Result` (o haga `panic!` si es contrato):

```rust
pub struct IntentoValido {
    valor: i32,
}

impl IntentoValido {
    pub fn nuevo(valor: i32) -> Result<Self, String> {
        if !(1..=100).contains(&valor) {
            return Err(format!("El intento debe estar entre 1 y 100 (recibido {valor})"));
        }
        Ok(Self { valor })
    }

    pub fn valor(&self) -> i32 {
        self.valor
    }
}
```

Cualquier función que reciba `IntentoValido` tiene la certeza matemática de que el valor ya ha sido validado.

#quiz(titulo: "Autoevaluación · Capítulo 9")[
  + ¿Por qué el operador `?` falla si intentas usarlo dentro de `fn main()` con su firma por defecto? ¿Cómo lo solucionas?
  + ¿Qué ventaja ofrece `From` cuando usas `?` en una función que devuelve `Result<T, MiError>` y llama a operaciones de `std::io` y `std::num::ParseIntError`?
  + ¿Por qué `expect("motivo")` es preferible a `unwrap()` incluso cuando estás seguro de que no fallará?
]
