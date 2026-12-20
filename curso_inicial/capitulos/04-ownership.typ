#import "../estilos.typ": *

= Entender el Ownership

El *Ownership* (propiedad) es la característica más distintiva de Rust y la clave que le permite garantizar seguridad de memoria *sin recolector de basura*. En este capítulo combinamos el enfoque del libro oficial con el *modelo conceptual fundamentado* desarrollado en la Universidad de Brown (Crichton et al., OOPSLA 2023/2024): aprenderás no solo *qué* reglas impone el compilador, sino *cómo* funciona la memoria en tiempo de ejecución y *cómo razona* el *borrow checker* mediante permisos en tiempo de compilación.

== ¿Qué es el Ownership?

El propósito fundamental del Ownership es evitar el *comportamiento indefinido* (*undefined behavior*, UB): leer memoria liberada, liberar dos veces el mismo bloque (*double free*), o desreferenciar punteros inválidos.

=== Memoria en tiempo de ejecución: Stack y Heap

Cuando un programa en Rust se ejecuta, utiliza dos regiones principales de memoria:

- *Stack (pila):* almacena los *marcos de pila* (*stack frames*) de las funciones activas y sus variables locales de tamaño fijo conocido al compilar (enteros, booleanos, tuplas, punteros). Al terminar una función, su marco desaparece instantáneamente.
- *Heap (montículo):* almacena datos de tamaño dinámico o grande (`String`, `Vec<T>`, `Box<T>`). Una variable en el *stack* guarda un puntero propietario hacia el bloque reservado en el *heap*.

#diagrama-memoria(
  titulo: "String::from(\"Hola\") en memoria",
  stack: (
    ("s.ptr", "→ 0x7f01"),
    ("s.len", "4"),
    ("s.cap", "4"),
  ),
  heap: (
    ("0x7f01", "['H', 'o', 'l', 'a']"),
  ),
  nota-pie: "La variable s vive en el stack y posee el búfer de bytes en el heap. Al salir s de ámbito, Rust ejecuta drop(s) y libera 0x7f01.",
)

#principio("Las tres reglas del Ownership y el Principio de Liberación de Cajas")[
  + Cada valor en Rust tiene un único *propietario* (*owner*).
  + Solo puede existir un propietario a la vez.
  + Cuando el propietario sale de ámbito (*scope*), el valor se libera automáticamente (*drop*).

  En términos del modelo de Brown (*Box Deallocation Principle*): *si una variable posee una caja en el heap (`Box`, `String`, `Vec`), cuando Rust libera el marco de pila de esa variable, libera también la memoria del heap asociada*.
]

=== Movimientos (*Moves*), copias (`Copy`) y clonación (`clone`)

Considera qué ocurre al asignar una variable a otra:

```rust
fn main() {
    // Tipos simples en el stack implementan Copy: se duplican bit a bit
    let a = 5;
    let b = a;
    println!("a = {a}, b = {b}"); // Ambos siguen siendo válidos

    // String posee memoria en el heap: la asignación MUEVE la propiedad
    let s1 = String::from("Rust");
    let s2 = s1; // s1 transfiere la propiedad a s2; s1 queda invalidada
    println!("s2 = {s2}");
}
```

Si Rust copiara solo el puntero de `s1` a `s2` y mantuviera válidas ambas variables, al terminar `main` intentaría liberar el mismo bloque del *heap* dos veces (*double free*). Por eso la asignación `let s2 = s1;` realiza un *movimiento* (*move*): `s2` pasa a ser la única propietaria y `s1` ya no puede utilizarse.

#diagrama-memoria(
  titulo: "Tras ejecutar let s2 = s1; (movimiento de propiedad)",
  stack: (
    ("s1", "(invalidada / movida)"),
    ("s2.ptr", "→ 0x7f01"),
    ("s2.len / cap", "4 / 4"),
  ),
  heap: (
    ("0x7f01", "['R', 'u', 's', 't']"),
  ),
  nota-pie: "No se copian los bytes del heap: el movimiento es una operación O(1) en tiempo de ejecución y evita la doble liberación.",
)

Si realmente necesitas una copia profunda en el *heap*, debes pedirla explícitamente con `.clone()`, haciendo visible su coste:

```rust
let s1 = String::from("Rust");
let s2 = s1.clone(); // Reserva nuevo bloque en el heap y copia los bytes
println!("s1 = {s1}, s2 = {s2}");
```

Pasar un valor a una función sigue exactamente las mismas reglas que la asignación: los tipos que no implementan `Copy` (como `String`, `Vec<T>`, `Box<T>`) se *mueven* a la función, y devolver un valor transfiere la propiedad de vuelta al llamador.

