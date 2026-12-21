#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn corta_en_el_primer_espacio() {
        assert_eq!(primera_palabra("hola mundo"), "hola");
        assert_eq!(primera_palabra("uno dos tres"), "uno");
    }

    #[test]
    fn sin_espacios_devuelve_todo() {
        assert_eq!(primera_palabra("rust"), "rust");
        assert_eq!(primera_palabra(""), "");
    }

    #[test]
    fn funciona_con_un_string() {
        let frase = String::from("buenos dias");
        assert_eq!(primera_palabra(&frase), "buenos");
    }
}

fn main() {}
