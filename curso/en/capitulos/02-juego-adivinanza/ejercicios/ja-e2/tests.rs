#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lee_un_numero() {
        assert_eq!(leer_numero("42"), Some(42));
    }

    #[test]
    fn ignora_espacios_y_salto_de_linea() {
        assert_eq!(leer_numero("  7 \n"), Some(7));
    }

    #[test]
    fn rechaza_lo_que_no_es_numero() {
        assert_eq!(leer_numero("abc"), None);
        assert_eq!(leer_numero(""), None);
        assert_eq!(leer_numero("-3"), None);
    }
}

fn main() {}
