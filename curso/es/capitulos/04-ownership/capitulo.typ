#import "/comun/bloques.typ": *
#show: base

#capitulo("ownership", "Entender el ownership", numero: 4)

El *ownership* (propiedad) es la idea más distintiva de Rust: es lo que le permite liberar la memoria sin que lo haga el programador a mano (como en C) y sin un recolector de basura en ejecución (como en Java, Go o Python). Las reglas se comprueban al compilar. Si compila, no hay accesos a memoria ya liberada ni dobles liberaciones; y no cuesta nada en ejecución.

#atribucion("rust-book", "capítulo 4, «Understanding Ownership»")
#atribucion("brown", "el modelo de permisos R / W / O y su forma de explicar los préstamos")

== La pila y el montón

Ya conoces ambas zonas de otros lenguajes. La *pila* guarda valores de tamaño conocido, y entrar y salir de una función es solo mover un puntero. El *montón* guarda datos cuyo tamaño se decide en ejecución (un `String` que crece, un `Vec`): pedir sitio cuesta más, y se accede a él mediante un puntero guardado en la pila.

La pregunta que responde Rust es: ¿quién libera ese trozo del montón, y cuándo? La respuesta son tres reglas.

== Las tres reglas

+ Cada valor tiene una única variable que es su *dueña*.
+ Solo puede haber un dueño a la vez.
+ Cuando el dueño sale de su ámbito, el valor se libera (Rust llama automáticamente a `drop`).

#codigo("ow-c1", ejecutable: true, ```rust
fn main() {
    {
        let s = String::from("hola"); // s es la dueña
        println!("{s}");
    } // aquí termina el ámbito de s: se libera la memoria
    println!("Fuera del bloque, el String ya no existe");
}
```)

== Mover, copiar y clonar

Asignar un valor del montón a otra variable no copia los datos: _traspasa la propiedad_. Mira qué ocurre en memoria, paso a paso:

#diagrama("ow-d1", "Mover un String",
  (
    (leyenda: "Tras let s1 = String::from(\"hola\"), s1 está en la pila y guarda un puntero al texto «hola», que vive en el montón.",
     stack: (("s1", "ptr", "nueva"),), heap: (("0x1", "hola"),)),
    (leyenda: "Tras let s2 = s1, la propiedad pasa a s2. s1 queda marcada como movida y ya no se puede usar; el texto en el montón no se ha copiado.",
     stack: (("s1", "—", "movida"), ("s2", "ptr", "nueva")), heap: (("0x1", "hola"),)),
    (leyenda: "Al terminar el ámbito solo s2 libera el texto. Con un único dueño no hay doble liberación.",
     stack: (), heap: ()),
  ))

Por eso esto no compila: lo que se usa después ya no pertenece a `s1`.

#reto("ow-r1", "predecir", "¿Compila este programa?",
  codigo: ```rust
fn main() {
    let s1 = String::from("hola");
    let s2 = s1;
    println!("{s1} {s2}");
}
```,
  respuesta: (compila: false),
  explicacion: "`let s2 = s1` _mueve_ el `String`: `s1` deja de ser válida. Usarla en el `println!` es un error de compilación (E0382, «borrow of moved value»).",
  pistas: ("¿Quién es el dueño del texto después de la segunda línea?",))

Los enteros y otros tipos simples no se mueven, se *copian*: son pequeños, viven enteros en la pila y copiarlos es barato. Se dice que implementan el rasgo `Copy`. Es el caso de los enteros, los flotantes, los booleanos, los `char` y las tuplas formadas solo por tipos `Copy`.

#reto("ow-r2", "predecir", "¿Compila este programa?",
  codigo: ```rust
