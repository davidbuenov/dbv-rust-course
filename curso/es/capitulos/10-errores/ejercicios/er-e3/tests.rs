#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn suma() {
        assert_eq!(sumar_lista(&["1", " 2", "3 "]), Ok(6));
        assert_eq!(sumar_lista(&[]), Ok(0));
    }

    #[test]
    fn se_detiene() {
        assert!(sumar_lista(&["1", "x", "3"]).is_err());
    }
}

fn main() {}
