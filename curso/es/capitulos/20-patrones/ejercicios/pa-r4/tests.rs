#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn casos() {
        assert_eq!(categoria(-3), "negativo");
        assert_eq!(categoria(3), "pocos");
        assert_eq!(categoria(7), "algunos");
        assert_eq!(categoria(10), "muchos");
    }
}

fn main() {}