== Referencias y préstamo (*Borrowing*)

Mover y devolver la propiedad en cada llamada a función sería sumamente incómodo. Para leer o modificar datos sin transferir su propiedad, Rust proporciona *referencias*: punteros *no propietarios* (*non-owning pointers*). Crear una referencia se denomina *tomar prestado* (*borrowing*):

```rust
fn main() {
    let m1 = String::from("Hola");
    let m2 = String::from("Rust");
    saludar(&m1, &m2); // Prestamos referencias inmutables (&String)
    let combinado = format!("{m1}, {m2}!");
    println!("{combinado}"); // m1 y m2 siguen siendo propietarias y válidas
}

fn saludar(g1: &String, g2: &String) {
    println!("{g1} {g2}!");
} // Aquí salen de ámbito g1 y g2, pero NO liberan el heap porque no son propietarias
```

=== Desreferenciación explícita (`*`) e implícita

El operador `*` sigue un puntero hasta el dato subyacente. Sin embargo, al invocar métodos con `.`, Rust inserta referencias y desreferencias implícitamente para evitar ruido sintáctico:

```rust
let mut x: Box<i32> = Box::new(-4);
let valor_abs_explicito = i32::abs(*x); // Desreferenciación explícita
let valor_abs_implicito = x.abs();      // Rust inserta * automáticamente
assert_eq!(valor_abs_explicito, valor_abs_implicito);
```

=== Alias y mutación: el Principio de Seguridad de Punteros

Los punteros permiten crear *alias* (múltiples rutas de acceso a los mismos datos). El *aliasing* por sí solo es inofensivo, y la *mutación* por sí sola también lo es. El desastre surge al combinar ambos. Observa este programa rechazado por Rust:

#etiqueta-compila(ok: false, texto: "No compila: v es aliased por num y mutado por push")
```rust
fn main() {
    let mut v: Vec<i32> = vec![1, 2, 3];
    let num: &i32 = &v[2];       // num apunta al tercer elemento en el heap
    v.push(4);                   // Puede realojar el vector y liberar el bloque antiguo
    println!("Tercero: {}", *num); // ¡Peligro! num apuntaría a memoria liberada
}
```

#principio("Principio de Seguridad de Punteros (Pointer Safety Principle — Brown)")[
  *Los datos nunca deben tener alias y ser mutados al mismo tiempo.*

  Dicho de otro modo, en un mismo instante solo puedes tener:
  - *Cualquier número de referencias inmutables (`&T`)* (múltiples lectores, cero escritores), *o bien*
  - *Exactamente una referencia mutable (`&mut T`)* (un único escritor, cero otros lectores).

  Además, toda referencia debe ser siempre válida (nunca colgante).
]

=== El modelo de permisos R / W / O del *borrow checker*

Para explicar con precisión cómo aplica el *borrow checker* este principio en tiempo de compilación, la edición experimental de Brown modela tres permisos (más un cuarto permiso `F` para funciones que devuelven referencias) sobre cada *lugar* (*place*: variables, campos, desreferencias `*r`):

- #perm(r: true) *Read (`R`):* los datos pueden leerse o copiarse a otro lugar.
- #perm(w: true) *Write (`W`):* los datos pueden mutarse.
- #perm(o: true) *Own (`O`):* los datos pueden moverse o liberarse.

Por defecto, `let x = ...` otorga #perm(r: true, w: false, o: true). Añadir `let mut x = ...` otorga #perm(r: true, w: true, o: true). *La idea central es que crear una referencia retira temporalmente permisos al lugar prestado, y los restaura en cuanto la referencia deja de usarse* (gracias a *Non-Lexical Lifetimes*, NLL).

Veamos la traza paso a paso de la versión segura del ejemplo del vector:

#etiqueta-compila(ok: true)
```rust
fn main() {
    let mut v: Vec<i32> = vec![1, 2, 3]; // Paso 1
    let num: &i32 = &v[2];               // Paso 2
    println!("Tercero: {}", *num);       // Paso 3 (último uso de num)
    v.push(4);                           // Paso 4 (v ya recuperó W y O)
}
```

#tabla-permisos(
  titulo: "Trazado de permisos R / W / O en préstamo inmutable",
  (
    ([`let mut v = ...`], [`v`], perm(r: true, w: true, o: true, cr: "+", cw: "+", co: "+"), [Inicialización mutable: `v` obtiene lectura, escritura y propiedad.]),
    ([`let num = &v[2]`], [`v`], perm(r: true, w: false, o: false, cw: "-", co: "-"), [El préstamo inmutable retira `W` y `O` de `v` mientras `num` esté activo.]),
    ([`let num = &v[2]`], [`num` / `*num`], perm(r: true, w: false, o: true), [`num` tiene `R O`; el lugar `*num` tiene solo `R` (no puede mutar el `i32`).]),
    ([`println!(*num)`], [`v`], perm(r: true, w: true, o: true, cw: "r", co: "r"), [Último uso de `num`: termina el préstamo y `v` *restaura* `W` y `O`.]),
    ([`v.push(4)`], [`v`], perm(r: true, w: true, o: true), [`push` requiere `R` y `W` sobre `v`; ahora los tiene y compila sin error.]),
  ),
)

