#import "/comun/bloques.typ": *
#show: base

#capitulo("primeros-pasos", "Primeros pasos", numero: 1)

En este capítulo instalas Rust, compilas un programa a mano con `rustc` y creas tu primer proyecto con `cargo`, la herramienta que usarás todos los días. Al terminar sabrás qué hace cada comando y por qué un programa en Rust se ve como se ve.

#atribucion("rust-book", "capítulo 1, «Getting Started»")

== Instalar Rust con `rustup`

`rustup` instala y actualiza el compilador (`rustc`), `cargo` y la documentación. Es la forma recomendada en macOS, Linux y Windows.

En macOS y Linux, desde una terminal:

```bash
curl --proto '=https' --tlsv1.2 https://sh.rustup.rs -sSf | sh
```

En Windows, descarga `rustup-init.exe` desde #link("https://rustup.rs") e instala las _Build Tools for Visual Studio_ si el instalador las pide: Rust las usa como enlazador.

Comprueba que está todo:

```bash
rustc --version
cargo --version
```

Para actualizar, o para abrir la documentación oficial sin conexión:

```bash
rustup update
rustup doc --book
```

*Una nota sobre la edición.* Este curso usa la edición 2024 de Rust (desde la 1.85). Una edición es un conjunto de cambios del lenguaje que se activa por proyecto, y los crates de ediciones distintas se pueden mezclar sin problema.

== «Hola, mundo» con `rustc`

Antes de usar `cargo`, conviene ver qué hace el compilador solo. Este es el programa completo; ábrelo en el editor y ejecútalo:

#codigo("pp-c1", ejecutable: true, ```rust
fn main() {
    println!("¡Hola, mundo!");
}
```)

Fuera de la aplicación, lo guardarías como `main.rs` y harías:

```bash
rustc main.rs
./main
```

Tres líneas, cuatro cosas que ya te dicen cómo es Rust:

- `fn main()` es el punto de entrada. Sin argumentos y con el cuerpo entre llaves.
- `println!` termina en `!` porque es una *macro*, no una función. Las macros se expanden al compilar: así `println!` acepta un número variable de argumentos y comprueba la cadena de formato antes de ejecutar nada.
- Las sentencias acaban en `;`. Más adelante verás que esta regla tiene una excepción importante: la última expresión de una función.
- `rustc` genera un ejecutable nativo e independiente. Puedes pasárselo a otro equipo del mismo sistema sin que tenga Rust instalado.

== Dar formato a lo que imprimes

`println!` usa llaves como huecos. Los valores van detrás, y también puedes poner el nombre de una variable dentro de la llave:

#codigo("pp-c2", ejecutable: true, ```rust
fn main() {
    let lenguaje = "Rust";
    let anio = 2015;
    println!("{} nació en {}", lenguaje, anio);
    println!("{lenguaje} nació en {anio}");
    println!("{0} {1} {0}", "a", "b");
}
```)

Las tres líneas con `println!` son equivalentes en espíritu: huecos por orden, nombres de variables dentro del texto y huecos numerados que se pueden repetir. Si el número de huecos no coincide con el de valores, no compila: el error sale antes de ejecutar.

#reto("pp-r1", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
fn main() {
    println!("{0} {1} {0}", "a", "b");
}
```,
  respuesta: (imprime: "a b a"),
  explicacion: "{0} y {1} son posiciones: el primer argumento es el 0. Un hueco numerado se puede repetir, por eso el «a» sale dos veces.",
  pistas: ("Cuenta desde cero.",))

#ejercicio("pp-e1", "Un saludo con formato",
  enunciado: "Completa `saludo` para que devuelva el texto `Hola, <nombre>!`. Por ejemplo, saludo(\"Ana\") debe devolver \"Hola, Ana!\". Usa `format!`, que funciona como `println!` pero devuelve un `String` en lugar de imprimir.",
  pistas: ("`format!` recibe lo mismo que `println!`.", "`format!(\"Hola, {nombre}!\")`. Fíjate en que la última expresión de la función no lleva punto y coma."))

#dialogo(
  ("baby", "contento", [En JavaScript meto lo que quiera en una plantilla, `${usuario.nombre}`, y listo.]),
  ("rust", "serio", [Y si escribes `usuario.nobre`, imprimes «undefined» y nadie se entera hasta que lo ve un cliente. Aquí, si en `println!` pones una variable que no existe, no compila.]),
  ("baby", "duda", [¿Ni siquiera me deja intentarlo?]),
  ("rust", "contento", [Te deja intentarlo todas las veces que quieras. Lo que no te deja es _equivocarte_ sin enterarte.]),
)

#comparacion("pp-k1", "Dar formato a lo que imprimes", ```rust
fn main() {
    let nombre = "Ana";
    let puntos = 30;
    println!("{nombre}: {puntos} puntos");
    println!("{:.2}", 3.14159);
    println!("[{:>5}]", 42);
}
```,
  salida: "Ana: 30 puntos\n3.14\n[   42]\n",
  python: (```python
nombre = "Ana"
puntos = 30
print(f"{nombre}: {puntos} puntos")
print(f"{3.14159:.2f}")
print(f"[{42:>5}]")
```, "Ana: 30 puntos\n3.14\n[   42]\n"),
  javascript: (```javascript
const nombre = "Ana";
const puntos = 30;
console.log(`${nombre}: ${puntos} puntos`);
console.log((3.14159).toFixed(2));
console.log(`[${String(42).padStart(5)}]`);
```, "Ana: 30 puntos\n3.14\n[   42]\n"),
  csharp: (```csharp
