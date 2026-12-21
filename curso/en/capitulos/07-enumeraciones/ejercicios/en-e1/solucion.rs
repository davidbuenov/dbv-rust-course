enum Forma {
    Circulo(f64),
    Rectangulo(f64, f64),
    Cuadrado(f64),
}

fn area(f: &Forma) -> f64 {
    match f {
        Forma::Circulo(r) => 3.0 * r * r,
        Forma::Rectangulo(a, b) => a * b,
        Forma::Cuadrado(l) => l * l,
    }
}
