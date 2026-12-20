#import "/comun/bloques.typ": *
#show: base

#capitulo("ejemplo", "Ownership de prueba")

Cada valor tiene *un único dueño*. Cuando el dueño sale de ámbito, el valor se libera.

#codigo("ejemplo-c1", ejecutable: true, ```rust
fn main() {
    let s1 = String::from("hola");
    let s2 = s1;
    println!("{s1}");
}
```)

#nota-profe[En clase siempre pregunto qué línea falla antes de compilar.]

#reto("ejemplo-r1", "predecir", "¿Compila el programa anterior?")

== Préstamos
Una referencia `&T` toma prestado el valor sin quedarse con él.

#ejercicio("ejemplo-e1", "Arregla el movimiento")

Un dueño, muchos lectores *o* un escritor.
