#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn saluda_por_su_nombre() {
        assert_eq!(saludo("Ana"), "Hola, Ana!");
    }

    #[test]
    fn funciona_con_otros_nombres() {
        assert_eq!(saludo("Luis"), "Hola, Luis!");
        assert_eq!(saludo(""), "Hola, !");
    }
}

fn main() {}
