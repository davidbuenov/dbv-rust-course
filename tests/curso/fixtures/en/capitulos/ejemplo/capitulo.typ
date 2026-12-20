#import "/comun/bloques.typ": *
#show: base
#set text(lang: "en")

#capitulo("ejemplo", "Ownership (test chapter)")

Every value has *one single owner*. When the owner goes out of scope, the value is freed.

#atribucion("rust-book", "chapter 4, “Understanding Ownership”")

#codigo("ejemplo-c1", ejecutable: true, ```rust
fn main() {
    let s1 = String::from("hello");
    let s2 = s1;
    println!("{s1}");
}
```)

#reto("ejemplo-r1", "predecir", "Does the program above compile?",
  codigo: ```rust
fn main() {
    let s1 = String::from("hello");
    let s2 = s1;
    println!("{s1}");
}
```,
  respuesta: (compila: false),
  explicacion: "s1 was moved into s2, so it can no longer be used.",
  pistas: ("Look at who owns the string after the second line.",))

== Borrowing
A reference `&T` borrows the value without owning it.

#ejercicio("ejemplo-e1", "Fix the move", enunciado: "Make `longitud` borrow the text.", pistas: ("Change the parameter type.", "Use &str."))

One owner, many readers *or* one writer.

== Moving a String

#diagrama("ejemplo-d1", "Moving a String", (
  (leyenda: "s1 on the stack points to “hello” on the heap.", stack: (("s1", "ptr", "new"),), heap: (("0x1", "hello"),)),
  (leyenda: "After let s2 = s1, s2 points to the heap and s1 is no longer valid.", stack: (("s1", "moved"), ("s2", "ptr", "new")), heap: (("0x1", "hello"),)),
))

Text after the diagram.
