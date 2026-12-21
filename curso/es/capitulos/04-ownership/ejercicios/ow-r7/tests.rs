#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn el_texto_sigue_siendo_nuestro() {
        let nombre = String::from("Ana");
        assert_eq!(longitud(&nombre), 3);
        assert_eq!(nombre, "Ana");
    }

    #[test]
    fn tambien_vale_un_literal() {
        assert_eq!(longitud("Rust"), 4);
    }
}

fn main() {}
