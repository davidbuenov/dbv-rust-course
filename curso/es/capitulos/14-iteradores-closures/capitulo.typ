#import "/comun/bloques.typ": *
#show: base

#capitulo("iteradores", "Closures e iteradores", numero: 14)

Dos ideas funcionales que Rust incorpora sin sacrificar velocidad. Una _closure_ es una función anónima que puede capturar variables de su entorno. Un _iterador_ produce valores uno a uno y se encadena con adaptadores (`map`, `filter`…), que el compilador suele convertir en un bucle tan rápido como el escrito a mano.

#atribucion("rust-book", "capítulo 13, «Functional Language Features: Iterators and Closures»")

== Closures

#codigo("it-c1", ejecutable: true, ```rust
fn main() {
    let iva = 0.21;
    let con_iva = |precio: f64| precio * (1.0 + iva);

    println!("{:.2}", con_iva(100.0));

    let mut contador = 0;
    let mut incrementar = || {
        contador += 1;
        contador
    };
    incrementar();
    incrementar();
    println!("{contador}");
}
```)

Una closure captura lo que necesita de la forma menos exigente posible: por referencia, por referencia mutable o por valor. Ese modo decide si implementa `Fn`, `FnMut` o `FnOnce`. Con `move` fuerzas la captura por valor (imprescindible al pasar closures a otro hilo).

#reto("it-r1", "predecir", "¿Compila este programa?",
  codigo: ```rust
fn main() {
    let texto = String::from("hola");
    let consumir = move || println!("{texto}");
    consumir();
    println!("{texto}");
}
```,
  respuesta: (compila: false),
  explicacion: "`move` lleva `texto` dentro de la closure. Después, `main` ya no es dueño y el último `println!` usa un valor movido. Si solo quisieras leerlo, quita `move` y la closure lo tomará prestado.",
  pistas: ("¿Quién es dueño de `texto` tras el `move`?",))

== Iteradores

#codigo("it-c2", ejecutable: true, ```rust
fn main() {
    let numeros = vec![1, 2, 3, 4, 5, 6];

    let pares_al_cuadrado: Vec<i32> = numeros
        .iter()
        .filter(|n| *n % 2 == 0)
        .map(|n| n * n)
        .collect();

    let suma: i32 = numeros.iter().sum();
    let primero_grande = numeros.iter().find(|n| **n > 4);

    println!("{pares_al_cuadrado:?} {suma} {primero_grande:?}");
}
```)

Los adaptadores son _perezosos_: `filter` y `map` no hacen nada hasta que un _consumidor_ (`collect`, `sum`, `for`) tira del iterador. Hay tres formas de recorrer una colección: `iter()` (referencias), `iter_mut()` (referencias mutables) e `into_iter()` (consume la colección y da los valores).

#reto("it-r2", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
fn main() {
    let v = vec![1, 2, 3];
    let w: Vec<i32> = v.iter().map(|x| x * 10).filter(|x| *x > 10).collect();
    println!("{:?}", w);
}
```,
  respuesta: (imprime: "[20, 30]"),
  explicacion: "Primero se multiplica por 10 (10, 20, 30) y después se queda lo mayor que 10 (20 y 30). El orden de los adaptadores importa.")

#reto("it-r3", "senalar", "Este programa no compila. ¿En qué línea está el error? Escribe solo el número.",
  codigo: ```rust
fn main() {
    let v = vec![1, 2, 3];
    let it = v.into_iter();
    println!("{:?}", v);
    println!("{}", it.count());
}
```,
  respuesta: (linea: 4),
  explicacion: "`into_iter()` consume el vector: se lo lleva el iterador. Después, `v` ya no existe y la línea 4 lo usa. Con `iter()` solo se presta y `v` seguiría siendo válido.",
  pistas: ("¿Qué hace `into_iter` con la propiedad del vector?",))

#dialogo(
  ("baby", "susto", [¡He escrito un `map` con un `println!` dentro y no imprime nada! ¡Se ha roto!]),
  ("rust", [No se ha roto: es perezoso. Un iterador no hace nada hasta que alguien lo consume, con `collect`, `sum` o un `for`.]),
  ("baby", "serio", [Como tú los lunes.]),
  ("rust", "contento", [Exacto. Y el compilador te avisa si creas un iterador y no lo usas. A mí nadie me avisa.]),
)

