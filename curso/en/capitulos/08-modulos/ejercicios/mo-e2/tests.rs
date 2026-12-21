#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn valida() {
        assert_eq!(Hora::nueva(7, 5).unwrap().texto(), "07:05");
        assert_eq!(Hora::nueva(23, 59).unwrap().texto(), "23:59");
    }

    #[test]
    fn invalida() {
        assert!(Hora::nueva(24, 0).is_none());
        assert!(Hora::nueva(0, 60).is_none());
    }
}

fn main() {}
