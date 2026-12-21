#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cuenta_la_jugada_que_acierta() {
        assert_eq!(intentos_hasta_acertar(42, &["50", "30", "42"]), Some(3));
    }

    #[test]
    fn las_jugadas_invalidas_no_cuentan() {
        assert_eq!(intentos_hasta_acertar(42, &["hola", "50", "x", "42"]), Some(2));
    }

    #[test]
    fn si_nunca_acierta_es_none() {
        assert_eq!(intentos_hasta_acertar(42, &["1", "2"]), None);
        assert_eq!(intentos_hasta_acertar(42, &[]), None);
    }
}

fn main() {}