#comparacion("it-k1", "Filtrar y transformar", ```rust
fn main() {
    let v = vec![1, 2, 3, 4, 5, 6];
    let pares: Vec<i32> = v.iter().filter(|&&x| x % 2 == 0).map(|x| x * 10).collect();
    println!("{:?}", pares);
    let _sin_consumir = v.iter().map(|x| {
        println!("nunca se imprime");
        x * 2
    });
}
```,
  salida: "[20, 40, 60]\n",
  python: (```python
v = [1, 2, 3, 4, 5, 6]
pares = [x * 10 for x in v if x % 2 == 0]
print(pares)
sin_consumir = map(lambda x: print("nunca se imprime"), v)
```, "[20, 40, 60]\n"),
  javascript: (```javascript
const v = [1, 2, 3, 4, 5, 6];
const pares = v.filter((x) => x % 2 === 0).map((x) => x * 10);
console.log(pares);
const consumido = v.map((x) => x * 2);
console.log(consumido.length);
```, "[ 20, 40, 60 ]\n6\n"),
  csharp: (```csharp
var v = new List<int> { 1, 2, 3, 4, 5, 6 };
var pares = v.Where(x => x % 2 == 0).Select(x => x * 10);
Console.WriteLine(string.Join(", ", pares));
var sinConsumir = v.Select(x => { Console.WriteLine("nunca se imprime"); return x * 2; });
```, "20, 40, 60\n"),
  java: (```java
import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> v = List.of(1, 2, 3, 4, 5, 6);
        List<Integer> pares = v.stream().filter(x -> x % 2 == 0).map(x -> x * 10).toList();
        System.out.println(pares);
        var sinConsumir = v.stream().map(x -> { System.out.println("nunca se imprime"); return x * 2; });
    }
}
```, "[20, 40, 60]\n"),
  trampa: "Los adaptadores de Rust (`map`, `filter`) son perezosos, como los `Stream` de Java, LINQ en C# o `map` en Python: no hacen nada hasta que algo consume el iterador (`collect`, `sum`, un `for`). En JavaScript, `filter` y `map` de un array trabajan en el acto y crean un array nuevo en cada paso.")

== Iteradores frente a bucles

Un encadenamiento `iter().filter().map().sum()` suele compilar al mismo código máquina que el bucle escrito a mano (_abstracción de coste cero_), y evita los índices: con ellos desaparecen los desbordamientos de `v[i]`. A cambio, una cadena larga puede ser difícil de leer: si necesita tres comentarios, un bucle es mejor.

#reto("it-r4", "arreglar", "`suma_de_cuadrados_pares` usa un bucle con índices; hazlo con iteradores y sin índices.")

#reto("it-r5", "explicar", "Una IA transforma un bucle en una cadena con `.clone()` en cada etapa «para que compile». ¿Qué revisarías?",
  explicacion: "Casi siempre se debe a mezclar `iter()` (referencias) con operaciones que esperan valores. Habría que ver si bastaba `copied()` o `cloned()` una sola vez al principio, o si `into_iter()` evitaba copiar. Clonar cada elemento en cada etapa multiplica las asignaciones sin necesidad.")

#ejercicio("it-e1", "Los nombres largos",
  enunciado: "Completa `largos(&[&str], minimo: usize) -> Vec<String>`: los nombres con al menos `minimo` caracteres, en mayúsculas.",
  pistas: ("`filter`, `map` y `collect`.", "`chars().count()` cuenta caracteres, `len()` cuenta bytes."))

#ejercicio("it-e2", "Producto de los impares",
  enunciado: "Completa `producto_impares(&[i64]) -> i64`. Si no hay impares, 1.",
  pistas: ("`product()` de un iterador vacío vale 1.",))

#ejercicio("it-e3", "Un contador de llamadas",
  enunciado: "Completa `crear_contador() -> impl FnMut() -> u32` que devuelva una closure que, en cada llamada, da el siguiente número empezando en 1.",
  pistas: ("La closure necesita `move` para llevarse la variable.",))