¿Qué ocurre en cambio con una *referencia mutable* (`&mut v[2]`)?
- Un préstamo mutable `&mut v[2]` retira *todos* los permisos (`R`, `W` y `O`) de `v` mientras `num` está vivo, de modo que *ni siquiera se puede leer `v`* a través de otro alias hasta que `num` deje de usarse.
- A cambio, el lugar `*num` obtiene #perm(r: true, w: true, o: false): puede leer y modificar el elemento en su sitio, pero no moverlo ni liberarlo porque `*num` no tiene `O`.

=== Los datos deben sobrevivir a sus referencias (permiso Flow `F`)

Si una función intenta devolver una referencia a una variable local creada en su propia pila, la variable se liberaría al retornar, dejando una *referencia colgante* (*dangling pointer*). En el modelo de permisos, devolver una referencia requiere el permiso de flujo #perm(r: true, f: true) (*Flow*), que solo existe para referencias que provienen de los parámetros de entrada (y que estudiaremos formalmente con *lifetimes* en el Capítulo 10).

== Corregir errores de Ownership (patrones reales)

Una de las mayores aportaciones del libro de Brown es enseñar a diagnosticar errores del *borrow checker* planteando siempre la misma pregunta inicial: *¿es mi programa realmente inseguro, o es seguro pero el análisis del compilador no puede probarlo?*

=== Caso 1: Devolver una referencia a la pila (inseguro)

#etiqueta-compila(ok: false)
```rust
fn devolver_cadena() -> &String {
    let s = String::from("Hola mundo");
    &s // Error: s se libera al salir de la función
}
```

*Cuatro soluciones idiomáticas según el diseño:*
+ *Transferir propiedad (la más común):* cambiar el retorno a `-> String` y devolver `s`.
+ *Literal estático:* si el texto es constante, devolver `-> &'static str` con `"Hola mundo"` (sin asignar en el *heap*).
+ *Propiedad compartida:* devolver `Rc<String>` o `Arc<String>` si varios dueños compartirán la cadena (Capítulo 15).
+ *Búfer proporcionado por el llamador:* `fn rellenar_cadena(salida: &mut String)` para reutilizar memoria sin nuevas asignaciones.

=== Caso 2: Mutar datos detrás de una referencia inmutable (inseguro)

#etiqueta-compila(ok: false)
```rust
fn formatear_con_titulo(nombre: &Vec<String>) -> String {
    nombre.push(String::from("Dr.")); // Error: *nombre no tiene permiso W
    nombre.join(" ")
}
```

¿Deberíamos cambiar el parámetro a `&mut Vec<String>` o `Vec<String>`? *No necesariamente.* Una función de formateo no debería mutar ni consumir el vector del llamador por sorpresa. La solución más limpia y eficiente consiste en mantener `&[String]` o `&Vec<String>` y construir el resultado directamente:

#etiqueta-compila(ok: true)
```rust
fn formatear_con_titulo(nombre: &[String]) -> String {
    let mut completo = nombre.join(" ");
    completo.push_str(" (Dr.)");
    completo
}
```

=== Caso 3: Alias y mutación simultáneos en un vector (inseguro)

```rust
// Problema: `mayor` apunta a un elemento de `dst` mientras el bucle intenta `dst.push(...)`.
// Solución idiomática sin clonar cadenas: guardar únicamente la longitud (usize es Copy).
fn anadir_mas_largas(dst: &mut Vec<String>, src: &[String]) {
    let max_len: usize = dst.iter().map(|s| s.len()).max().unwrap_or(0);
    for s in src {
        if s.len() > max_len {
            dst.push(s.clone());
        }
    }
}
```

=== Caso 4: Mover un elemento fuera de una colección (inseguro)

No puedes escribir `let s: String = v[0];` si `v` es un `Vec<String>`, porque dejarías un "hueco" sin inicializar dentro del vector que luego provocaría doble liberación. Las tres salidas habituales son:
+ Tomar una referencia: `let s: &String = &v[0];`.
+ Clonar el elemento: `let s: String = v[0].clone();`.
+ Extraerlo explícitamente modificando el vector: `v.remove(0)`, `v.pop()` o `std::mem::take(&mut v[0])`.

