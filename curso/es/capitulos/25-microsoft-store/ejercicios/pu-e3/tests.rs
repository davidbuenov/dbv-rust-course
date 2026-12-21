#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn casos() {
        assert_eq!(recortar("hola", 10), "hola");
        assert_eq!(recortar("hola mundo", 5), "hola…");
        assert_eq!(recortar("canción", 7), "canción");
        assert_eq!(recortar("canciones", 4), "can…");
        assert_eq!(recortar("x", 0), "");
    }
}

fn main() {}
