#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn edades_validas() {
        assert_eq!(parsear_edad("34"), Ok(34));
        assert_eq!(parsear_edad(" 7\n"), Ok(7));
        assert_eq!(parsear_edad("150"), Ok(150));
    }

    #[test]
    fn lo_que_no_es_una_edad() {
        assert!(parsear_edad("abc").is_err());
        assert!(parsear_edad("-1").is_err());
        assert!(parsear_edad("").is_err());
    }

    #[test]
    fn fuera_de_rango() {
        assert!(parsear_edad("151").is_err());
        assert!(parsear_edad("200").is_err());
        assert!(parsear_edad("300").is_err());
    }
}

fn main() {}
