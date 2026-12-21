#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn areas() {
        assert_eq!(area(&Forma::Circulo(2.0)), 12.0);
        assert_eq!(area(&Forma::Rectangulo(2.0, 5.0)), 10.0);
        assert_eq!(area(&Forma::Cuadrado(3.0)), 9.0);
    }
}

fn main() {}