fn main() {
    let x = 5;
    let y = x;
    println!("{x} {y}");
}
```,
  respuesta: (compila: true),
  explicacion: "Un `i32` implementa `Copy`: `let y = x` hace una copia y `x` sigue siendo válida. La diferencia con el `String` es que aquel tiene datos en el montón de los que alguien tiene que ser dueño.",
  pistas: ("Compara con el reto anterior: ¿cambia el tipo?",))

Si de verdad quieres dos copias independientes de un valor del montón, la pides tú: es `clone`, y como puede costar mucho, se escribe a la vista.

#diagrama("ow-d2", "Clonar un String",
  (
    (leyenda: "Tras let s1 = String::from(\"hola\"), s1 apunta al texto «hola» del montón.",
     stack: (("s1", "ptr", "nueva"),), heap: (("0x1", "hola"),)),
    (leyenda: "Tras let s2 = s1.clone() hay dos textos «hola» distintos en el montón: s1 apunta a uno y s2 al otro. Las dos variables son válidas.",
     stack: (("s1", "ptr"), ("s2", "ptr", "nueva")), heap: (("0x1", "hola"), ("0x2", "hola", "copia"))),
  ))

#codigo("ow-c2", ejecutable: true, ```rust
fn main() {
    let a = String::from("hola");
    let b = a.clone();
    println!("a = {a}, b = {b}");
}
```)

#dialogo(
  ("baby", "contento", [En Python hago `w = v` y ya tengo dos listas. Facilísimo.]),
  ("rust", [No: tienes _dos nombres para la misma lista_; tocas una y cambia la otra. Aquí la lista tiene un solo dueño, y al asignarla se la das a `w`.]),
  ("baby", "susto", [¿Y `v`?]),
  ("rust", "serio", [`v` ya no vale. Si quieres dos listas, pide una copia con `clone()`. Que se vea lo que cuesta.]),
  ("baby", "serio", [Eso lo sabía, ¿eh? Lo preguntaba por el alumno.]),
)

#comparacion("ow-k1", "Asignar una lista a otra variable", ```rust
fn main() {
    let v = vec![1, 2, 3];
    let w = v;
    println!("{:?} {:?}", v, w);
}
```,
  compila: false,
  python: (```python
v = [1, 2, 3]
w = v
w.append(4)
print(v)
```, "[1, 2, 3, 4]\n"),
  javascript: (```javascript
const v = [1, 2, 3];
const w = v;
w.push(4);
console.log(v);
```, "[ 1, 2, 3, 4 ]\n"),
  csharp: (```csharp
var v = new List<int> { 1, 2, 3 };
var w = v;
w.Add(4);
Console.WriteLine(string.Join(", ", v));
```, "1, 2, 3, 4\n"),
  java: (```java
import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> v = new ArrayList<>(List.of(1, 2, 3));
        List<Integer> w = v;
        w.add(4);
        System.out.println(v);
    }
}
```, "[1, 2, 3, 4]\n"),
  cpp: (```cpp
#include <iostream>
#include <vector>

int main() {
    std::vector<int> v{1, 2, 3};
    auto w = v;
    w.push_back(4);
    std::cout << v.size() << " " << w.size() << "\n";
}
```, "3 4\n"),
  trampa: "En Python, JavaScript, C# y Java, `w = v` da otro nombre a la _misma_ lista; en C++ la copia entera. Rust no hace ninguna de las dos: _mueve_ la lista a `w`, y `v` deja de valer (error E0382). Si quieres una copia, `v.clone()`.")

== Ownership y funciones

Pasar un valor a una función funciona como una asignación: mueve o copia. Después de llamar a `consumir(nombre)`, la función es la dueña, y libera el valor cuando termina.

#reto("ow-r3", "senalar", "Este programa no compila. ¿En qué línea está el error? Escribe solo el número.",
  codigo: ```rust
fn consumir(s: String) {
    println!("{s}");
}

