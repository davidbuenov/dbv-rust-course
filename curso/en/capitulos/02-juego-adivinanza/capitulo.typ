#import "/comun/bloques.typ": *
#show: base

#capitulo("juego-adivinanza", "A guessing game", numero: 2)

You are going to write a complete program: the computer thinks of a number from 1 to 100 and you try to guess it, with a hint after every attempt. Along the way many pieces of Rust appear all at once: variables, data input, `match`, loops and error handling. Here you only need to recognize them; chapter 3 explains them calmly.

#atribucion("rust-book", "capítulo 2, «Programming a Guessing Game»")

*How it runs here.* The real game reads from the keyboard and uses an external library (`rand`) for the random number. With Rust installed on your computer, the application really runs it: it shows you a field to type each guess and, the first time, warns you that `cargo` is going to download `rand` from crates.io. With the Rust Playground there is no keyboard and no `rand` (the application tells you so). That is why the intermediate examples _simulate_ the guesses with a fixed list and the final program is the complete game.

== Reading what the player types

This is all it takes to read a line:

#codigo("ja-c1", ```rust
use std::io;

fn main() {
    println!("Adivina el número.");

    let mut adivinanza = String::new();
    io::stdin()
        .read_line(&mut adivinanza)
        .expect("No se pudo leer la línea");

    println!("Has escrito: {adivinanza}");
}
```)

Four ideas, of which only the first is simple:

- Variables are *immutable by default*. `let mut` asks to be able to modify it; `read_line` needs to write into it, so we declare it `mut`.
- `String::new()` creates an empty, growable string, stored on the heap.
- `&mut adivinanza` lends the variable so that another function can modify it, without handing it over. References are the subject of chapter 4.
- `read_line` returns a `Result`: either `Ok` with the number of bytes read or `Err` with the reason. `expect` stops the program with that message if it was an error. It is handy for getting started; later we will replace it with something that does not crash.

== Comparing with `match`

To compare the guess with the secret number, `cmp` returns a value of type `Ordering`, which can be `Less`, `Greater` or `Equal`. It is examined with `match`: each _arm_ has a pattern and what runs if it fits.

#codigo("ja-c2", ejecutable: true, ```rust
use std::cmp::Ordering;

fn main() {
    let secreto = 42;
    let adivinanza = 50;

    match adivinanza.cmp(&secreto) {
        Ordering::Less => println!("Demasiado pequeño"),
        Ordering::Greater => println!("Demasiado grande"),
        Ordering::Equal => println!("¡Has ganado!"),
    }
}
```)

`match` is an expression and the compiler demands that _all_ cases be covered: if you remove the `Equal` arm, the program does not compile. It is one of the checks that prevents the most errors.

#reto("ja-r1", "predecir", "What does this program print?",
  codigo: ```rust
use std::cmp::Ordering;

fn main() {
    let secreto = 7;
    let intento = 3;
    match intento.cmp(&secreto) {
        Ordering::Less => println!("pequeño"),
        Ordering::Greater => println!("grande"),
        Ordering::Equal => println!("igual"),
    }
}
```,
  respuesta: (imprime: "pequeño"),
  explicacion: "`3.cmp(&7)` answers “less” (`Less`): the value on the left is the one being compared with the value on the right. (The word printed stays in Spanish because it is part of the code.)",
  pistas: ("Think of the comparison as “3 against 7”.",))

#reto("ja-r2", "predecir", "Does this program compile?",
  codigo: ```rust
use std::cmp::Ordering;

fn main() {
    let a = 1;
    let b = 2;
    match a.cmp(&b) {
        Ordering::Less => println!("menor"),
        Ordering::Greater => println!("mayor"),
    }
}
```,
  respuesta: (compila: false),
  explicacion: "The `Ordering::Equal` arm is missing. A `match` has to cover every possible value (it is _exhaustive_), and the compiler checks it. If you really do not care about the rest, you write a `_ => ...` arm.",
  pistas: ("Count how many values an `Ordering` can have.",))

== Text to number, and not trusting the player

`read_line` hands over text, including the final line break, and `cmp` needs numbers. You have to trim with `trim` and convert with `parse`. Since the player can type anything, `parse` also returns a `Result`, and here, instead of `expect`, we use `match` so the game keeps going if it was not a number:

#codigo("ja-c3", ejecutable: true, ```rust
fn main() {
    let entradas = ["42", "abc", " 7 \n"];

    for texto in entradas {
        let numero: u32 = match texto.trim().parse() {
            Ok(n) => n,
            Err(_) => {
                println!("«{}» no es un número", texto.trim());
                continue;
            }
        };
        println!("Número: {numero}");
    }
}
```)

Notice two details. `let numero: u32` fixes the type it is converted to: without it, `parse` would not know what to produce. And `continue` jumps to the next turn of the loop, which is exactly what we want after an error.

#reto("ja-r3", "senalar", "This program does not compile. On which line is the error? Write only the number.",
  codigo: ```rust
