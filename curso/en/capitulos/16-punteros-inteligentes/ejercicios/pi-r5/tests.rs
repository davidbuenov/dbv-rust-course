#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ve_sin_copiar() {
        let p = Pila { items: vec![String::from("a"), String::from("b")] };
        let c: Option<&String> = p.ver_cima();
        assert_eq!(c.map(|s| s.as_str()), Some("b"));
    }
}

fn main() {}
