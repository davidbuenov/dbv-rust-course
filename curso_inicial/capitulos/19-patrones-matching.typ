#import "../estilos.typ": *

= Patrones y *Matching* en profundidad

Los patrones son una sintaxis especial en Rust para comparar y desestructurar tipos complejos y simples. En capítulos anteriores ya hemos usado patrones básicos en `match` e `if let`; aquí repasamos *todos* los lugares donde pueden aparecer, la teoría de *refutabilidad* y el repertorio completo de su sintaxis.

== Todos los lugares donde se usan patrones

+ *Brazos de `match`:* deben ser exhaustivos.
+ *`if let` y `let...else`:* coincidencia condicional o salida anticipada.
+ *Bucles `while let`:* continúan mientras el patrón encaje (muy común al vaciar una pila `while let Some(top) = pila.pop()`).
+ *Bucles `for`:* `for (indice, valor) in vec.iter().enumerate()`.
+ *Sentencias `let`:* ¡incluso `let (x, y, _) = (1, 2, 3);` es un patrón!
+ *Parámetros de funciones y closures:* `fn imprimir_coordenadas(&(x, y): &(i32, i32))`.

== Refutabilidad: patrones que pueden fallar frente a los que nunca fallan

- *Patrón irrefutable:* siempre coincide con cualquier valor posible de ese tipo (por ejemplo, `x` en `let x = 5;` o `(a, b)` en una tupla). Los parámetros de función, `let` y `for` *exigen* patrones irrefutables.
- *Patrón refutable:* puede no coincidir con algunos valores (por ejemplo, `Some(x)` sobre un `Option<T>`). Se utilizan en `if let`, `while let`, `let...else` y brazos de `match`.

== Sintaxis completa de patrones

El siguiente ejemplo reúne prácticamente toda la sintaxis expresiva disponible en Rust:

```rust
struct Punto { x: i32, y: i32, z: i32 }

enum Evento {
    Clic { id: i32 },
    Tecla(char),
}

fn analizar_patrones(num: i32, punto: Punto, evento: Evento) {
    // Múltiples patrones (|), rangos inclusivos (..=) y guardas (if)
    match num {
        1 | 2 => println!("Uno o dos"),
        3..=10 if num % 2 == 0 => println!("Par entre 3 y 10: {num}"),
        3..=10 => println!("Impar entre 3 y 10: {num}"),
        _ => println!("Otro número"),
    }

    // Desestructuración parcial ignorando el resto de campos con `..`
    let Punto { x, .. } = punto;
    println!("Solo nos interesa x = {x}");

    // Enlace `@`: valida un rango Y captura el valor simultáneamente
    match evento {
        Evento::Clic { id: id_valido @ 1..=100 } => {
            println!("Clic en control válido #{id_valido}");
        }
        Evento::Clic { id } => println!("Control fuera de rango: {id}"),
        Evento::Tecla(c @ ('a'..='z' | 'A'..='Z')) => {
            println!("Letra pulsada: {c}");
        }
        Evento::Tecla(_) => println!("Otra tecla"),
    }
}
```

#atencion(titulo: "Diferencia entre _ y _nombre en patrones")[
  - `_` *no vincula* ningún valor y por tanto *no mueve* la propiedad (puedes seguir usando la variable después).
  - `_x` *sí vincula* el valor (solo silencia la advertencia de variable no usada), por lo que *mueve* los tipos no `Copy`!
]

#quiz(titulo: "Autoevaluación · Capítulo 19")[
  + ¿Por qué `let Some(x) = mi_opcion;` no compila, mientras que `let Some(x) = mi_opcion else { return; };` sí compila?
  + ¿Qué diferencia hay respecto al Ownership entre `if let Some(_) = s` y `if let Some(_v) = s` si `s` es `Option<String>`?
  + ¿Para qué sirve el operador `@` en un brazo de `match`?
]
