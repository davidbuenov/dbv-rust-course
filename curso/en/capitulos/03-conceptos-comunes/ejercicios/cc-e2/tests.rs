#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn los_primeros_terminos() {
        assert_eq!(fibonacci(0), 0);
        assert_eq!(fibonacci(1), 1);
        assert_eq!(fibonacci(2), 1);
        assert_eq!(fibonacci(7), 13);
    }

    #[test]
    fn un_termino_grande() {
        assert_eq!(fibonacci(50), 12_586_269_025);
    }
}

fn main() {}
