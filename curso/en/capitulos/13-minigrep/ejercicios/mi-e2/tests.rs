#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cuenta() {
        assert_eq!(contar("ab", "abab ab"), 3);
        assert_eq!(contar("x", "hola"), 0);
    }

    #[test]
    fn consulta_vacia() {
        assert_eq!(contar("", "hola"), 0);
    }
}

fn main() {}
