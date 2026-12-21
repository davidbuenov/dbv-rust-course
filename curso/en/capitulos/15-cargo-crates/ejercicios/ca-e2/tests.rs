#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lee() {
        assert_eq!(
            dependencia("serde = \"1.0\""),
            Some((String::from("serde"), String::from("1.0")))
        );
    }

    #[test]
    fn no_es_dependencia() {
        assert_eq!(dependencia("[dependencies]"), None);
        assert_eq!(dependencia("= \"1.0\""), None);
    }
}

fn main() {}
