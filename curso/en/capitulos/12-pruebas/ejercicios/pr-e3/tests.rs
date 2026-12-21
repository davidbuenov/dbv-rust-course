#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn si() {
        assert!(es_palindromo("Anita lava la tina"));
        assert!(es_palindromo("a"));
        assert!(es_palindromo(""));
    }

    #[test]
    fn no() {
        assert!(!es_palindromo("hola"));
    }
}

fn main() {}