use std::io;

fn main() {
    let adivinanza = String::new();
    io::stdin().read_line(&mut adivinanza).expect("error");
    println!("{adivinanza}");
}
```,
  respuesta: (linea: 5),
  explicacion: "`adivinanza` was declared without `mut`, but `read_line` needs to modify it. The error (E0596, “cannot borrow as mutable”) is reported where you ask for the mutable borrow.",
  pistas: ("`read_line` writes into the string you pass it.",))

#reto("ja-r4", "predecir", "What does this program print?",
  codigo: ```rust
fn main() {
    let texto = " 15 ";
    let n: u32 = texto.trim().parse().unwrap();
    println!("{}", n + 1);
}
```,
  respuesta: (imprime: "16"),
  explicacion: "`trim` removes the spaces at the ends, `parse` converts “15” into the number 15 and we add 1 to it. (`unwrap` is like `expect` without a message: here it does not fail.)",
  pistas: ("Without the spaces, it is the text “15”.",))

#dialogo(
  ("rust", [For the game we have to turn what the player types into a number.]),
  ("baby", "contento", [Pff! In JavaScript that is a `parseInt(text)` and off we go. I can do that with my eyes closed.]),
  ("rust", "duda", [And what if the player types "4x2"?]),
  ("baby", [Then `parseInt` reads what it can and gives you a 4. What, was there no JavaScript in your day?]),
  ("rust", "serio", [The problem is that it is a 4 nobody typed. In Rust, `parse` returns a `Result` and makes you decide what to do when the text is not a number.]),
)

#comparacion("ja-k1", "Turning text into a number", ```rust
fn main() {
    for text in ["42", "4x2"] {
        match text.trim().parse::<i32>() {
            Ok(n) => println!("{text} -> {n}"),
            Err(e) => println!("{text} -> error: {e}"),
        }
    }
}
```,
  salida: "42 -> 42\n4x2 -> error: invalid digit found in string\n",
  python: (```python
for text in ["42", "4x2"]:
    try:
        print(f"{text} -> {int(text)}")
    except ValueError as e:
        print(f"{text} -> error: {e}")
```, "42 -> 42\n4x2 -> error: invalid literal for int() with base 10: '4x2'\n"),
  javascript: (```javascript
for (const text of ["42", "4x2"]) {
    console.log(`${text} -> ${parseInt(text, 10)}`);
}
```, "42 -> 42\n4x2 -> 4\n"),
  csharp: (```csharp
foreach (var text in new[] { "42", "4x2" })
{
    if (int.TryParse(text, out var n)) Console.WriteLine($"{text} -> {n}");
    else Console.WriteLine($"{text} -> error");
}
```, "42 -> 42\n4x2 -> error\n"),
  java: (```java
public class Main {
    public static void main(String[] args) {
        for (String text : new String[] { "42", "4x2" }) {
            try {
                System.out.println(text + " -> " + Integer.parseInt(text));
            } catch (NumberFormatException e) {
                System.out.println(text + " -> error: " + e.getMessage());
            }
        }
    }
}
```, "42 -> 42\n4x2 -> error: For input string: \"4x2\"\n"),
  cpp: (```cpp
#include <iostream>
#include <string>

int main() {
    for (std::string text : {"42", "4x2"}) {
        std::cout << text << " -> " << std::stoi(text) << "\n";
    }
}
```, "42 -> 42\n4x2 -> 4\n"),
  trampa: "`parse` returns a `Result`: you cannot use the number without saying what happens if it is not one. JavaScript's `parseInt` and C++'s `std::stoi` read the start of the text and return 4 for \"4x2\" without complaint; in Python and Java you have to remember to catch the exception.")

== The complete game, with a loop

A `loop` repeats until a `break` cuts it. Putting everything together, and with the simulated list of guesses, the game looks like this:

#codigo("ja-c4", ejecutable: true, ```rust
use std::cmp::Ordering;

