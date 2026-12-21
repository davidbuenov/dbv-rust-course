#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn calcula() {
        assert_eq!(cuadrado_en_hilo(7), 49);
        assert_eq!(cuadrado_en_hilo(0), 0);
    }
}

fn main() {}
