#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn valida() {
        assert_eq!(version("1.4.2"), Some((1, 4, 2)));
        assert_eq!(version(" 0.10.0 "), Some((0, 10, 0)));
    }

    #[test]
    fn invalida() {
        assert_eq!(version("1.4"), None);
        assert_eq!(version("1.4.x"), None);
        assert_eq!(version("1.4.2.3"), None);
        assert_eq!(version(""), None);
    }
}

fn main() {}