fn main() {
    let nombre = String::from("Ana");
    consumir(nombre);
    println!("{nombre}");
}
```,
  respuesta: (linea: 8),
  explicacion: "`consumir(nombre)` mueve el `String` a la función, que lo libera al terminar. La línea 8 intenta usar `nombre`, que ya no es de `main`.",
  pistas: ("Busca la línea que usa algo que ya se entregó.",))

Devolver el valor es una forma de devolver la propiedad, pero hacerlo en cada llamada es incómodo. Lo habitual es *prestar*.

== Referencias y préstamo

Una *referencia* (`&T`) permite usar un valor sin ser su dueña. Crearla se llama _tomar prestado_ (_borrow_), y el valor sigue perteneciendo a su dueño:

#codigo("ow-c3", ejecutable: true, ```rust
fn longitud(texto: &String) -> usize {
    texto.len()
}

fn main() {
    let nombre = String::from("Ana");
    let n = longitud(&nombre);
    println!("«{nombre}» tiene {n} caracteres");
}
```)

Las referencias son inmutables por defecto. Para modificar lo prestado hay que pedir una referencia mutable, `&mut T`, y el dueño tiene que ser `mut`:

#codigo("ow-c4", ejecutable: true, ```rust
fn saluda(texto: &mut String) {
    texto.push_str(", mundo");
}

fn main() {
    let mut mensaje = String::from("hola");
    saluda(&mut mensaje);
    println!("{mensaje}");
}
```)

Hay una restricción, y es lo que hace de Rust un lenguaje seguro: en un momento dado puedes tener *o bien* cualquier número de referencias inmutables, *o bien* una sola mutable; nunca las dos cosas. Es la regla _«o varios lectores, o un escritor»_. Impide en tiempo de compilación las carreras de datos.

#reto("ow-r4", "predecir", "¿Compila este programa?",
  codigo: ```rust
fn main() {
    let mut s = String::from("hola");
    let a = &mut s;
    let b = &mut s;
    a.push('!');
    b.push('?');
}
```,
  respuesta: (compila: false),
  explicacion: "Dos referencias mutables vivas a la vez sobre `s`: error E0499. `a` todavía se usa en la línea 5, cuando `b` ya existe.",
  pistas: ("¿Hasta qué línea sigue viva `a`?",))

=== Los permisos que ve el compilador

Para razonar _por qué_ el compilador acepta o rechaza algo conviene pensar en tres permisos que cada variable y cada lugar tiene sobre su valor: *R* (leer), *W* (escribir) y *O* (poseer: mover o liberar). Una variable `let` normal tiene `R` y `O`; con `let mut`, también `W`. Lo importante es que *prestar quita permisos temporalmente, y se recuperan en cuanto la referencia deja de usarse*:

#diagrama("ow-d3", "Permisos al prestar un vector",
  (
    (leyenda: "Tras let mut v = vec![1, 2, 3]: v es la dueña y tiene los tres permisos, R W O.",
     stack: (("v", "R W O"),), heap: (("0x1", "1, 2, 3"),)),
    (leyenda: "Tras let primero = &v[0]: v pierde W y O mientras primero esté en uso y solo conserva R; la referencia primero puede leer.",
     stack: (("v", "R", "prestada"), ("primero", "R")), heap: (("0x1", "1, 2, 3"),)),
    (leyenda: "Tras la última vez que se usa primero, el préstamo termina y v recupera R W O: ya puede hacer v.push(4).",
     stack: (("v", "R W O", "recuperados"),), heap: (("0x1", "1, 2, 3"),)),
  ),
  columnas: ("Variables y permisos", "Valores en el montón"), vacios: ("(ninguna)", "(nada)"))

El compilador mira _hasta dónde se usa_ cada referencia, no hasta dónde llega el bloque. A esto se le llama _non-lexical lifetimes_ (NLL), y es la razón de que muchos programas que parecen peligrosos compilen.

#reto("ow-r5", "predecir", "¿Compila este programa?",
  codigo: ```rust
