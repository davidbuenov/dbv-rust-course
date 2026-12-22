#import "/comun/bloques.typ": *
#show: base

#capitulo("conceptos-comunes", "Conceptos comunes", numero: 3)

Variables, tipos, funciones y control de flujo: lo que tiene cualquier lenguaje. Como ya programas en otros, este capítulo se centra en lo que Rust hace _distinto_: casi todo es inmutable por defecto, no hay conversiones implícitas entre números, y casi todo lo que parece una sentencia es una expresión que devuelve un valor.

#atribucion("rust-book", "capítulo 3, «Common Programming Concepts»")

== Variables y mutabilidad

Una variable declarada con `let` no se puede modificar. Para poder hacerlo se declara con `let mut`:

#codigo("cc-c1", ejecutable: true, ```rust
fn main() {
    let x = 5;
    println!("x vale {x}");

    let mut contador = 0;
    contador += 1;
    contador += 1;
    println!("contador vale {contador}");
}
```)

Intentar asignar de nuevo a `x` es un error de compilación, no de ejecución. Es el valor por defecto adecuado: lo que no cambia no puede romperse por sorpresa, y el compilador te avisa si algo que creías fijo se modifica.

Las *constantes* son otra cosa: se declaran con `const`, siempre llevan el tipo escrito, no pueden ser `mut` y su valor tiene que conocerse al compilar:

```rust
const SEGUNDOS_POR_HORA: u32 = 60 * 60;
```

=== Sombreado (_shadowing_)

Puedes declarar otra variable con el mismo nombre. La nueva _sombrea_ a la anterior hasta que termina su bloque:

#codigo("cc-c2", ejecutable: true, ```rust
fn main() {
    let x = 5;
    let x = x + 1;

    {
        let x = x * 2;
        println!("En el bloque interior, x vale {x}");
    }

    println!("En el exterior, x vale {x}");

    let espacios = "   ";
    let espacios = espacios.len();
    println!("Hay {espacios} espacios");
}
```)

Se parece a la mutabilidad, pero no lo es: cada `let` crea una variable nueva, así que puede cambiar de _tipo_ (arriba, de texto a número), cosa que `mut` no permite.

#reto("cc-r1", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
fn main() {
    let x = 5;
    let x = x + 1;
    let y = {
        let x = x * 2;
        x + 1
    };
    println!("{x} {y}");
}
```,
  respuesta: (imprime: "6 13"),
  explicacion: "El `x` exterior vale 6. Dentro del bloque hay otro `x` que vale 12, y el bloque devuelve su última expresión, 12 + 1 = 13, que se guarda en `y`. Al salir del bloque, el `x` interior desaparece y sigue valiendo 6.",
  pistas: ("Un bloque entre llaves también es una expresión: vale lo que valga su última línea, sin punto y coma.",))

#reto("cc-r2", "senalar", "Este programa no compila. ¿En qué línea está el error? Escribe solo el número.",
  codigo: ```rust
fn main() {
    let contador = 0;
    println!("{contador}");
    contador = 1;
    println!("{contador}");
}
```,
  respuesta: (linea: 4),
  explicacion: "`contador` es inmutable, y la línea 4 intenta asignarle otro valor (error E0384). Si la declaras `let mut contador`, compila.",
  pistas: ("Busca la línea que _cambia_ una variable.",))

#reto("cc-r3", "predecir", "¿Compila este programa?",
  codigo: ```rust
fn main() {
    let mut espacios = "   ";
    espacios = espacios.len();
}
```,
  respuesta: (compila: false),
  explicacion: "`mut` permite cambiar el valor, pero no el tipo: `espacios` es un `&str` y `len()` devuelve un `usize`. Para cambiar de tipo hace falta el sombreado: `let espacios = espacios.len();`.",
  pistas: ("Compara con el último ejemplo de la sección anterior.",))

== Tipos de datos

