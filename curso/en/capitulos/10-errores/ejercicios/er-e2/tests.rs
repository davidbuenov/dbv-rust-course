#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn casos() {
        assert_eq!(raiz_entera(49), Ok(7));
        assert_eq!(raiz_entera(0), Ok(0));
        assert_eq!(raiz_entera(10), Err(ErrorRaiz::NoEntera));
        assert_eq!(raiz_entera(-4), Err(ErrorRaiz::Negativo));
    }
}

fn main() {}
