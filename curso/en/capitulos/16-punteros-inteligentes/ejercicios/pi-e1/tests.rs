#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn apila_y_desapila() {
        let mut l = Lista::nueva();
        l.apilar(1);
        l.apilar(2);
        l.apilar(3);
        assert_eq!(l.longitud(), 3);
        assert_eq!(l.desapilar(), Some(3));
        assert_eq!(l.desapilar(), Some(2));
        assert_eq!(l.longitud(), 1);
    }

    #[test]
    fn vacia() {
        let mut l = Lista::nueva();
        assert_eq!(l.desapilar(), None);
        assert_eq!(l.longitud(), 0);
    }
}

fn main() {}
