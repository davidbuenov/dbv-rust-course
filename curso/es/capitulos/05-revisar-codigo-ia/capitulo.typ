#import "/comun/bloques.typ": *
#show: base

#capitulo("revisar-codigo-ia", "Revisar código de Rust escrito por una IA", numero: 5)

Cada vez más código de Rust lo escribe una IA, y una persona lo acepta. Este capítulo trata de esa persona: de qué mirar cuando el código _compila_, los tests están en verde y aun así puede estar mal. Es la habilidad que justifica todo el curso: no se trata de teclear Rust más rápido que una IA, sino de saber si lo que ha escrito es correcto, seguro y razonable de mantener.

#atribucion("rust-book", "secciones sobre gestión de errores y «Unsafe Rust»")

Para seguir este capítulo bastan los cuatro anteriores. Lo poco nuevo que aparece (`Option`, `Result`, `unsafe`) se explica aquí, y se estudia a fondo cuando el curso llegue a él.

== Qué dicen los datos

Antes de la lista de trucos, conviene separar lo que está medido de lo que se repite en blogs. Esto es lo que hemos podido comprobar en la literatura (las referencias numeradas están en la sección «Fuentes», al final del capítulo, junto con sus límites):

#table(
  columns: (1fr, 2fr),
  table.header([Afirmación], [Evidencia]),
  [Lo que la IA escribe a menudo no compila], [En un estudio con 240 muestras de código criptográfico en Rust y tres modelos, solo compiló el 23,3 % (56 de 240) [1]. En otro, con siete modelos y problemas de concurso, el diseño reparte las muestras por igual entre C, C++, Java y Rust, y aun así Rust acumuló más fallos de compilación: 23.416, frente a 12.304 en C, 9.953 en C++ y 6.996 en Java [2] (cociente calculado por nosotros: unas 1,9 veces los de C y 3,3 veces los de Java; las cifras suman dos tipos de petición y no son una tasa publicada). Los autores lo atribuyen a que Rust comprueba más cosas al compilar [2].],
  [Lo que compila puede tener fallos], [En el estudio criptográfico, su analizador marcó 32 de las 56 muestras que compilaron (57,1 %) por usar `unwrap()` o `expect()` sobre operaciones criptográficas (CWE-252, severidad media: un texto cifrado malformado puede tumbar el programa). Los fallos _críticos_ fueron 2 de 56 (3,6 %): una clave escrita en el código y una reutilización de nonce [1]. CodeQL, con su suite `rust-security-extended`, dio 2 avisos y ambos eran falsos positivos [1]. Aviso: el analizador es de los propios autores, se basa en expresiones regulares y lo validaron con 26 casos [1].],
  [Inventa dependencias o las usa mal], [Un 22,23 % de los nombres de «crates» que sugirieron seis modelos no correspondía a ningún crate real (10.779 de 48.494); según el modelo, del 16,18 % al 26,90 % [3]. Pero casi la mitad (45,47 %) eran módulos reales de la biblioteca estándar tratados como si fueran crates (por ejemplo, usar `HashMap` sin su `use`), y el 86,48 % estaba a cinco ediciones o menos de un crate real, lo que facilita un nombre «parecido» malicioso [3]. Pedirle al modelo que se autocorrija redujo la tasa entre 2,2 y 3,3 puntos, y el contexto recuperado de documentos (RAG), desde una reducción de 1,9 puntos hasta un aumento de 0,3 según el modelo: mejoras modestas e irregulares, medidas en tres modelos abiertos [3].],
  [El `unsafe` no es el fallo más frecuente], [Al traducir C a Rust, y pidiéndoles expresamente código seguro, solo del 0,89 % al 4,4 % de las traducciones contenían `unsafe`, según el modelo [4]. Es la traducción automática clásica (`c2rust`, sin IA) la que deja mucho `unsafe` y punteros crudos [5]; el modelo que intenta reescribirlos solo eliminó el 18,57 % de los punteros locales [5].],
  [Los desbordamientos aritméticos se tratan poco], [Solo el 0,15 % de las traducciones correctas de C a Rust usaba `checked_add` o `checked_sub` [4]; los autores comprueban que el desbordamiento aritmético de los programas C persiste en el Rust traducido [4]. En el estudio de errores, el 44,0 % de los fallos de ejecución de Rust (2.508 casos, con el prompt base) fueron desbordamientos numéricos, que Rust detecta y convierte en `panic` en compilación de depuración; en C, C++ y Java ocurren en silencio [2]. Además, cerca del 70 % de los programas C originales no pasaba la verificación formal (ESBMC), con unos cinco fallos potenciales por programa [4].],
  [`clone()` en exceso], [No hemos encontrado ningún estudio que lo mida. Es una buena práctica de revisión (el capítulo 4 explica por qué), pero no un hecho medido.],
)