fn main() {
    let mut v = vec![1, 2, 3];
    let primero = &v[0];
    println!("{primero}");
    v.push(4);
}
```,
  respuesta: (compila: true),
  explicacion: "`primero` se usa por última vez en el `println!`. Después, el préstamo termina y `v` recupera su permiso de escritura, así que `v.push(4)` es válido. Si el `println!` estuviera _después_ del `push`, no compilaría: es el ejemplo del diagrama.",
  pistas: ("¿En qué línea se usa `primero` por última vez?",))

=== Referencias colgantes

Si una referencia pudiera sobrevivir al valor al que apunta, apuntaría a memoria liberada: una referencia colgante. Rust no lo permite:

#reto("ow-r6", "senalar", "Este programa no compila. ¿En qué línea está el error? Escribe solo el número.",
  codigo: ```rust
fn main() {
    let r;
    {
        let x = 5;
        r = &x;
    }
    println!("{r}");
}
```,
  respuesta: (linea: 5),
  explicacion: "`x` termina en la línea 6 y `r` se usa después, en la 7. El compilador lo señala donde se toma la referencia, en la línea 5: «`x` does not live long enough» (E0597).",
  pistas: ("El error se marca donde se crea la referencia, no donde se usa después.",))

== Rebanadas (_slices_)

Una *rebanada* es una referencia a un tramo contiguo de una colección: `&str` para texto y `&[T]` para listas. No es dueña de nada, solo mira.

#codigo("ow-c5", ejecutable: true, ```rust
fn main() {
    let frase = String::from("hola mundo");
    let hola = &frase[0..4];
    let mundo = &frase[5..];
    println!("{hola}|{mundo}");

    let numeros = [10, 20, 30, 40];
    let medio = &numeros[1..3];
    println!("{:?}", medio);
}
```)

Un `&str` es, precisamente, una rebanada de texto, y por eso los literales como `"hola"` son de tipo `&str`. Al escribir funciones conviene aceptar `&str` en lugar de `&String`: acepta las dos cosas.

#reto("ow-r7", "arreglar", "La función `longitud` toma el texto por valor y lo consume. Los tests quieren prestarlo: arréglala.")

#ejercicio("ow-e1", "La primera palabra",
  enunciado: "Completa `primera_palabra` para que devuelva una rebanada con la primera palabra de un texto (hasta el primer espacio, o todo el texto si no hay ninguno). La rebanada es un préstamo del texto de entrada: no se crea ningún `String` nuevo.",
  pistas: ("Recorre `s.as_bytes()` con `enumerate()` y busca el byte `b' '`.", "Al encontrar el espacio en la posición `i`, devuelve `&s[..i]`; si no, devuelve `&s[..]`."))

#ejercicio("ow-e2", "Añadir un sufijo",
  enunciado: "Completa `anadir_sufijo` para que añada `sufijo` al final del texto que se le presta de forma mutable. No devuelve nada: modifica el original.",
  pistas: ("`String` tiene un método `push_str` que añade un `&str`.", "El parámetro es `&mut String`: no hace falta `*` para llamar al método."))

#ejercicio("ow-e3", "Tomar y devolver",
  enunciado: "Completa `agregar`: recibe un vector (se lo entregan, es suyo), le añade un elemento al final y lo devuelve.",
  pistas: ("Para modificar un parámetro que posees, declara el parámetro como `mut v`.", "`v.push(x)` y, después, `v` como última expresión."))

#reto("ow-r8", "explicar", "Explica con tus palabras cómo consigue Rust liberar la memoria sin que el programador lo haga a mano y sin recolector de basura. ¿Qué ocurre si olvidas prestar y entregas el valor?",
  explicacion: "El compilador sabe en cada punto quién es el dueño de cada valor (solo hay uno) y dónde termina su ámbito, así que inserta él mismo la liberación (`drop`) en ese punto: no hace falta recolector ni `free`. Si entregas un valor (lo mueves) a una función o a otra variable, el dueño anterior deja de poder usarlo, y el compilador lo rechaza si lo intentas: por eso se presta con `&`/`&mut` cuando solo quieres usarlo un rato.")

Con el ownership tienes la base para el resto del lenguaje: las estructuras (`struct`), las enumeraciones y las colecciones guardan datos, y las mismas tres reglas dicen quién es su dueño y qué ocurre al pasarlas de mano en mano.
