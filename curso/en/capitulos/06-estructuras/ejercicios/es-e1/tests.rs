#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn area_y_cuadrado() {
        let r = Rectangulo::nuevo(3, 4);
        assert_eq!(r.area(), 12);
        assert!(!r.es_cuadrado());
        assert!(Rectangulo::nuevo(5, 5).es_cuadrado());
    }
}

fn main() {}