La lección es doble. *Primera*: el problema más documentado no es que la IA «se salte» la seguridad con `unsafe`, sino que entregue código que no compila, que compila con un manejo de errores frágil (`unwrap`, desbordamientos sin tratar) o que depende de dependencias o módulos mal referenciados. *Segunda*: las herramientas automáticas sirven, pero no bastan: en el estudio criptográfico, CodeQL no vio lo que sí vio un analizador específico [1].

== Compila no significa correcto

El compilador de Rust es muy exigente, y por eso es fácil confiar de más en él. Conviene tener claro qué garantiza y qué no:

#table(
  columns: (1fr, 1fr),
  table.header([Lo garantiza el compilador (código `safe`)], [No lo garantiza nadie por ti]),
  [Sin accesos a memoria ya liberada ni dobles liberaciones], [Que el programa haga lo que se pidió (la lógica)],
  [Sin carreras de datos entre hilos], [Que no haya `panic` (un `unwrap` sobre un error, un índice fuera de rango)],
  [Sin lecturas fuera de rango sin comprobar (se detienen)], [Que un número no se desborde en `--release`],
  [Sin valores sin inicializar], [Que las dependencias sean fiables y estén actualizadas],
  [Todos los casos de un `match` cubiertos], [Que el bloque `unsafe` cumpla de verdad lo que promete],
)

La columna derecha es donde se cuelan los problemas. Y casi todos los trucos que hacen que _compile_ lo que no debería pasar están en el mismo sitio: en cómo se gestiona un error o en el `unsafe`.

== Los atajos que hacen compilar

Cuando una IA (o una persona con prisa) choca con el compilador, hay salidas legítimas y salidas que solo silencian el problema. Reconócelas:

Los cinco atajos siguientes son los que más aparecen en las guías de revisión y en las configuraciones estrictas de `clippy` pensadas para código de agentes [6]. Solo `unwrap`/`expect` y la aritmética tienen respaldo medido (arriba); del resto, la evidencia es de práctica profesional.

=== `unwrap` y `expect`

Un `Result` o un `Option` dicen «esto puede fallar». `unwrap()` y `expect()` responden «no fallará» y, si se equivocan, detienen el programa con un `panic`. En un ejemplo de clase es cómodo; en producción, un fallo previsible se convierte en una caída.

```rust
fn main() {
    let n: i32 = "x".parse().unwrap(); // compila... y se cae al ejecutar
    println!("{n}");
}
```

#reto("ia-r1", "predecir", "¿Compila este programa?",
  codigo: ```rust
fn main() {
    let n: i32 = "x".parse().unwrap();
    println!("{n}");
}
```,
  respuesta: (compila: true),
  explicacion: "Compila sin ningún aviso: `unwrap` es un método válido. El problema aparece al ejecutar, porque «x» no es un número y el programa se detiene con un `panic`. El compilador no distingue un `unwrap` seguro de uno que no lo es: eso lo tienes que hacer tú al revisar.",
  pistas: ("Pregúntate si el compilador sabe qué texto llegará en tiempo de ejecución.",))

La alternativa es devolver el error al que llama, con `Result` y el operador `?`, y decidir en un único sitio qué hacer con él:

