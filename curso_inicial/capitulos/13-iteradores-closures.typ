#import "../estilos.typ": *

= Programación funcional: Closures e Iteradores

El diseño de Rust incorpora muchas ideas de la programación funcional: funciones como valores de primera clase, *closures* (clausuras) que capturan su entorno y cadenas perezosas de *iteradores* que compilan al mismo código máquina óptimo que los bucles escritos a mano.

== Closures: funciones anónimas que capturan su entorno

Un *closure* se escribe con parámetros entre barras verticales `|x| ...` y puede capturar variables del ámbito donde se define de tres maneras distintas, eligiendo siempre la menos restrictiva que necesite el cuerpo:

+ *Préstamo inmutable (`&T`)* → implementa `Fn`.
+ *Préstamo mutable (`&mut T`)* → implementa `FnMut`.
+ *Toma de propiedad (`T`, o forzado con la palabra clave `move`)* → implementa `FnOnce` (solo puede invocarse una vez si consume el valor capturado).

```rust
use std::thread;

fn main() {
    let lista = vec![1, 2, 3];
    // Captura inmutable automática: `lista` sigue siendo legible
    let solo_presta = || println!("Desde el closure: {lista:?}");
    solo_presta();

    // `move` fuerza la transferencia de propiedad (indispensable al lanzar hilos)
    thread::spawn(move || println!("Desde otro hilo: {lista:?}"))
        .join()
        .unwrap();
}
```

=== Jerarquía de los traits `FnOnce`, `FnMut` y `Fn`

- Todos los closures implementan al menos `FnOnce` (pueden llamarse al menos una vez).
- Los closures que no mueven valores capturados fuera de su cuerpo implementan además `FnMut` (pueden llamarse múltiples veces mutando el entorno).
- Los closures que tampoco mutan nada capturado implementan además `Fn` (pueden llamarse concurrentemente múltiples veces sin mutar estado).

== Procesar secuencias con Iteradores (`Iterator`)

En Rust los iteradores son *perezosos* (*lazy*): no realizan ningún cálculo hasta que los consume un *adaptador consumidor* (como `.collect()`, `.sum()`, `.count()` o un bucle `for`). Todos los iteradores implementan el trait estándar:

```rust
pub trait Iterator {
    type Item;
    fn next(&mut self) -> Option<Self::Item>;
    // Más de 70 métodos provistos por defecto: map, filter, fold, zip, take, skip...
}
```

```rust
let numeros = vec![1, 2, 3, 4, 5, 6];

// Cadena declarativa y perezosa: filtra pares, multiplica por 10 y suma
let total: i32 = numeros
    .iter()
    .filter(|&&n| n % 2 == 0)
    .map(|&n| n * 10)
    .sum();

assert_eq!(total, 120);
```

Recuerda las tres formas de crear un iterador desde una colección `v`:
- `v.iter()`: itera sobre referencias inmutables `&T`.
- `v.iter_mut()`: itera sobre referencias mutables `&mut T`.
- `v.into_iter()`: toma la propiedad de `v` y produce valores `T`.

== Mejorando `minigrep` sin `clone()` y con iteradores

Con iteradores podemos eliminar los `.clone()` innecesarios en `Config::build` (consumiendo directamente el iterador `env::args()`) y simplificar `buscar`:

```rust
impl Config {
    pub fn build(mut args: impl Iterator<Item = String>) -> Result<Config, &'static str> {
        args.next(); // Descarta el nombre del ejecutable

        let consulta = match args.next() {
            Some(arg) => arg,
            None => return Err("Falta la cadena de consulta"),
        };
        let ruta_archivo = match args.next() {
            Some(arg) => arg,
            None => return Err("Falta la ruta del archivo"),
        };
        let ignorar_mayusculas = std::env::var("IGNORE_CASE").is_ok();

        Ok(Config { consulta, ruta_archivo, ignorar_mayusculas })
    }
}

pub fn buscar<'a>(consulta: &str, contenido: &'a str) -> Vec<&'a str> {
    contenido
        .lines()
        .filter(|linea| linea.contains(consulta))
        .collect()
}
```

== Rendimiento: bucles frente a iteradores

#principio("Abstracciones de coste cero (Zero-Cost Abstractions)")[
  En pruebas de rendimiento reales (por ejemplo, decodificación de audio o búsqueda de texto), las cadenas de iteradores de Rust compilan con LLVM al *mismo o mejor* código ensamblador que un bucle `for` manual con índices: el compilador desenrolla el bucle (*loop unrolling*), elimina comprobaciones redundantes de límites y mantiene acumuladores en registros de CPU.
]

#quiz(titulo: "Autoevaluación · Capítulo 13")[
  + ¿Por qué `vec![1, 2, 3].iter().map(|x| x + 1);` emite una advertencia del compilador y no calcula nada?
  + ¿Qué trait (`Fn`, `FnMut` o `FnOnce`) necesita `Option::unwrap_or_else` y por qué?
  + ¿Por qué en `minigrep` mejorado ya no hace falta llamar a `.clone()` al construir `Config`?
]
