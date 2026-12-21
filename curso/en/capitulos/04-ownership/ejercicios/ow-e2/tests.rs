#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn modifica_el_original() {
        let mut s = String::from("hola");
        anadir_sufijo(&mut s, ", mundo");
        assert_eq!(s, "hola, mundo");
    }

    #[test]
    fn se_puede_repetir() {
        let mut s = String::new();
        anadir_sufijo(&mut s, "a");
        anadir_sufijo(&mut s, "b");
        assert_eq!(s, "ab");
    }
}

fn main() {}
