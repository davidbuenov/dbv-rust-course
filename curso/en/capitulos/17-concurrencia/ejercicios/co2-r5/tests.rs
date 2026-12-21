#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn suma() {
        assert_eq!(sumar_en_hilos(vec![1, 2, 3, 4]), 10);
        assert_eq!(sumar_en_hilos(vec![]), 0);
    }
}

fn main() {}
