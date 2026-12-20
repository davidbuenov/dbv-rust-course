#import "../estilos.typ": *

= Colecciones comunes

A diferencia de las tuplas y los arrays (que viven en el *stack* con tamaño fijo), las colecciones de la biblioteca estándar almacenan sus datos en el *heap* y pueden crecer o reducirse en tiempo de ejecución. En este capítulo estudiamos las tres más utilizadas en todo programa Rust: `Vec<T>`, `String` y `HashMap<K, V>`.

== Vectores (`Vec<T>`)

Un `Vec<T>` almacena una secuencia contigua de valores del mismo tipo `T` en el *heap*:

```rust
fn main() {
    let mut v: Vec<i32> = Vec::new();
    v.push(10);
    v.push(20);

    // Macro ergonómica para inicializar con valores
    let mut numeros = vec![1, 2, 3, 4, 5];

    // Dos formas de acceder: índice (panic si está fuera) o .get() (Option)
    let tercero: &i32 = &numeros[2];
    println!("Tercero (índice): {tercero}");

    if let Some(sexto) = numeros.get(5) {
        println!("Sexto: {sexto}");
    } else {
        println!("No existe índice 5");
    }

    // Iterar mutando cada elemento en su lugar
    for n in &mut numeros {
        *n *= 10;
    }
    println!("{numeros:?}");
}
```

=== Almacenar tipos heterogéneos con un `enum`

Como un vector solo acepta un tipo `T`, cuando conoces de antemano el conjunto finito de tipos posibles (por ejemplo, celdas de una hoja de cálculo), envuélvelos en un `enum`:

```rust
enum CeldaHoja {
    Entero(i32),
    Decimal(f64),
    Texto(String),
}

let fila = vec![
    CeldaHoja::Entero(42),
    CeldaHoja::Texto(String::from("Total")),
    CeldaHoja::Decimal(99.95),
];
```

== Texto codificado en UTF-8 (`String`)

En Rust, las cadenas del núcleo del lenguaje son slices `&str`, mientras que `String` es un envoltorio sobre `Vec<u8>` con la garantía estricta de contener *siempre UTF-8 válido*.

```rust
let mut saludo = String::from("Hola");
saludo.push_str(", mundo");
saludo.push('!');

// Concatenación con format! (no consume propiedad de los argumentos)
let a = String::from("tic");
let b = String::from("tac");
let c = String::from("toe");
let juego = format!("{a}-{b}-{c}"); // a, b y c siguen siendo válidos
```

=== ¿Por qué Rust prohíbe indexar un `String` con `s[0]`?

En UTF-8, un carácter puede ocupar entre *1 y 4 bytes* (por ejemplo, `'ñ'` ocupa 2 bytes y `'🦀'` ocupa 4 bytes). Además, un mismo texto puede interpretarse de tres maneras:
+ *Bytes* (`s.bytes()`): representación cruda en `u8`.
+ *Valores escalares Unicode* (`s.chars()`): cada `char` de 4 bytes.
+ *Clústeres de grafemas:* lo que el ojo humano percibe como «letra» (requiere crates como `unicode-segmentation`).

Si `s[0]` devolviera un byte, para `"ñ"` devolvería `195` (un valor sin sentido). Si devolviera el $i$-ésimo carácter, no sería una operación $O(1)$ como espera el programador. Por eso Rust exige que seas explícito: usa `.chars()` o `.bytes()`.

== Mapas hash (`HashMap<K, V>`)

`HashMap<K, V>` asocia claves de tipo `K` con valores de tipo `V` usando por defecto el algoritmo *SipHash* (resistente a ataques de denegación de servicio por colisiones hash). No está en el preludio, por lo que debe importarse con `use std::collections::HashMap;`.

```rust
use std::collections::HashMap;

fn main() {
    let mut puntos = HashMap::new();
    puntos.insert(String::from("Azul"), 10);
    puntos.insert(String::from("Rojo"), 50);

    // Lectura segura con valor por defecto
    let equipo = String::from("Azul");
    let puntuacion = puntos.get(&equipo).copied().unwrap_or(0);
    println!("Azul: {puntuacion}");

    // Patrón idiomático `entry().or_insert()` para contar frecuencias
    let texto = "rust es seguro y rust es rapido";
    let mut conteo = HashMap::new();
    for palabra in texto.split_whitespace() {
        let contador = conteo.entry(palabra).or_insert(0);
        *contador += 1;
    }
    println!("{conteo:?}");
}
```

#atencion(titulo: "Propiedad al insertar en un HashMap")[
  Los tipos que implementan `Copy` (como `i32`) se copian dentro del mapa. Los tipos propietarios como `String` *se mueven* al mapa al llamar a `insert(clave, valor)`, dejando inválidas las variables originales.
]

#inventario(2, "Ownership en Colecciones e Iteradores (Brown)")[
  Un patrón clásico que genera confusión en `Vec<T>` es modificar un vector mientras se itera sobre él:

  #etiqueta-compila(ok: false, texto: "No compila: iterar presta v y push requiere permiso W")
  ```rust
  let mut v = vec![1, 2, 3];
  for x in &v {
      v.push(*x * 2); // Error: `v` está prestado inmutablemente por el iterador
  }
  ```

  *¿Por qué es peligroso?* Igual que en el Capítulo 4, `v.push(...)` puede realojar el búfer del vector e invalidar el puntero interno del iterador `for` (además de provocar un bucle infinito).
  *Solución idiomática:* recopila primero los nuevos elementos (o usa `for i in 0..v.len()` cuando sea seguro) y añade al final con `v.extend(...)`.
]

#quiz(titulo: "Autoevaluación · Capítulo 8")[
  + ¿Por qué `let s = String::from("hola"); let c = s[0];` no compila en Rust?
  + ¿Qué hace `conteo.entry(palabra).or_insert(0)` si la clave ya existe en el `HashMap`?
  + ¿Cuál es la diferencia entre `for x in v`, `for x in &v` y `for x in &mut v` respecto a la propiedad del vector `v`?
]

#ejercicio(titulo: "Ejercicios propuestos del Capítulo 8")[
  + Dada una lista de enteros, calcula la *mediana* y la *moda* usando `Vec` y `HashMap`.
  + Convierte cadenas a *Pig Latin* respetando correctamente Unicode mediante `.chars()`.
  + Construye una agenda de departamentos y empleados en memoria usando `HashMap<String, Vec<String>>` que permita añadir personas y listar cada departamento ordenado alfabéticamente.
]
