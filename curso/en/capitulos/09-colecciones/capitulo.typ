#import "/comun/bloques.typ": *
#show: base

#capitulo("colecciones", "Common collections", numero: 9)

The standard library types that store several values on the heap: the vector (`Vec<T>`), the string (`String`) and the map (`HashMap<K, V>`). Their size can grow while the program runs, and that is why ownership matters again.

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

Accessing with `v[i]` stops the program with a `panic` if `i` is out of range; `v.get(i)` returns an `Option`. It is the decision that chapter 5 asks you to review.

#reto("co-r1", "predecir", "Does this program compile?",
  codigo: ```rust
fn main() {
    let mut v = vec![1, 2, 3];
    let primero = &v[0];
    v.push(4);
    println!("{primero}");
}
```,
  respuesta: (compila: false),
  explicacion: "`primero` is a borrow of an element of the vector. `push` may allocate new memory and move all the elements, leaving `primero` pointing to something freed. The borrow checker prevents it: you cannot have a live borrow and mutate at the same time.",
  pistas: ("Think about what happens if `push` needs more space.",))

#reto("co-r2", "predecir", "What does this program print?",
  codigo: ```rust
fn main() {
    let v = vec![3, 1, 2];
    let suma: i32 = v.iter().sum();
    let max = v.iter().max().unwrap();
    println!("{} {}", suma, max);
}
```,
  respuesta: (imprime: "6 3"),
  explicacion: "The sum is 3 + 1 + 2 = 6 and the maximum is 3. `max()` returns an `Option` because an empty vector has no maximum; here the `unwrap` is safe because the vector is not empty, but it is worth saying so in a comment.")

== `String` and UTF-8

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

Strings are UTF-8: `len()` counts _bytes_, not characters, and an `ó` takes two. That is why `s[0]` does not exist: the first byte, the first character, the first visible letter? Rust forces you to choose (`chars()`, `bytes()`, or a byte range that has to fall on a character boundary).

#reto("co-r3", "senalar", "This program does not compile. On which line is the error? Write only the number.",
  codigo: ```rust
fn main() {
    let s = String::from("hola");
    let c = s[0];
    println!("{c}");
}
```,
  respuesta: (linea: 3),
  explicacion: "A `String` cannot be indexed with an integer because in UTF-8 it is not clear what “position 0” would be. Use `s.chars().next()` for the first character.",
  pistas: ("What does “element 0” of a UTF-8 text mean?",))

#dialogo(
  ("baby", "susto", [`"año".len()` says 4! It has three letters! Rust cannot count!]),
  ("rust", "contento", [It counts bytes, which is what it takes up. The "ñ" is two of them in UTF-8.]),
  ("baby", "duda", [And if I want the letters?]),
  ("rust", [`chars().count()`. And that is why `s[0]` does not compile: a single byte is not always a letter, and Rust would rather not lie to you.]),
)

#comparacion("co-k1", "The length of a string", ```rust
fn main() {
    let s = "año";
    println!("{}", s.len());
    println!("{}", s.chars().count());
}
```,
  salida: "4\n3\n",
  python: (```python
s = "año"
print(len(s))
print(len(s.encode("utf-8")))
```, "3\n4\n"),
  javascript: (```javascript
const s = "año";
console.log(s.length);
console.log(new TextEncoder().encode(s).length);
```, "3\n4\n"),
  csharp: (```csharp
var s = "año";
Console.WriteLine(s.Length);
Console.WriteLine(System.Text.Encoding.UTF8.GetByteCount(s));
```, "3\n4\n"),
  java: (```java
import java.nio.charset.StandardCharsets;

public class Main {
    public static void main(String[] args) {
        String s = "año";
        System.out.println(s.length());
        System.out.println(s.getBytes(StandardCharsets.UTF_8).length);
    }
}
```, "3\n4\n"),
  cpp: (```cpp
#include <iostream>
#include <string>

int main() {
    std::string s = "a\xc3\xb1o"; // "año" in UTF-8
    std::cout << s.size() << "\n";
}
```, "4\n"),
  trampa: "In Rust, `len()` counts UTF-8 bytes, not letters: \"año\" takes 4. To count characters, `chars().count()`. Python counts code points; JavaScript, Java and C#, UTF-16 units; C++, like Rust, bytes. That is why `s[0]` does not compile in Rust: a byte is not always a letter.")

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

`entry(...).or_insert(...)` inserts only if the key does not exist and returns a mutable reference to the value: it is the idiomatic way to count. The order of a `HashMap` is not defined; that is why we sort before printing.

#reto("co-r4", "arreglar", "`contar_a` walks the text with indices and fails with letters that have accents. Change it so that it counts the `'a'` characters without indexing the `String`.")

#reto("co-r5", "explicar", "An AI hands you a program that does `v[i]` and `map[&clave]` in several places with data coming from outside. What would you change and why?",
  explicacion: "Both accesses `panic` if the index or key does not exist. With external data you have to use `get` (which returns an `Option`) and decide what to do about the absence. This is the clippy `indexing_slicing` case we saw in chapter 5.")

#ejercicio("co-e1", "Statistics of a vector",
  enunciado: "Complete `media(&[f64]) -> Option<f64>`: `None` if the list is empty.",
  pistas: ("Check `is_empty()` before dividing.",))

#ejercicio("co-e2", "Word frequency",
  enunciado: "Complete `frecuencias(&str) -> HashMap<String, u32>` that counts how many times each word appears (in lowercase).",
  pistas: ("`to_lowercase()` and `entry(...).or_insert(0)`.",))

#ejercicio("co-e3", "No duplicates",
  enunciado: "Complete `sin_repetidos(&[i32]) -> Vec<i32>`: the numbers without repeats, in the order in which they first appeared.",
  pistas: ("A `HashSet` tells you whether you have already seen a number.", "`insert` returns `true` if it was new."))
