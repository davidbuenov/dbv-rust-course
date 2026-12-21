#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn divide_bien() {
        assert_eq!(dividir(10, 2), Ok(5));
        assert_eq!(dividir(-7, 2), Ok(-3));
    }

    #[test]
    fn entre_cero_es_un_error() {
        assert!(dividir(1, 0).is_err());
    }

    #[test]
    fn el_desbordamiento_es_un_error() {
        assert!(dividir(i32::MIN, -1).is_err());
    }
}

fn main() {}
