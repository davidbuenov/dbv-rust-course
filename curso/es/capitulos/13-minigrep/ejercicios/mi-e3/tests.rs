#[cfg(test)]
mod tests {
    use super::*;

    fn v(a: &[&str]) -> Vec<String> {
        a.iter().map(|s| s.to_string()).collect()
    }

    #[test]
    fn con_argumentos() {
        let c = Config::crear(&v(&["minigrep", "rust", "poema.txt"])).unwrap();
        assert_eq!(c.consulta, "rust");
        assert_eq!(c.ruta, "poema.txt");
    }

    #[test]
    fn faltan_argumentos() {
        assert!(Config::crear(&v(&["minigrep"])).is_err());
        assert!(Config::crear(&v(&[])).is_err());
    }
}

fn main() {}