#codigo("ia-c1", ejecutable: true, ```rust
fn leer_edad(texto: &str) -> Result<u8, String> {
    let n: u8 = texto
        .trim()
        .parse()
        .map_err(|_| format!("«{}» no es una edad", texto.trim()))?;
    if n > 150 {
        return Err(format!("{n} no es una edad creíble"));
    }
    Ok(n)
}

fn main() {
    for texto in ["34", "abc", "200"] {
        match leer_edad(texto) {
            Ok(edad) => println!("edad: {edad}"),
            Err(motivo) => println!("error: {motivo}"),
        }
    }
}
```)

La función no se cae con una entrada rara: lo dice en su tipo (`Result<u8, String>`), y quien la llama está obligado a mirar qué ocurrió.

#reto("ia-r2", "arreglar", "Esta función se cae con cualquier texto que no sea un número. Los tests esperan que avise sin detener el programa: cambia su tipo de retorno para que pueda fallar.")

=== `clone()` para esquivar el préstamo

Si el compilador protesta por un préstamo y el arreglo es `.clone()` en cada línea, el código compila, pero se ha cambiado «entender quién es el dueño» por «copiar». A veces es correcto (pasar una copia a otro hilo); muchas veces oculta un diseño que podía prestar en lugar de copiar. Al revisar, pregúntate: _¿esta copia es una decisión, o es un parche?_. Es el criterio del capítulo 4.

=== `Rc<RefCell<…>>` y `Arc<Mutex<…>>` donde no hacían falta

Estos tipos permiten mutar algo compartido, pero _mueven la comprobación de los préstamos de la compilación a la ejecución_. Si se rompe la regla («o varios lectores, o un escritor»), ya no es un error de compilación: es un `panic`.

#codigo("ia-c2", ejecutable: true, ```rust
use std::cell::RefCell;

fn main() {
    let caja = RefCell::new(vec![1, 2, 3]);
    let lectura = caja.borrow();

    match caja.try_borrow_mut() {
        Ok(_) => println!("pude escribir"),
        Err(_) => println!("ya está prestada: con borrow_mut() esto habría sido un panic"),
    }
    println!("{} elementos", lectura.len());
}
```)

#reto("ia-r3", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
use std::cell::RefCell;

fn main() {
    let c = RefCell::new(1);
    let a = c.borrow_mut();
    let b = c.try_borrow_mut();
    println!("{}", b.is_ok());
    drop(a);
}
```,
  respuesta: (imprime: "false"),
  explicacion: "Mientras `a` (un préstamo mutable) siga vivo, no puede haber otro. `try_borrow_mut` no se cae: devuelve un error, y `is_ok()` da `false`. Con `borrow_mut()` en su lugar, esta misma línea habría sido un `panic`.",
  pistas: ("`a` sigue vivo hasta el `drop`.",))

=== Silenciar los avisos

`#[allow(...)]` apaga un aviso del compilador o de `clippy`. A veces está justificado y viene con un comentario que lo explica; cuando aparece sin explicación, alguien ha preferido callar la advertencia en lugar de atenderla.

=== Aritmética que se desborda

En una compilación de depuración, un desbordamiento detiene el programa. En `--release`, el número da la vuelta sin avisar. Un cálculo que pasa los tests en depuración puede dar un resultado absurdo en producción. Las operaciones explícitas dicen qué se quiere:

#codigo("ia-c3", ejecutable: true, ```rust
fn main() {
    let a: u8 = 250;
    match a.checked_add(10) {
        Some(n) => println!("suma: {n}"),
        None => println!("la suma desbordaría un u8"),
    }
    println!("dando la vuelta: {}", a.wrapping_add(10));
    println!("topando en el máximo: {}", a.saturating_add(10));
}
```)

#reto("ia-r4", "predecir", "¿Qué imprime este programa?",
  codigo: ```rust
