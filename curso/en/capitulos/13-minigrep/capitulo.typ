#import "/comun/bloques.typ": *
#show: base

#capitulo("minigrep", "Project: a command-line tool", numero: 13)

It is time to put together what you have learned in a complete program: `minigrep`, a simplified version of `grep` that searches for a text inside a file. The project shows how to split a program into a _library_ (the logic, which can be tested) and a minimal `main` (which only reads arguments and environment).

#atribucion("rust-book", "capítulo 12, «An I/O Project: Building a Command Line Program»")

== Separating the logic from input and output

The app cannot give your program command-line arguments or files (the runner only uses the standard library and closes the input). That is why in the course we work with the _search function_, which is the interesting part and the one that gets tested. The complete program, with `cargo`, looks like this:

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

Note the decisions: `Config::crear` returns `Result` instead of panicking; errors go to the error output (`eprintln!`) and the program ends with a code other than 0; `main` only connects pieces. `Box<dyn Error>` accepts any kind of error: it is convenient in a binary and avoided in a library, where an `enum` of your own is preferred (chapter 10).

#reto("mi-r1", "explicar", "In the program above there is a `clone()` in `Config::crear`. Is it a shortcut or a reasonable decision? What alternative would there be?",
  explicacion: "It is reasonable: `Config` keeps its own `String`s to live without depending on `args`, and it runs once at startup, so the cost is irrelevant. The alternative would be `Config<'a>` with `&'a str`, which avoids the copy at the price of carrying a lifetime. It is a good example that `clone` is not bad in itself: what you have to ask is whether it is a decision or a patch.")

== The search function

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

The lifetime `'a` says that the returned lines come from `contenido`, not from `consulta`: the result borrows from the long text.

#reto("mi-r2", "predecir", "What does this program print?",
  codigo: ```rust
fn buscar<'a>(q: &str, t: &'a str) -> Vec<&'a str> {
    t.lines().filter(|l| l.contains(q)).collect()
}

fn main() {
    println!("{}", buscar("a", "casa\nperro\nmesa").len());
}
```,
  respuesta: (imprime: "2"),
  explicacion: "“casa” and “mesa” contain the `a`; “perro” does not. The result has two lines.",
  pistas: ("Count the lines that contain the letter.",))

#reto("mi-r3", "arreglar", "`buscar_sin_mayusculas` only finds exact matches. Make it ignore uppercase and lowercase.")

#ejercicio("mi-e1", "Searching with line number",
  enunciado: "Complete `buscar_con_numero(consulta, contenido) -> Vec<(usize, String)>`: pairs (line number starting at 1, text) of the lines that contain the query.",
  pistas: ("`enumerate()` gives the index starting at 0.",))

#ejercicio("mi-e2", "Counting matches",
  enunciado: "Complete `contar(consulta, contenido) -> usize`: how many times the query appears in total (not just how many lines), without overlaps.",
  pistas: ("`matches(consulta).count()` does the job.",))

#ejercicio("mi-e3", "A configuration that does not crash",
  enunciado: "Complete `Config::crear(&[String]) -> Result<Config, String>`: it needs at least 3 arguments (program, query, file). With fewer, an `Err` with a usage message.",
  pistas: ("Check `args.len()` before indexing: it is the `indexing_slicing` of chapter 5.",))
