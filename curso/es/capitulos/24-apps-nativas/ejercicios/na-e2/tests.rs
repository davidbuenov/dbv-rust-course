#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn quita_prefijos() {
        assert_eq!(sin_prefijo_verbatim("\\\\?\\C:\\datos"), "C:\\datos");
        assert_eq!(
            sin_prefijo_verbatim("\\\\?\\UNC\\servidor\\carpeta"),
            "\\\\servidor\\carpeta"
        );
    }

    #[test]
    fn sin_prefijo_no_cambia() {
        assert_eq!(sin_prefijo_verbatim("C:\\datos"), "C:\\datos");
        assert_eq!(sin_prefijo_verbatim("/home/yo"), "/home/yo");
    }
}

fn main() {}
