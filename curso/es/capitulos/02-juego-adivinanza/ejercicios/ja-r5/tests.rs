#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn intento_pequeno_es_menor() {
        assert_eq!(pista(3, 7), "menor");
    }

    #[test]
    fn intento_grande_es_mayor() {
        assert_eq!(pista(9, 7), "mayor");
    }

    #[test]
    fn igual_es_acierto() {
        assert_eq!(pista(7, 7), "acierto");
    }
}

fn main() {}
