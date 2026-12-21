#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn permitidas() {
        assert!(ruta_segura("index.html"));
        assert!(ruta_segura("css/estilos.css"));
        assert!(ruta_segura("a..b/c"));
    }

    #[test]
    fn rechazadas() {
        assert!(!ruta_segura("../secreto"));
        assert!(!ruta_segura("css/../../secreto"));
        assert!(!ruta_segura("/etc/passwd"));
        assert!(!ruta_segura("a\0b"));
        assert!(!ruta_segura(""));
    }
}

fn main() {}
