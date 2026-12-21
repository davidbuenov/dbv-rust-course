#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn valido() {
        assert_eq!(saludar("  Ana ").unwrap(), "Hola, Ana");
    }

    #[test]
    fn invalido() {
        assert!(saludar("   ").is_err());
        assert!(saludar(&"a".repeat(41)).is_err());
        assert!(saludar(&"ñ".repeat(40)).is_ok());
    }
}

fn main() {}