fn main() {
    let secreto: u32 = 42;
    let jugadas = ["50", "abc", "30", "42"];

    for texto in jugadas {
        let adivinanza: u32 = match texto.trim().parse() {
            Ok(n) => n,
            Err(_) => {
                println!("No es un número.");
                continue;
            }
        };

        match adivinanza.cmp(&secreto) {
            Ordering::Less => println!("{adivinanza}: demasiado pequeño"),
            Ordering::Greater => println!("{adivinanza}: demasiado grande"),
            Ordering::Equal => {
                println!("{adivinanza}: ¡has ganado!");
                break;
            }
        }
    }
}
```)

And this is the real version. Add the dependency with `cargo add rand` (which writes `rand = "0.10"` in `Cargo.toml`) and replace `jugadas` with reading from the keyboard. Notice one new line: `read_line` returns `0` when there is no more input (for example, if you press “End of input”), and without that case the loop would never end.

#codigo("ja-c5", ejecutable: true, dependencias: ("rand": "0.10"), ```rust
use std::cmp::Ordering;
use std::io;

fn main() {
    let secreto: u32 = rand::random_range(1..=100);

    loop {
        println!("Adivina el número (1-100):");
        let mut texto = String::new();
        let leidos = io::stdin().read_line(&mut texto).expect("No se pudo leer");
        if leidos == 0 {
            println!("Sin más entrada. El número era {secreto}.");
            break;
        }

        let adivinanza: u32 = match texto.trim().parse() {
            Ok(n) => n,
            Err(_) => continue,
        };

        match adivinanza.cmp(&secreto) {
            Ordering::Less => println!("Demasiado pequeño"),
            Ordering::Greater => println!("Demasiado grande"),
            Ordering::Equal => {
                println!("¡Has ganado!");
                break;
            }
        }
    }
}
```)

#reto("ja-r5", "arreglar", "The hints are the wrong way round: this program compiles, but the tests fail. Fix it.")

#ejercicio("ja-e1", "A hint for the player",
  enunciado: "Complete `pista` so that it compares the guess with the secret and returns `\"mayor\"` (“greater”) if the guess is bigger, `\"menor\"` (“smaller”) if it is smaller and `\"acierto\"` (“hit”) if they are equal. (The three words stay in Spanish because the tests compare them exactly.)",
  pistas: ("Use `intento.cmp(&secreto)` and a `match` with the three arms.", "Each arm returns a `&'static str`; there is no need for `println!`."))

#ejercicio("ja-e2", "Reading a number",
  enunciado: "Complete `leer_numero` so that it converts a text into a number (ignoring spaces and line breaks) and returns `Some(n)` if it was a valid `u32` or `None` if not.",
  pistas: ("`trim()` and then `parse::<u32>()`.", "`parse` returns a `Result`; its `ok()` method turns it into an `Option`."))

#ejercicio("ja-e3", "How many attempts it takes",
  enunciado: "Complete `intentos_hasta_acertar`: it receives the secret number and a list of guesses (texts). It returns `Some(n)`, where `n` is the number of _valid_ guesses up to the correct one (the correct one counts), or `None` if it is never guessed. A guess that is not a number does not count.",
  pistas: ("Go through the guesses with `for` and keep a counter.", "Convert each text with `parse::<u32>()`; if it fails, `continue`. When it hits, `return Some(contador)`."))

#reto("ja-r6", "explicar", "Explain why the game uses `match` on the result of `parse` instead of `expect`, and what the player would gain or lose with each option.",
  explicacion: "With `expect`, any text that is not a number stops the program with an error: the player loses the game because of a typing mistake. With `match` you decide what to do in the `Err` case (here, ignore the guess and ask again). The general rule: `expect` for failures that are a programmer's mistake, `match` for failures that are to be expected in the real world.")

With this program you have already seen the shape of almost all of Rust. In chapter 3 you study, piece by piece, what was used here almost without explanation.
