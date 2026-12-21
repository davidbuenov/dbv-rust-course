#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn valores() {
        assert_eq!(valor_en_centimos(&Moneda::Uno), 1);
        assert_eq!(valor_en_centimos(&Moneda::Cincuenta), 50);
        assert_eq!(valor_en_centimos(&Moneda::Euro), 100);
    }
}

fn main() {}
