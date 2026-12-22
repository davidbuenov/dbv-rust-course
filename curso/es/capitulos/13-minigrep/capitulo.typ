#import "/comun/bloques.typ": *
#show: base

#capitulo("minigrep", "Proyecto: una herramienta de línea de comandos", numero: 13)

Es el momento de juntar lo aprendido en un programa completo: `minigrep`, una versión simplificada de `grep` que busca un texto dentro de un fichero. El proyecto sirve para ver cómo se separa un programa en una _biblioteca_ (la lógica, que se puede probar) y un `main` mínimo (que solo lee argumentos y entorno).

#atribucion("rust-book", "capítulo 12, «An I/O Project: Building a Command Line Program»")

== Separar la lógica de la entrada y salida

La app no puede darle argumentos de línea de comandos ni ficheros a tu programa (el ejecutor solo usa la biblioteca estándar y cierra la entrada). Por eso en el curso trabajamos con la _función de búsqueda_, que es la parte interesante y la que se prueba. El programa completo, con `cargo`, queda así:

#codigo("mi-c1", ejecutable: false, ```rust
use std::{env, error::Error, fs, process};

struct Config {
    consulta: String,
    ruta: String,
    ignorar_mayusculas: bool,
}

impl Config {
    fn crear(args: &[String]) -> Result<Config, &'static str> {
        if args.len() < 3 {
            return Err("uso: minigrep <consulta> <fichero>");
        }
        Ok(Config {
            consulta: args[1].clone(),
            ruta: args[2].clone(),
            ignorar_mayusculas: env::var("IGNORE_CASE").is_ok(),
        })
    }
}

fn ejecutar(c: Config) -> Result<(), Box<dyn Error>> {
    let contenido = fs::read_to_string(&c.ruta)?;
    for linea in buscar(&c.consulta, &contenido) {
        println!("{linea}");
    }
    Ok(())
}

fn buscar<'a>(consulta: &str, contenido: &'a str) -> Vec<&'a str> {
    contenido.lines().filter(|l| l.contains(consulta)).collect()
}

fn main() {
    let args: Vec<String> = env::args().collect();
    let config = Config::crear(&args).unwrap_or_else(|e| {
        eprintln!("error: {e}");
        process::exit(1);
    });
    if let Err(e) = ejecutar(config) {
        eprintln!("error: {e}");
        process::exit(1);
    }
}
```)

Observa las decisiones: `Config::crear` devuelve `Result` en lugar de hacer `panic`; los errores van a la salida de errores (`eprintln!`) y el programa termina con un código distinto de 0; `main` solo conecta piezas. `Box<dyn Error>` admite cualquier tipo de error: es cómodo en un binario y se evita en una biblioteca, donde se prefiere un `enum` propio (capítulo 10).

#reto("mi-r1", "explicar", "En el programa de arriba hay un `clone()` en `Config::crear`. ¿Es un atajo o una decisión razonable? ¿Qué alternativa habría?",
  explicacion: "Es razonable: `Config` guarda sus propios `String` para vivir sin depender de `args`, y se ejecuta una vez al arrancar, así que el coste es irrelevante. La alternativa sería `Config<'a>` con `&'a str`, que evita la copia a cambio de arrastrar un tiempo de vida. Es un buen ejemplo de que `clone` no es malo en sí: lo que hay que preguntar es si es una decisión o un parche.")

== La función de búsqueda

#codigo("mi-c2", ejecutable: true, ```rust
fn buscar<'a>(consulta: &str, contenido: &'a str) -> Vec<&'a str> {
    contenido
        .lines()
        .filter(|linea| linea.contains(consulta))
        .collect()
}

fn main() {
    let poema = "Rust es rápido.\nRust es seguro.\nY el compilador, estricto.";
    for l in buscar("seguro", poema) {
        println!("{l}");
    }
}
```)

El tiempo de vida `'a` dice que las líneas devueltas salen de `contenido`, no de `consulta`: el resultado presta del texto largo.