fn main() {
    let a: u8 = 200;
    println!("{}", a.wrapping_add(100));
}
```,
  respuesta: (imprime: "44"),
  explicacion: "200 + 100 = 300, y un `u8` solo llega a 255. `wrapping_add` da la vuelta: 300 - 256 = 44. Es lo que ocurriría _sin avisar_ con un `+` normal en una compilación `--release`.",
  pistas: ("Un `u8` tiene 256 valores posibles (0 a 255).",))

#ejercicio("ia-e1", "Una suma que no se desborda",
  enunciado: "Completa `sumar_seguro` para que devuelva `Some(suma)` si cabe en un `u8` y `None` si se desbordaría. No uses `wrapping_add` ni `saturating_add`: queremos saber _si_ hubo desbordamiento.",
  pistas: ("Los enteros tienen un método `checked_add`.", "Ya devuelve el `Option` que necesitas: no hace falta nada más."))

#ejercicio("ia-e2", "Dividir sin caerse",
  enunciado: "Completa `dividir` para que devuelva `Ok(cociente)` o un `Err` con un mensaje si la división no se puede hacer: dividir entre cero, y también `i32::MIN / -1`, que desborda. Sin `panic`.",
  pistas: ("`checked_div` devuelve `None` en los dos casos problemáticos.", "`Option::ok_or_else` convierte un `None` en un `Err` con el mensaje que quieras."))

#ejercicio("ia-e3", "Una edad de verdad",
  enunciado: "Completa `parsear_edad`: recibe un texto y devuelve `Ok(edad)` si, sin contar los espacios, es un número de 0 a 150, o un `Err` con un mensaje si no es un número o se sale del rango. Sin `unwrap`.",
  pistas: ("Parte de la función `leer_edad` de la teoría.", "Con `u8`, un texto como «-1» ya falla al convertir; falta comprobar el máximo."))

#dialogo(
  ("baby", "contento", [`v.get(10)` me daba un error y la IA lo ha arreglado: lo ha cambiado por `v[10]` y ya compila. ¡Somos un equipo imparable!]),
  ("rust", "serio", [Compila, sí. Y en cuanto la lista tenga menos de once elementos, entra en pánico. Que compile no quiere decir que esté bien.]),
  ("baby", "duda", [¿Y qué le pido entonces?]),
  ("rust", [Que deje el `get`, que devuelve un `Option`, y trate el caso de que no exista. Ese caso es justo el que la IA se salta.]),
)

#comparacion("ia-k1", "Pedir un elemento que no existe", ```rust
fn main() {
    let v = vec![1, 2, 3];
    match v.get(10) {
        Some(x) => println!("{x}"),
        None => println!("no hay elemento 10"),
    }
}
```,
  salida: "no hay elemento 10\n",
  python: (```python
v = [1, 2, 3]
try:
    print(v[10])
except IndexError:
    print("no hay elemento 10")
```, "no hay elemento 10\n"),
  javascript: (```javascript
const v = [1, 2, 3];
console.log(v[10]);
```, "undefined\n"),
  csharp: (```csharp
var v = new List<int> { 1, 2, 3 };
try
{
    Console.WriteLine(v[10]);
}
catch (ArgumentOutOfRangeException)
{
    Console.WriteLine("no hay elemento 10");
}
```, "no hay elemento 10\n"),
  java: (```java
import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> v = List.of(1, 2, 3);
        try {
            System.out.println(v.get(10));
        } catch (IndexOutOfBoundsException e) {
            System.out.println("no hay elemento 10");
        }
    }
}
```, "no hay elemento 10\n"),
  cpp: (```cpp
#include <iostream>
#include <stdexcept>
#include <vector>

