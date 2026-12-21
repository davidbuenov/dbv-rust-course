#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn devuelve_texto() {
        assert_eq!(primera(), "hola");
    }
}

fn main() {}
