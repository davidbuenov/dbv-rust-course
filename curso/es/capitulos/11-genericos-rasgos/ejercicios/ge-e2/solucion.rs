trait Area {
    fn area(&self) -> f64;
}

struct Cuadrado(f64);
struct Rectangulo(f64, f64);

impl Area for Cuadrado {
    fn area(&self) -> f64 {
        self.0 * self.0
    }
}

impl Area for Rectangulo {
    fn area(&self) -> f64 {
        self.0 * self.1
    }
}
