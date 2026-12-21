#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn areas() {
        assert_eq!(Cuadrado(3.0).area(), 9.0);
        assert_eq!(Rectangulo(2.0, 4.0).area(), 8.0);
    }

    #[test]
    fn como_objetos() {
        let formas: Vec<Box<dyn Area>> = vec![Box::new(Cuadrado(2.0)), Box::new(Rectangulo(1.0, 5.0))];
        let total: f64 = formas.iter().map(|f| f.area()).sum();
        assert_eq!(total, 9.0);
    }
}

fn main() {}
