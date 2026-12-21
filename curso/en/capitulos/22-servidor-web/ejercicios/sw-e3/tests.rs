#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn casos() {
        assert_eq!(leer_limitado(b"abc", 3), Ok(&b"abc"[..]));
        assert!(leer_limitado(b"abcd", 3).is_err());
        assert_eq!(leer_limitado(b"", 0), Ok(&b""[..]));
    }
}

fn main() {}
