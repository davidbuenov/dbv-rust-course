#import "/comun/bloques.typ": *
#show: base

#capitulo("errores", "Manejo de errores", numero: 10)

Rust separa los fallos en dos clases: los _irrecuperables_, que detienen el programa con un `panic!`, y los _recuperables_, que se devuelven como un `Result<T, E>`. Este capítulo es el centro del capítulo 5: casi todo lo que debes revisar en código de una IA acaba aquí.

#atribucion("rust-book", "capítulo 9, «Error Handling»")

== `panic!`: cuando no hay arreglo

#codigo("er-c1", ejecutable: false, ```rust
fn main() {
    let v = vec![1, 2, 3];
    println!("{}", v[99]); // panic: índice fuera de rango
}
```)

Un `panic` desenrolla la pila y termina el programa (o el hilo). Es apropiado ante un _error del programador_ (una invariante rota) y en pruebas. No lo es ante algo que puede ocurrir con entradas reales: un fichero que no existe, un texto que no es un número.

== `Result<T, E>`

#codigo("er-c2", ejecutable: true, ```rust
use std::num::ParseIntError;

fn sumar_textos(a: &str, b: &str) -> Result<i32, ParseIntError> {
    let x: i32 = a.trim().parse()?;
    let y: i32 = b.trim().parse()?;
    Ok(x + y)
}

fn main() {
    println!("{:?}", sumar_textos("2", " 5 "));
    println!("{:?}", sumar_textos("2", "cinco"));
}
```)

El operador `?` hace dos cosas: si el `Result` es `Ok`, extrae el valor; si es `Err`, _sale de la función_ devolviendo ese error (convertido al tipo de error de la función). Solo se puede usar en funciones que devuelven `Result` u `Option`.

#reto("er-r1", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
fn leer(t: &str) -> Result<u8, String> {
    let n: u8 = t.parse().map_err(|_| String::from("no es número"))?;
    Ok(n)
}

fn main() {
    println!("{:?}", leer("300"));
}
```,
  respuesta: (imprime: "Err(\"no es número\")"),
  explicacion: "300 no cabe en un `u8`, así que `parse` falla y `map_err` convierte el error en el texto. El programa no se detiene: devuelve un `Err` que el llamador debe tratar.",
  pistas: ("¿Cuál es el máximo de un `u8`?",))

#dialogo(
  ("baby", "contento", [En Python yo no pongo `try`. Si algo falla, ya me enteraré.]),
  ("rust", "serio", [Te enterarás tú y el usuario, a la vez, con una traza de cuarenta líneas.]),
  ("baby", "duda", [¿Y en Rust cómo me entero antes?]),
  ("rust", [Por la firma: si devuelve `Result`, puede fallar, y no puedes usar el valor sin decidir qué haces con el error. Aunque lo que decidas sea pasarlo hacia arriba con `?`.]),
)

#comparacion("er-k1", "Leer un fichero que no existe", ```rust
use std::fs;

fn main() {
    match fs::read_to_string("no-existe.txt") {
        Ok(texto) => println!("{texto}"),
        Err(e) => println!("error: {:?}", e.kind()),
    }
}
```,
  salida: "error: NotFound\n",
  python: (```python
try:
    with open("no-existe.txt") as f:
        print(f.read())
except OSError as e:
    print("error:", type(e).__name__)
```, "error: FileNotFoundError\n"),
  javascript: (```javascript
const fs = require("node:fs");

try {
    console.log(fs.readFileSync("no-existe.txt", "utf8"));
} catch (e) {
    console.log("error:", e.code);
}
```, "error: ENOENT\n"),
  csharp: (```csharp
try
{
    Console.WriteLine(File.ReadAllText("no-existe.txt"));
}
catch (IOException e)
{
    Console.WriteLine($"error: {e.GetType().Name}");
}
```, "error: FileNotFoundException\n"),
  java: (```java
import java.io.IOException;
import java.nio.file.*;

public class Main {
    public static void main(String[] args) {
        try {
            System.out.println(Files.readString(Path.of("no-existe.txt")));
        } catch (IOException e) {
            System.out.println("error: " + e.getClass().getSimpleName());
        }
    }
}
```, "error: NoSuchFileException\n"),
  trampa: "En Rust el error es un valor de retorno: `read_to_string` devuelve `Result<String, io::Error>`, y no puedes usar el texto sin decidir qué haces si falla. Con excepciones, nada en la llamada te avisa: si olvidas el `try`, el programa termina. Java obliga a declarar algunas (`IOException`); Python, JavaScript y C#, ninguna.")

== Tus propios errores

#codigo("er-c3", ejecutable: true, ```rust
use std::fmt;

