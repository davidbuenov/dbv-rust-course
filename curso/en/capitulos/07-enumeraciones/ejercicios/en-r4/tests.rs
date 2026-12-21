#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn divide() {
        assert_eq!(dividir(10, 2), Some(5));
    }

    #[test]
    fn entre_cero_no_hay_resultado() {
        assert_eq!(dividir(10, 0), None);
        assert_eq!(dividir(-10, 5), Some(-2));
    }
}

fn main() {}