Rust es de tipado estático: el compilador conoce el tipo de todo en tiempo de compilación. Casi siempre lo _infiere_, pero cuando hay varias posibilidades hay que escribirlo (por ejemplo, en `parse`, como viste en el capítulo anterior).

=== Escalares

#table(
  columns: (auto, 1fr),
  table.header([Tipo], [Detalle]),
  [Enteros con signo], [`i8`, `i16`, `i32`, `i64`, `i128` e `isize` (del tamaño de un puntero). Por defecto, `i32`.],
  [Enteros sin signo], [`u8`, `u16`, `u32`, `u64`, `u128` y `usize`. Los índices y las longitudes son `usize`.],
  [Coma flotante], [`f32` y `f64`. Por defecto, `f64`.],
  [Booleano], [`bool`: `true` o `false`.],
  [Carácter], [`char`: un valor escalar Unicode de 4 bytes, entre comillas simples (`'a'`, `'ñ'`, `'🦀'`).],
)

No hay conversiones numéricas implícitas: sumar un `i32` y un `i64` no compila. Se convierte a mano con `as` o con `From`/`try_from`.

*El desbordamiento* merece cuidado. Un `u8` solo llega a 255. En una compilación de depuración, pasarse hace que el programa se detenga (`panic`); con `--release`, el valor da la vuelta sin avisar. Si lo que necesitas es decidir qué ocurre, los tipos tienen métodos explícitos:

#codigo("cc-c3", ejecutable: true, ```rust
fn main() {
    let a: u8 = 250;
    println!("{:?}", a.checked_add(5));
    println!("{:?}", a.checked_add(10));
    println!("{}", a.wrapping_add(10));
    println!("{}", a.saturating_add(10));
    println!("{}", 7 / 2);
    println!("{}", 7.0 / 2.0);
    println!("{}", -7 % 3);
}
```)

`checked_add` devuelve un `Option` (`None` si desborda), `wrapping_add` da la vuelta y `saturating_add` se queda en el máximo. La división de enteros trunca, y el resto conserva el signo del dividendo.

#reto("cc-r4", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
fn main() {
    println!("{}", 7 / 2 * 2);
}
```,
  respuesta: (imprime: "6"),
  explicacion: "La división y la multiplicación se evalúan de izquierda a derecha: 7 / 2 es 3 (división entera) y 3 * 2 es 6, no 7.",
  pistas: ("Las dos operandos son enteros: no hay decimales.",))

#reto("cc-r5", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
fn main() {
    let a: u8 = 250;
    println!("{:?}", a.checked_add(10));
}
```,
  respuesta: (imprime: "None"),
  explicacion: "250 + 10 = 260 no cabe en un `u8` (máximo 255), así que `checked_add` devuelve `None` en lugar de desbordar.",
  pistas: ("¿Cuál es el mayor valor de un `u8`?",))

=== Compuestos: tuplas y arrays

Una *tupla* agrupa valores de tipos distintos y tiene tamaño fijo. Un *array* agrupa valores del mismo tipo, también de tamaño fijo y guardado en la pila (para uno que crece existe `Vec`, en el capítulo 9):

#codigo("cc-c4", ejecutable: true, ```rust
fn main() {
    let persona: (&str, u32, bool) = ("Ana", 30, true);
    let (nombre, edad, _) = persona;
    println!("{nombre} tiene {edad} años; la tupla tiene {} como primer campo", persona.0);

    let notas = [7, 9, 5, 10];
    println!("Primera nota: {}", notas[0]);
    println!("Hay {} notas", notas.len());
    println!("La décima, de forma segura: {:?}", notas.get(9));
}
```)

Una tupla se accede por posición (`persona.0`) o se _desestructura_ en variables. Un array se indexa con corchetes, y Rust comprueba el índice al ejecutar: `notas[9]` pararía el programa en lugar de leer memoria ajena, que es justo lo que no pasa en C. Si el índice puede ser inválido, `get` devuelve un `Option`.

#dialogo(
  ("baby", "contento", [En Python `7 / 2` da 3.5. En Rust también, digo yo; no será tan antiguo como tú.]),
  ("rust", [Con enteros da 3, como en Java o en C. Y si mezclas un `i32` con un `f64`, ni siquiera compila.]),
  ("baby", "susto", [¿¡Y no lo convierte él solito!?]),
  ("rust", "contento", [Ni una conversión por sorpresa: si quieres decimales, lo escribes con `as f64`. A mi edad, las sorpresas solo traen óxido.]),
)

#comparacion("cc-k1", "Mezclar enteros y decimales", ```rust
fn main() {
    let a: i32 = 7;
    let b: f64 = 2.0;
    // let c = a / b; // no compila: i32 entre f64
    let c = a as f64 / b;
    println!("{c}");
    println!("{}", 7 / 2);
}
```,
  salida: "3.5\n3\n",
  python: (```python