#reto("mi-r2", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
fn buscar<'a>(q: &str, t: &'a str) -> Vec<&'a str> {
    t.lines().filter(|l| l.contains(q)).collect()
}

fn main() {
    println!("{}", buscar("a", "casa\nperro\nmesa").len());
}
```,
  respuesta: (imprime: "2"),
  explicacion: "«casa» y «mesa» contienen la `a`; «perro» no. El resultado tiene dos líneas.",
  pistas: ("Cuenta las líneas que contienen la letra.",))

#reto("mi-r3", "arreglar", "`buscar_sin_mayusculas` solo encuentra coincidencias exactas. Haz que ignore mayúsculas y minúsculas.")

#ejercicio("mi-e1", "Buscar con número de línea",
  enunciado: "Completa `buscar_con_numero(consulta, contenido) -> Vec<(usize, String)>`: pares (número de línea desde 1, texto) de las líneas que contienen la consulta.",
  pistas: ("`enumerate()` da el índice desde 0.",))

#ejercicio("mi-e2", "Contar coincidencias",
  enunciado: "Completa `contar(consulta, contenido) -> usize`: cuántas veces aparece la consulta en total (no solo cuántas líneas), sin solapamientos.",
  pistas: ("`matches(consulta).count()` hace el trabajo.",))

#ejercicio("mi-e3", "Una configuración que no se cae",
  enunciado: "Completa `Config::crear(&[String]) -> Result<Config, String>`: necesita al menos 3 argumentos (programa, consulta, fichero). Con menos, `Err` con un mensaje de uso.",
  pistas: ("Comprueba `args.len()` antes de indexar: es el `indexing_slicing` del capítulo 5.",))

#dialogo(
  ("baby", [Para buscar en las líneas, en Python hago `splitlines()` y una lista por comprensión.]),
  ("rust", [Y cada línea es una cadena nueva. Aquí `lines()` y `filter` te dan trozos del texto original, sin copiar nada.]),
  ("baby", "duda", [¿Y si borro el texto mientras uso los trozos?]),
  ("rust", "contento", [No compila. Para eso está el préstamo: el texto vive mientras haya alguien mirándolo. Como yo con mis tuercas.]),
)

#comparacion("mi-k1", "Buscar en las líneas de un texto", ```rust
fn main() {
    let texto = "Rust:\nseguro, rapido.\nConfia en rust.";
    let encontradas: Vec<&str> = texto
        .lines()
        .filter(|l| l.to_lowercase().contains("rust"))
        .collect();
    for l in encontradas {
        println!("{l}");
    }
}
```,
  salida: "Rust:\nConfia en rust.\n",
  python: (```python
texto = "Rust:\nseguro, rapido.\nConfia en rust."
encontradas = [l for l in texto.splitlines() if "rust" in l.lower()]
for l in encontradas:
    print(l)
```, "Rust:\nConfia en rust.\n"),
  javascript: (```javascript
const texto = "Rust:\nseguro, rapido.\nConfia en rust.";
const encontradas = texto.split("\n").filter((l) => l.toLowerCase().includes("rust"));
for (const l of encontradas) console.log(l);
```, "Rust:\nConfia en rust.\n"),
  csharp: (```csharp
var texto = "Rust:\nseguro, rapido.\nConfia en rust.";
var encontradas = texto.Split('\n').Where(l => l.ToLower().Contains("rust"));
foreach (var l in encontradas) Console.WriteLine(l);
```, "Rust:\nConfia en rust.\n"),
  java: (```java
public class Main {
    public static void main(String[] args) {
        String texto = "Rust:\nseguro, rapido.\nConfia en rust.";
        texto.lines().filter(l -> l.toLowerCase().contains("rust")).forEach(System.out::println);
    }
}
```, "Rust:\nConfia en rust.\n"),
  trampa: "En Rust, cada línea encontrada es un `&str` que apunta al texto original: no se copia nada, y el compilador garantiza que el texto vive mientras uses los resultados (por eso `buscar` lleva un tiempo de vida en su firma). En Python, JavaScript, C# y Java, partir el texto crea cadenas nuevas.")
