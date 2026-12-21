#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn bien() {
        assert_eq!(
            parsear_peticion("GET /hola HTTP/1.1"),
            Some((String::from("GET"), String::from("/hola")))
        );
    }

    #[test]
    fn mal() {
        assert_eq!(parsear_peticion("GET /hola"), None);
        assert_eq!(parsear_peticion(""), None);
        assert_eq!(parsear_peticion("GET / HTTP/1.1 extra"), None);
    }
}

fn main() {}