#[derive(Debug)]
enum ErrorEdad {
    NoEsNumero(String),
    FueraDeRango(u32),
}

impl fmt::Display for ErrorEdad {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            ErrorEdad::NoEsNumero(t) => write!(f, "«{t}» no es un número"),
            ErrorEdad::FueraDeRango(n) => write!(f, "{n} está fuera de rango"),
        }
    }
}

fn edad(texto: &str) -> Result<u32, ErrorEdad> {
    let n: u32 = texto
        .trim()
        .parse()
        .map_err(|_| ErrorEdad::NoEsNumero(texto.to_string()))?;
    if n > 150 {
        return Err(ErrorEdad::FueraDeRango(n));
    }
    Ok(n)
}

fn main() {
    for t in ["42", "x", "200"] {
        match edad(t) {
            Ok(n) => println!("ok {n}"),
            Err(e) => println!("error: {e}"),
        }
    }
}
```)

Un `enum` de errores permite al llamador distinguir _qué_ ha fallado y reaccionar distinto. Para mostrarlos a una persona se implementa `Display`; para depurar, `Debug`.

#reto("er-r2", "senalar", "Este programa no compila. ¿En qué línea está el error? Escribe solo el número.",
  codigo: ```rust
fn main() {
    let n: i32 = "12".parse()?;
    println!("{n}");
}
```,
  respuesta: (linea: 2),
  explicacion: "`?` solo vale en funciones que devuelven `Result` u `Option`, y `main` aquí devuelve `()`. Puedes cambiar la firma a `fn main() -> Result<(), std::num::ParseIntError>`.",
  pistas: ("¿Qué tipo devuelve `main` aquí?",))

== ¿`unwrap` o `?`? Reglas de decisión

- En pruebas y en ejemplos mínimos, `unwrap`/`expect` son aceptables: si falla, quieres que el test falle.
- Si el valor _no puede_ ser `Err` por una razón que el compilador no ve, `expect("motivo")` documenta la razón.
- En cualquier otro sitio, propaga con `?` y decide en un único lugar qué hacer con el error.

#reto("er-r3", "explicar", "Una IA te entrega una función `cargar_configuracion()` que usa `.unwrap()` en la lectura del fichero y en el análisis del contenido. Explica por qué es un problema aunque «en mi máquina funciona» y cómo lo reescribirías.",
  explicacion: "Con otro entorno (fichero ausente, permisos, contenido mal formado) el programa se detiene con un mensaje poco útil. Lo mejor es devolver `Result<Configuracion, ErrorConfig>` con un error que distinga «no se pudo leer» de «formato inválido», propagarlo con `?` y tratarlo en `main`, donde se puede mostrar un mensaje claro a la persona. Es el caso `CWE-252` del estudio criptográfico que vimos en el capítulo 5.")

#reto("er-r4", "arreglar", "`primero_mayor` usa `unwrap` y se cae con una lista vacía o sin mayores de 10. Haz que devuelva `Option<i32>`.")

#ejercicio("er-e1", "Parsear una pareja",
  enunciado: "Completa `parsear_par(&str) -> Result<(i32, i32), String>` para textos como `\"3,4\"`. Devuelve `Err` con un mensaje si no hay coma o algún lado no es un número.",
  pistas: ("`split_once(',')` devuelve un `Option<(&str, &str)>`.", "`ok_or_else` y `map_err` convierten a `Result<_, String>`."))

#ejercicio("er-e2", "Un error propio",
  enunciado: "Define `enum ErrorRaiz { Negativo, NoEntera }` y completa `raiz_entera(n: i32) -> Result<i32, ErrorRaiz>`: devuelve la raíz cuadrada si `n` es un cuadrado perfecto, `Negativo` si `n < 0` y `NoEntera` en otro caso.",
  pistas: ("Prueba cada candidato `r` con `r * r == n` hasta que `r * r > n`.", "Cuidado con los desbordamientos: usa `i64` para el cuadrado."))

#ejercicio("er-e3", "Sumar con `?`",
  enunciado: "Completa `sumar_lista(&[&str]) -> Result<i32, String>`: suma todos los textos como enteros y se detiene con `Err` en el primero que no lo sea.",
  pistas: ("Un bucle con `?` dentro.",))