a = 7
b = 2.0
print(a / b)
print(7 / 2)
```, "3.5\n3.5\n"),
  javascript: (```javascript
const a = 7;
const b = 2.0;
console.log(a / b);
console.log(7 / 2);
```, "3.5\n3.5\n"),
  csharp: (```csharp
int a = 7;
double b = 2.0;
Console.WriteLine(a / b);
Console.WriteLine(7 / 2);
```, "3.5\n3\n"),
  java: (```java
public class Main {
    public static void main(String[] args) {
        int a = 7;
        double b = 2.0;
        System.out.println(a / b);
        System.out.println(7 / 2);
    }
}
```, "3.5\n3\n"),
  cpp: (```cpp
#include <iostream>

int main() {
    int a = 7;
    double b = 2.0;
    std::cout << a / b << "\n" << 7 / 2 << "\n";
}
```, "3.5\n3\n"),
  trampa: "Rust no convierte números por ti: `a / b` con un `i32` y un `f64` no compila hasta que escribes `as f64`. Y `7 / 2` entre enteros da 3, como en Java, C# o C++, pero no como en Python o JavaScript, donde da 3.5.")

== Funciones

Las funciones se declaran con `fn`, nombres en `snake_case`, y el tipo de cada parámetro es obligatorio. El tipo de retorno va tras `->`:

#codigo("cc-c5", ejecutable: true, ```rust
fn cuadrado(x: i32) -> i32 {
    x * x
}

fn saluda(nombre: &str) {
    println!("Hola, {nombre}");
}

fn main() {
    saluda("Rust");
    println!("{}", cuadrado(7));
}
```)

La clave está en `x * x` _sin_ punto y coma. En Rust, una *sentencia* hace algo y no devuelve nada (`let y = 6;`), y una *expresión* se evalúa a un valor. El cuerpo de una función devuelve la última expresión, así que no hace falta `return`: ponerle `;` la convertiría en una sentencia y la función devolvería `()`, el tipo «vacío».

#reto("cc-r6", "arreglar", "Esta función no compila: arréglala para que devuelva el doble de `x`.")

#ejercicio("cc-e1", "De Celsius a Fahrenheit",
  enunciado: "Completa `celsius_a_fahrenheit`. La fórmula es `F = C × 9 / 5 + 32`. Por ejemplo, 100 °C son 212 °F y −40 °C son −40 °F.",
  pistas: ("Los dos números son `f64`: escribe los literales con decimales (`9.0`, `5.0`).", "La última expresión de la función es el resultado: sin punto y coma."))

== Comentarios

Se escriben con `//` hasta el final de la línea. Los comentarios de documentación usan `///` (sobre el elemento que documentan) y los genera `cargo doc`. Para varias líneas se repite `//`: no hay un comentario de bloque que se use en la práctica.

== Control de flujo

=== `if` es una expresión

