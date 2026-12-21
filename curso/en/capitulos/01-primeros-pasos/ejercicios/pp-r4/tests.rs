#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn saluda() {
        assert_eq!(saludo("Ana"), "Hola, Ana!");
    }
}

fn main() {}
