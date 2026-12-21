#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn casos() {
        assert_eq!(nota(4), "suspenso");
        assert_eq!(nota(5), "aprobado");
        assert_eq!(nota(8), "notable");
        assert_eq!(nota(10), "sobresaliente");
        assert_eq!(nota(11), "inválida");
    }
}

fn main() {}