La condición tiene que ser un `bool`: Rust no trata el 0 ni un texto vacío como falso. Y como `if` es una expresión, puede dar valor a una variable, siempre que todas las ramas devuelvan el mismo tipo:

#codigo("cc-c6", ejecutable: true, ```rust
fn main() {
    let numero = 7;

    if numero % 2 == 0 {
        println!("{numero} es par");
    } else if numero % 3 == 0 {
        println!("{numero} es múltiplo de 3");
    } else {
        println!("{numero} no es par ni múltiplo de 3");
    }

    let tipo = if numero > 5 { "grande" } else { "pequeño" };
    println!("Es {tipo}");
}
```)

=== Bucles

Hay tres: `loop` (infinito, hasta un `break`), `while` (mientras se cumple una condición) y `for` (recorrer una colección o un rango). `loop` incluso puede devolver un valor con `break`:

#codigo("cc-c7", ejecutable: true, ```rust
fn main() {
    let mut intentos = 0;
    let resultado = loop {
        intentos += 1;
        if intentos == 4 {
            break intentos * 10;
        }
    };
    println!("loop devolvió {resultado}");

    let mut cuenta = 3;
    while cuenta > 0 {
        println!("{cuenta}...");
        cuenta -= 1;
    }

    for n in 1..=3 {
        println!("for: {n}");
    }
    for n in (1..4).rev() {
        println!("al revés: {n}");
    }
}
```)

`1..=3` es un rango que incluye el final (`1..3` no lo incluye). Prefiere `for` a `while` cuando recorras algo: es más corto y no se puede salir del rango por un descuido.

#reto("cc-r7", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
fn main() {
    let mut i = 0;
    let resultado = loop {
        i += 3;
        if i > 10 {
            break i * 2;
        }
    };
    println!("{resultado}");
}
```,
  respuesta: (imprime: "24"),
  explicacion: "`i` va tomando los valores 3, 6, 9 y 12. Al llegar a 12 se cumple `i > 10` y `break i * 2` devuelve 24, que es el valor de toda la expresión `loop`.",
  pistas: ("Anota el valor de `i` en cada vuelta.",))

#ejercicio("cc-e2", "El enésimo número de Fibonacci",
  enunciado: "Completa `fibonacci` para que devuelva el término `n` de la sucesión (0, 1, 1, 2, 3, 5, 8…), empezando en `fibonacci(0) == 0`. Hazlo con un bucle, sin recursión.",
  pistas: ("Guarda los dos últimos términos en dos variables `mut`.", "En cada vuelta: calcula la suma y desplaza las dos variables. Repite `n` veces."))

#ejercicio("cc-e3", "¿Año bisiesto?",
  enunciado: "Completa `es_bisiesto`. Un año es bisiesto si es divisible entre 4, salvo los divisibles entre 100 que no lo sean también entre 400. Por ejemplo, 2024 y 2000 lo son; 1900 y 2023, no.",
  pistas: ("El operador resto es `%`. Un año es divisible entre `d` si `anio % d == 0`.", "Se puede escribir en una sola expresión booleana con `&&` y `||`."))

#reto("cc-r8", "explicar", "Explica con tus palabras la diferencia entre declarar una variable `mut` y sombrearla con otro `let`. ¿En qué caso solo sirve una de las dos?",
  explicacion: "`mut` cambia el valor de la _misma_ variable, y el tipo no puede cambiar. El sombreado crea una variable _nueva_ con el mismo nombre (la anterior queda oculta), así que puede tener otro tipo y la variable resultante vuelve a ser inmutable si no la declaras `mut`. Solo sirve el sombreado para transformar un valor cambiando su tipo (texto a número); solo sirve `mut` cuando varias vueltas de un bucle tienen que ir actualizando el mismo valor.")

El capítulo 4 trata lo que de verdad distingue a Rust: quién es el dueño de cada valor y qué ocurre cuando lo pasas de una variable a otra.
