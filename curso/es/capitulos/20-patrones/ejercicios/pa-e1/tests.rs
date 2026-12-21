#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn casos() {
        assert_eq!(cuadrante(0, 0), "origen");
        assert_eq!(cuadrante(3, 0), "eje");
        assert_eq!(cuadrante(0, -2), "eje");
        assert_eq!(cuadrante(1, 1), "I");
        assert_eq!(cuadrante(-1, 1), "II");
        assert_eq!(cuadrante(-1, -1), "III");
        assert_eq!(cuadrante(1, -1), "IV");
    }
}

fn main() {}