int main() {
    std::vector<int> v{1, 2, 3};
    try {
        std::cout << v.at(10) << "\n";
    } catch (const std::out_of_range&) {
        std::cout << "no hay elemento 10\n";
    }
}
```, "no hay elemento 10\n"),
  trampa: "Con `get`, Rust devuelve un `Option` y te obliga a tratar el caso de que no exista. `v[10]` también compila, pero provoca un pánico al ejecutar: es uno de los atajos con que la IA consigue «que compile». En JavaScript ni siquiera falla: devuelve `undefined`. Y en C++, `v[10]` (sin `at`) es comportamiento indefinido.")

== `unsafe`: lo que promete quien lo escribe

Fuera de un bloque `unsafe` el compilador te protege. Dentro, hace lo que no puede comprobar y _confía en ti_. Un bloque `unsafe` permite exactamente cinco cosas más:

+ Desreferenciar un puntero crudo (`*const T`, `*mut T`).
+ Llamar a una función o método `unsafe`.
+ Leer o modificar una variable `static mut`.
+ Implementar un rasgo `unsafe`.
+ Acceder a los campos de una `union`.

Dos aclaraciones importantes: `unsafe` _no desactiva_ el comprobador de préstamos (sigue activo para todo lo demás), y no es malo en sí: la biblioteca estándar está llena de él, bien usado. Pero cada bloque es una promesa («aquí se cumplen estas condiciones») que el compilador no puede verificar. Si se incumple, el comportamiento es _indefinido_: puede fallar al instante, dar resultados incorrectos o seguir funcionando durante años.

Un bloque bien escrito cumple tres cosas: *es pequeño*, *explica por qué es correcto* en un comentario `// SAFETY:` y *no se puede hacer con código seguro* (o hacerlo así tiene un motivo medido):

#codigo("ia-c4", ejecutable: true, ```rust
fn primero(v: &[i32]) -> Option<i32> {
    if v.is_empty() {
        None
    } else {
        // SAFETY: acabamos de comprobar que hay al menos un elemento,
        // así que el índice 0 está dentro del rango.
        Some(unsafe { *v.get_unchecked(0) })
    }
}

fn main() {
    println!("{:?}", primero(&[7, 8, 9]));
    println!("{:?}", primero(&[]));
}
```)

Este ejemplo es correcto, pero también innecesario: `v.first().copied()` hace lo mismo sin `unsafe`. Esa es la primera pregunta al revisar cualquier bloque: _¿hace falta?_

#reto("ia-r5", "senalar", "Este programa no compila. ¿En qué línea está el error? Escribe solo el número.",
  codigo: ```rust
fn main() {
    let x = 5;
    let p = &x as *const i32;
    let y = *p;
    println!("{y}");
}
```,
  respuesta: (linea: 4),
  explicacion: "Crear un puntero crudo es seguro, pero _leerlo_ no: el compilador no puede saber si apunta a algo válido. Hace falta un bloque `unsafe`, y con él tendrías que justificar por qué ese puntero es válido.",
  pistas: ("Crear el puntero no es el problema; fíjate en lo que se hace con él.",))

#ejercicio("ia-e4", "Quitar un `unsafe` innecesario",
  enunciado: "La función `obtener` de abajo salta la comprobación del índice. Con un índice fuera de rango el comportamiento es indefinido. Reescríbela sin `unsafe`: que devuelva `Some(valor)` si el índice existe y `None` si no.",
  pistas: ("Las listas y rebanadas tienen un método `get` que devuelve un `Option<&T>`.", "`copied()` convierte `Option<&i32>` en `Option<i32>`."))

#reto("ia-r6", "explicar", "Una IA te entrega un bloque `unsafe` de diez líneas que «funciona». Escribe las preguntas que le harías antes de aceptarlo.",
  explicacion: "Preguntas útiles: ¿hace falta `unsafe` o hay una alternativa segura? ¿Qué condición exacta tiene que cumplirse para que sea correcto, y dónde se garantiza? ¿Hay un comentario `SAFETY:` que lo explique? ¿El bloque es lo más pequeño posible? ¿Hay tests, y se han pasado con `miri`? ¿Qué pasa si quien llama incumple la condición: se detiene, o es comportamiento indefinido?")

== Que el compilador lo vigile por ti

No hace falta fiarse del ojo. Hay herramientas que convierten estas reglas de revisión en errores:

#table(
  columns: (auto, 1fr),
  table.header([Herramienta], [Qué te da]),
  [`cargo clippy`], [Detecta muchos malos hábitos. Con `#![deny(clippy::unwrap_used, clippy::expect_used)]` prohíbe los `unwrap`/`expect`; con `clippy::undocumented_unsafe_blocks`, los `unsafe` sin comentario `SAFETY:`; con `clippy::indexing_slicing`, los índices que pueden fallar.],
  [`#![forbid(unsafe_code)]`], [Prohíbe `unsafe` en todo el crate, sin excepciones. Para un proyecto que no lo necesita, es la regla más simple y más fuerte.],
  [`clippy::allow_attributes` y `clippy::allow_attributes_without_reason`], [Convierten cada `#[allow(...)]` en `#[expect(..., reason = "...")]` con motivo obligatorio. Es la forma de que un agente no pueda silenciar un aviso sin dejar escrito por qué [6].],
  [`cargo test`], [Los tests, que una IA también puede escribir… y que hay que revisar igual: un test que no comprueba nada pasa siempre.],
  [`cargo +nightly miri test`], [Ejecuta los tests en un intérprete que detecta comportamiento indefinido en el código `unsafe` (accesos fuera de rango, punteros colgantes…).],
  [`cargo geiger`], [Cuenta cuánto `unsafe` hay en tu crate y en tus dependencias.],
  [`cargo audit` y `cargo deny`], [Avisan de dependencias con vulnerabilidades conocidas (RustSec), licencias problemáticas o versiones duplicadas.],
)