=== Caso 5: Programa seguro pero rechazado por el *borrow checker*

A veces dos operaciones mutan partes *disjuntas* de una estructura, pero el compilador analiza el préstamo de forma conservadora (por ejemplo, a través de funciones auxiliares o índices de un array):

```rust
// Ejemplo A: Rust SÍ entiende campos disjuntos de una tupla/struct en línea
let mut nombre = (String::from("Ada"), String::from("Lovelace"));
let primero = &nombre.0;            // Retira W/O de nombre.0, NO de nombre.1
nombre.1.push_str(" (Condesa)");    // ¡Válido! nombre.1 conserva R W O
println!("{primero} {}", nombre.1);

// Ejemplo B: Para dos referencias mutables a elementos distintos de un array/slice,
// el compilador no evalúa índices en compilación -> usa split_at_mut:
let mut datos = [10, 20, 30, 40];
let (izq, der) = datos.split_at_mut(2);
izq[0] += der[1]; // Seguro y verificado sin coste extra
```

== El tipo *Slice* (`&str` y `&[T]`)

Un *slice* es una referencia especial a una secuencia contigua de elementos dentro de una colección, sin poseerlos. Internamente es un *puntero ancho* (*fat pointer*) en el *stack* formado por dos palabras: un puntero al inicio del rango y su longitud.

```rust
fn primera_palabra(s: &str) -> &str {
    let bytes = s.as_bytes();
    for (i, &item) in bytes.iter().enumerate() {
        if item == b' ' {
            return &s[0..i];
        }
    }
    &s[..]
}

fn main() {
    let frase = String::from("Hola Rust 2024");
    let palabra = primera_palabra(&frase);
    // frase.clear(); // ERROR: `palabra` mantiene un préstamo inmutable de `frase`
    println!("Primera palabra: {palabra}");
}
```

#diagrama-memoria(
  titulo: "String y su slice &frase[0..4]",
  stack: (
    ("frase", "ptr→0x8a10, len=14, cap=14"),
    ("palabra (&str)", "ptr→0x8a10, len=4"),
  ),
  heap: (
    ("0x8a10", "\"Hola Rust 2024\""),
  ),
  nota-pie: "palabra es un puntero no propietario que vincula su validez al préstamo de frase: imposible vaciar frase mientras palabra esté en uso.",
)

#consejo(titulo: "Prefiere &str a &String y &[T] a &Vec<T> en parámetros")[
  Una función con firma `fn primera_palabra(s: &str) -> &str` acepta tanto literales `"hola"` como `&String` (gracias a la coerción `Deref`) y otros slices `&s[2..8]`, siendo mucho más general que `s: &String`.
]

== Resumen de Ownership: Rust frente a la Recolección de Basura

Para cerrar el capítulo (siguiendo el *Ownership Recap* de Brown), comparemos una estructura `Document` en un lenguaje con recolector de basura (Python) frente a Rust:

- En *Python*, devolver `self.words` desde `get_words()` expone una referencia mutable implícita a la lista interna. Si alguien crea un segundo documento `d2 = Document(d.get_words())` y llama a `d2.add_word("mundo")`, *muta silenciosamente el documento original `d`* y resulta difícil saber cuándo se liberará la lista.
- En *Rust*, el sistema de tipos hace explícitos los punteros y sus permisos:

```rust
type Documento = Vec<String>;

fn nuevo_documento(palabras: Vec<String>) -> Documento { palabras }
fn anadir_palabra(doc: &mut Documento, palabra: String) { doc.push(palabra); }
fn leer_palabras(doc: &Documento) -> &[String] { doc.as_slice() }
```

Aquí queda completamente claro quién posee el vector (`Documento`), quién puede mutarlo (`&mut Documento`), y que `leer_palabras` solo concede acceso de lectura (`&[String]`), impidiendo fugas de mutación accidental y garantizando liberación determinista sin pausas de *garbage collection*.

#quiz(titulo: "Autoevaluación · Capítulo 4")[
  + ¿Compila este código? Explica tu respuesta usando permisos `R / W / O`.
    ```rust
    let mut s = String::from("hola");
    let r1 = &s;
    let r2 = &s;
    println!("{r1} y {r2}");
    let r3 = &mut s;
    r3.push_str("!");
    println!("{r3}");
    ```
  + Si tenemos `let mut x = 10; let mut r = &x;`, ¿cuál de estas dos líneas falla y por qué?
    (a) `r = &20;`   (b) `*r += 1;`
  + ¿Por qué `let s = String::from("hola"); let slice = &s[0..2];` impide ejecutar `s.clear()` antes de usar `slice`?
]
