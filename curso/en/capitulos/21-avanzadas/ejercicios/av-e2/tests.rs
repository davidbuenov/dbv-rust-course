#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn casos() {
        assert_eq!(dividir(10, 2), Ok(5));
        assert!(dividir(1, 0).is_err());
        assert!(dividir(i32::MIN, -1).is_err());
    }
}

fn main() {}