#reto("ia-r7", "predecir", "¿Compila este programa?",
  codigo: ```rust
#![forbid(unsafe_code)]

fn main() {
    let x = 5;
    let p = &x as *const i32;
    let y = unsafe { *p };
    println!("{y}");
}
```,
  respuesta: (compila: false),
  explicacion: "`#![forbid(unsafe_code)]` convierte cualquier bloque `unsafe` en un error de compilación, aunque el bloque fuera correcto. Es una barrera que ninguna IA puede saltarse sin que se note en el diff: tendría que quitar esa línea.",
  pistas: ("Lee la primera línea.",))

== Una lista para la revisión

Cuando recibas código de una IA (o de cualquiera), recorre esta lista antes de aceptarlo. Casi todo es una búsqueda de texto:

#table(
  columns: (auto, 1fr),
  table.header([Busca], [Pregúntate]),
  [`unwrap()`, `expect(`], [¿Puede fallar con una entrada real? ¿Debería devolver el error en su lugar?],
  [`unsafe`], [¿Hace falta? ¿Tiene `SAFETY:`? ¿Es mínimo? ¿Pasa `miri`?],
  [`.clone()`], [¿Es una decisión o un parche contra el compilador?],
  [`Rc<RefCell`, `Arc<Mutex`], [¿Había que compartir y mutar de verdad, o bastaba prestar? ¿Qué pasa si se rompe la regla en ejecución?],
  [`#[allow(`], [¿Está explicado el motivo?],
  [`as` entre números], [¿Puede truncar o cambiar el signo? ¿Sería mejor `try_from`?],
  [`+`, `-`, `*` con datos externos], [¿Y si desborda en `--release`?],
  [Índices `v[i]`], [¿Y si `i` está fuera de rango? ¿Mejor `get`?],
  [Dependencias nuevas en `Cargo.toml`], [¿Existen de verdad, están mantenidas, hacen falta? (Las IA inventan nombres de bibliotecas.)],
  [Tests], [¿Comprueban el comportamiento o solo que «no se cae»? ¿Cubren el caso de error?],
)

La fila de dependencias no es una broma: una IA puede proponer un nombre que no existe [3]. En Rust, mencionar un crate en un `.rs` no lo descarga (hace falta declararlo en `Cargo.toml`), y los autores insisten en que una referencia inventada no prueba por sí sola que se vaya a instalar un paquete malicioso [3]. El riesgo real aparece si añades la dependencia sin comprobarla y alguien ha registrado ese nombre: los scripts de compilación (`build.rs`) y las macros procedurales se ejecutan en tu equipo mientras compilas [3]; y se han notificado crates maliciosos en el ecosistema de Rust [3]. Comprueba cada dependencia nueva en crates.io: existencia, autor, descargas y fecha de la última versión.

== Pedirle mejor a la IA

Revisar menos es posible si el encargo ya incluye las reglas:

- «Sin `unwrap` ni `expect` fuera de los tests: los errores se devuelven con `Result`.»
- «Sin `unsafe`. Si de verdad hiciera falta, explícalo antes y no lo escribas.»
- «Prefiere prestar (`&`, `&mut`) a clonar; si clonas, di por qué.»
- «Escribe tests del caso de error, no solo del caso feliz.»
- «No añadas dependencias sin preguntarme.»

