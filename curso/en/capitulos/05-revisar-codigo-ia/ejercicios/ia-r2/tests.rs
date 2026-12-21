#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lee_un_numero() {
        assert_eq!(primer_numero(" 12 "), Ok(12));
    }

    #[test]
    fn avisa_sin_caerse() {
        assert!(primer_numero("x").is_err());
        assert!(primer_numero("").is_err());
    }
}

fn main() {}
