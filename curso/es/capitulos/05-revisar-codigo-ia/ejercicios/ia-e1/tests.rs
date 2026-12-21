#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cuando_cabe() {
        assert_eq!(sumar_seguro(250, 5), Some(255));
        assert_eq!(sumar_seguro(0, 0), Some(0));
    }

    #[test]
    fn cuando_desborda() {
        assert_eq!(sumar_seguro(250, 10), None);
        assert_eq!(sumar_seguro(255, 1), None);
    }
}

fn main() {}