Y exige que se cumplan con herramientas, no con confianza: `cargo clippy -- -D warnings` en la integración continua, `#![forbid(unsafe_code)]` si el proyecto no lo necesita y `cargo test` obligatorio antes de aceptar nada.

#reto("ia-r8", "explicar", "Una IA te entrega una función con `.clone()` en casi cada línea y tests en verde. ¿Qué miras, y por qué no basta con que los tests pasen?",
  explicacion: "Los tests solo dicen que el comportamiento que se probó es el esperado: no dicen nada del coste, ni de si los `clone` ocultan un diseño que podía prestar, ni de los casos que no se probaron. Habría que mirar qué se clona y cuánto cuesta (¿un número o un `Vec` entero en cada vuelta de un bucle?), si el préstamo era posible, y qué ocurre con las entradas límite. La regla general: los tests verdes son una condición necesaria para aceptar el código, nunca la suficiente.")

== Fuentes

Los números de este capítulo salen de estos trabajos. Son preprints (publicados en arXiv, salvo que se indique) y no todos han pasado una revisión por pares; léelos como evidencia, no como veredicto.

+ M. Elsayed, K. Fulton, J. Yang. _An Empirical Security Evaluation of LLM-Generated Cryptographic Rust Code_. arXiv:2604.27001, 2026 (EASE 2026). 240 muestras, tres modelos, cuatro tipos de prompt.
+ R. P. Nogueira, M. Vieira, J. R. Campos. _Unreliable in Practice? A Comprehensive Study of Errors in LLM-Generated Code_. arXiv:2608.00661, 2026 (aceptado en IEEE ISSRE 2026). Siete modelos, cuatro lenguajes, 86.726 muestras con error.
+ J. Zheng, H. Guan, Y. Liu. _When LLMs Invent Rust Crates: An Empirical Study of Hallucination Patterns and Mitigation_. arXiv:2606.08444, 2026 (aceptado en Internetware).
+ M. Farrukh, B. Coskun, T. Palit, M. Polychronakis. _SafeTrans: LLM-assisted Transpilation from C to Rust_. arXiv:2505.10708, 2025–2026.
+ Y. Gao et al. _Raw Pointer Rewriting with LLMs for Translating C to Safer Rust_. arXiv:2505.04852, 2025–2026.
+ E. Schwartz. _Your Clippy Config Should Be Stricter_. Blog personal, 30 de abril de 2026 (opinión de práctica, no estudio).

=== Límites de estas fuentes

- Todas son preprints. Las tres primeras indican haber sido aceptadas en congresos (EASE 2026, ISSRE 2026, Internetware), pero esa aceptación no la hemos contrastado con los programas de los congresos.
- [2] usa problemas de concurso autocontenidos y no da realimentación del compilador: no representa proyectos reales.
- [1] es un caso muy específico (criptografía con cifrado autenticado): no se generaliza a otro tipo de código.
- [3] mide nombres de crates, no instalaciones ni ataques reales.
- [4] y [5] tratan la traducción de C a Rust, no código nuevo.

=== Lo que no hemos encontrado medido

No afirmamos como hechos, porque no hemos hallado estudios que los midan: la frecuencia de `.clone()` excesivo, de `Rc<RefCell>` o `Arc<Mutex>` injustificados, ni de `#[allow]` añadido para callar avisos del compilador. Tampoco hemos usado la cifra «de 3 a 5 veces más `unsafe` que en código humano» que circula en algún blog: no tiene fuente primaria. Son buenas prácticas de revisión, no resultados experimentales.

Esto termina la primera parte del curso. Con los cinco capítulos sabes leer Rust, distinguir lo que garantiza el compilador de lo que no, y revisar código ajeno con una lista y con herramientas. Los siguientes temas (estructuras, enumeraciones, errores en profundidad, rasgos, concurrencia) harán esa revisión más fina: cada uno añade un lugar donde mirar.
