#import "/comun/bloques.typ": *
#show: base

#capitulo("ejemplo", "Ownership de prueba")

Cada valor tiene *un único dueño*. Cuando el dueño sale de ámbito, el valor se libera.

#atribucion("rust-book", "capítulo 4, «Entender la propiedad»")

#codigo("ejemplo-c1", ejecutable: true, ```rust
fn main() {
    let s1 = String::from("hola");
    let s2 = s1;
    println!("{s1}");
}
```)

#nota-profe[En clase siempre pregunto qué línea falla antes de compilar.]

#reto("ejemplo-r1", "predecir", "¿Compila el programa anterior?",
  codigo: ```rust
fn main() {
    let s1 = String::from("hola");
    let s2 = s1;
    println!("{s1}");
}
```,
  respuesta: (compila: false),
  explicacion: "s1 se movió a s2, así que ya no se puede usar.",
  pistas: ("Mira quién es el dueño de la cadena tras la segunda línea.",))

== Préstamos
Una referencia `&T` toma prestado el valor sin quedarse con él.

#ejercicio("ejemplo-e1", "Arregla el movimiento", enunciado: "Haz que `longitud` tome prestado el texto.", pistas: ("Cambia el tipo del parámetro.", "Usa &str."))

Un dueño, muchos lectores *o* un escritor.

== Mover un String

#diagrama("ejemplo-d1", "Mover un String", (
  (leyenda: "s1 en la pila apunta a «hola» en el montón.", stack: (("s1", "ptr", "nuevo"),), heap: (("0x1", "hola"),)),
  (leyenda: "Tras let s2 = s1, s2 apunta al montón y s1 ya no vale.", stack: (("s1", "movida"), ("s2", "ptr", "nuevo")), heap: (("0x1", "hola"),)),
))

Texto después del diagrama.
