#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn misma_mayor() {
        assert!(compatible((1, 4, 2), (1, 2)));
        assert!(compatible((1, 2, 0), (1, 2)));
        assert!(!compatible((1, 1, 9), (1, 2)));
    }

    #[test]
    fn otra_mayor_no_es_compatible() {
        assert!(!compatible((2, 5, 0), (1, 2)));
    }
}

fn main() {}