var nombre = "Ana";
var puntos = 30;
Console.WriteLine($"{nombre}: {puntos} puntos");
Console.WriteLine($"{3.14159:F2}");
Console.WriteLine($"[{42,5}]");
```, "Ana: 30 puntos\n3.14\n[   42]\n"),
  java: (```java
import java.util.Locale;

public class Main {
    public static void main(String[] args) {
        String nombre = "Ana";
        int puntos = 30;
        System.out.println(nombre + ": " + puntos + " puntos");
        System.out.println(String.format(Locale.ROOT, "%.2f", 3.14159));
        System.out.println(String.format("[%5d]", 42));
    }
}
```, "Ana: 30 puntos\n3.14\n[   42]\n"),
  trampa: "En Rust el formato se comprueba al compilar: un `{}` sin argumento, o un `{nombre}` que no existe, es un error de compilación. En JavaScript, un nombre mal escrito dentro de `${}` es un error al ejecutar, y en C# o Java el número de decimales depende del idioma del sistema (`3,14` en un equipo en español) salvo que lo fijes.")

== Un proyecto con `cargo`

Para algo más que un archivo suelto usamos *Cargo*: gestor de proyectos, de dependencias y de compilación. Crea un proyecto:

```bash
cargo new hola_cargo
cd hola_cargo
```

Cargo deja esta estructura, ya preparada para Git:

```text
hola_cargo/
├── Cargo.toml     # manifiesto: nombre, versión, edición y dependencias
├── .gitignore     # ignora target/
└── src/
    └── main.rs    # tu código
```

`Cargo.toml` está en formato TOML y por ahora es así de corto:

```toml
[package]
name = "hola_cargo"
version = "0.1.0"
edition = "2024"

[dependencies]
```

Los comandos que usarás constantemente:

#table(
  columns: (auto, 1fr),
  table.header([Comando], [Qué hace]),
  [`cargo check`], [Comprueba que el código compila sin generar el ejecutable. Es el más rápido: úsalo mientras escribes.],
  [`cargo build`], [Compila en modo depuración, en `target/debug/`.],
  [`cargo run`], [Compila si hubo cambios y ejecuta el programa.],
  [`cargo build --release`], [Compila con optimizaciones, en `target/release/`. Tarda más en compilar y el resultado es mucho más rápido.],
  [`cargo test`], [Ejecuta las pruebas. Los ejercicios de este curso se comprueban con tests.],
  [`cargo fmt` y `cargo clippy`], [Formatea el código con el estilo estándar y lo analiza en busca de malas prácticas.],
)

== Los errores del compilador son tus aliados

Rust es estricto, y a cambio sus mensajes de error son de los mejores que hay: dicen qué ha pasado, señalan la línea y la columna, y muchas veces proponen la corrección. Aprender a leerlos es la habilidad más útil de todo el curso. Mira lo que pasa si olvidas el `!` de una macro:

#reto("pp-r2", "predecir", "¿Compila este programa?",
  codigo: ```rust
fn main() {
    println("Hola");
}
```,
  respuesta: (compila: false),
  explicacion: "`println` sin el `!` no es la macro: Rust busca una función con ese nombre y no la encuentra. El mensaje del compilador lo dice y sugiere añadir el signo de exclamación.",
  pistas: ("Repasa qué indica el `!` al final de `println!`.",))

#reto("pp-r3", "senalar", "Este programa no compila. ¿En qué línea está el error que señala el compilador? Escribe solo el número.",
  codigo: ```rust
fn main() {
    let ciudad = "Málaga";
    let numero: i32 = "diez";
    println!("{ciudad} {numero}");
}
```,
  respuesta: (linea: 3),
  explicacion: "El tipo declarado es i32 (un entero) y el valor es una cadena: error E0308, tipos que no coinciden. Rust no convierte tipos por su cuenta.",
  pistas: ("Fíjate en el tipo que se declara y en el valor que se le da.",))

#reto("pp-r4", "arreglar", "Esta función no compila: arréglala para que devuelva el saludo.")

#ejercicio("pp-e2", "La ficha de una persona",
  enunciado: "Completa `ficha` para que devuelva el texto `Nombre (edad años)`. Por ejemplo, ficha(\"Ana\", 30) devuelve \"Ana (30 años)\".",
  pistas: ("Dos huecos en `format!`.", "`format!(\"{nombre} ({edad} años)\")`"))

#ejercicio("pp-e3", "Un título con adornos",
  enunciado: "Completa `titulo` para que devuelva el texto entre `== ` y ` ==`, y en mayúsculas. Por ejemplo, titulo(\"hola\") devuelve \"== HOLA ==\".",
  pistas: ("Los `String` y los `&str` tienen un método para pasar a mayúsculas.", "`to_uppercase()` devuelve un `String` nuevo."))

#reto("pp-r5", "explicar", "Explica con tus palabras qué diferencia hay entre `cargo check` y `cargo build`, y en qué momentos usarías cada uno.",
  explicacion: "`check` solo comprueba que el código compila (tipos y reglas de préstamo) y no genera el ejecutable, así que es mucho más rápido: sirve mientras escribes. `build` genera el binario y se usa cuando quieres ejecutarlo o distribuirlo; con `--release` además optimiza.")

Con esto tienes el entorno listo. En el siguiente capítulo escribirás un programa de verdad: un juego de adivinanza con entrada del usuario, números aleatorios y bucles.
