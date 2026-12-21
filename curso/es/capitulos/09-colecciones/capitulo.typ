#import "/comun/bloques.typ": *
#show: base

#capitulo("colecciones", "Colecciones comunes", numero: 9)

Los tipos de la biblioteca estándar que guardan varios valores en el montón: el vector (`Vec<T>`), la cadena (`String`) y el mapa (`HashMap<K, V>`). Su tamaño puede crecer mientras el programa se ejecuta, y por eso el ownership vuelve a importar.

#atribucion("rust-book", "capítulo 8, «Common Collections»")

== `Vec<T>`

#codigo("co-c1", ejecutable: true, ```rust
fn main() {
    let mut v = vec![1, 2, 3];
    v.push(4);

    let tercero = v[2];
    let noveno = v.get(8);

    println!("{tercero} {noveno:?} {}", v.len());

    for n in &mut v {
        *n *= 10;
    }
    println!("{v:?}");
}
```)

Acceder con `v[i]` detiene el programa con un `panic` si `i` está fuera de rango; `v.get(i)` devuelve un `Option`. Es la decisión que el capítulo 5 te pide revisar.

#reto("co-r1", "predecir", "¿Compila este programa?",
  codigo: ```rust
fn main() {
    let mut v = vec![1, 2, 3];
    let primero = &v[0];
    v.push(4);
    println!("{primero}");
}
```,
  respuesta: (compila: false),
  explicacion: "`primero` es un préstamo de un elemento del vector. `push` puede reservar memoria nueva y mover todos los elementos, dejando `primero` apuntando a algo liberado. El borrow checker lo impide: no puedes tener un préstamo vivo y mutar a la vez.",
  pistas: ("Piensa qué pasa si `push` necesita más espacio.",))

#reto("co-r2", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
fn main() {
    let v = vec![3, 1, 2];
    let suma: i32 = v.iter().sum();
    let max = v.iter().max().unwrap();
    println!("{} {}", suma, max);
}
```,
  respuesta: (imprime: "6 3"),
  explicacion: "La suma es 3 + 1 + 2 = 6 y el máximo es 3. `max()` devuelve un `Option` porque un vector vacío no tiene máximo; aquí el `unwrap` es seguro porque el vector no está vacío, pero conviene decirlo en un comentario.")

== `String` y UTF-8

#codigo("co-c2", ejecutable: true, ```rust
fn main() {
    let s = String::from("canción");
    println!("{} bytes, {} caracteres", s.len(), s.chars().count());

    let mut t = String::new();
    t.push_str("hola");
    t.push('!');
    let u = t.clone() + " mundo";
    println!("{t} | {u}");
    println!("{:?}", s.chars().rev().collect::<String>());
}
```)

Las cadenas son UTF-8: `len()` cuenta _bytes_, no caracteres, y una `ó` ocupa dos. Por eso `s[0]` no existe: ¿el primer byte, el primer carácter, la primera letra visible? Rust te obliga a elegir (`chars()`, `bytes()`, o un rango de bytes que tiene que caer en un límite de carácter).

#reto("co-r3", "senalar", "Este programa no compila. ¿En qué línea está el error? Escribe solo el número.",
  codigo: ```rust
fn main() {
    let s = String::from("hola");
    let c = s[0];
    println!("{c}");
}
```,
  respuesta: (linea: 3),
  explicacion: "`String` no se puede indexar con un entero porque en UTF-8 no está claro qué sería «la posición 0». Usa `s.chars().next()` para el primer carácter.",
  pistas: ("¿Qué significa «el elemento 0» de un texto en UTF-8?",))

== `HashMap<K, V>`

#codigo("co-c3", ejecutable: true, ```rust
use std::collections::HashMap;

fn main() {
    let texto = "a b a c b a";
    let mut cuenta: HashMap<&str, u32> = HashMap::new();

    for palabra in texto.split_whitespace() {
        *cuenta.entry(palabra).or_insert(0) += 1;
    }

    let mut pares: Vec<_> = cuenta.iter().collect();
    pares.sort();
    println!("{pares:?}");
}
```)

`entry(...).or_insert(...)` inserta solo si la clave no existe y devuelve una referencia mutable al valor: es la forma idiomática de contar. El orden de un `HashMap` no está definido; por eso ordenamos antes de imprimir.

#reto("co-r4", "arreglar", "`contar_a` recorre el texto con índices y falla con letras con tilde. Cámbialo para que cuente los caracteres `'a'` sin indexar el `String`.")

#reto("co-r5", "explicar", "Una IA te entrega un programa que hace `v[i]` y `map[&clave]` en varios sitios con datos que vienen de fuera. ¿Qué cambiarías y por qué?",
  explicacion: "Ambos accesos hacen `panic` si el índice o la clave no existen. Con datos externos hay que usar `get` (que devuelve `Option`) y decidir qué hacer con la ausencia. Este es el caso `indexing_slicing` de clippy que vimos en el capítulo 5.")

#ejercicio("co-e1", "Estadísticas de un vector",
  enunciado: "Completa `media(&[f64]) -> Option<f64>`: `None` si la lista está vacía.",
  pistas: ("Comprueba `is_empty()` antes de dividir.",))

#ejercicio("co-e2", "Frecuencia de palabras",
  enunciado: "Completa `frecuencias(&str) -> HashMap<String, u32>` que cuente cuántas veces aparece cada palabra (en minúsculas).",
  pistas: ("`to_lowercase()` y `entry(...).or_insert(0)`.",))

#ejercicio("co-e3", "Sin duplicados",
  enunciado: "Completa `sin_repetidos(&[i32]) -> Vec<i32>`: los números sin repetir, en el orden en que aparecieron por primera vez.",
  pistas: ("Un `HashSet` te dice si ya viste un número.", "`insert` devuelve `true` si era nuevo."))
