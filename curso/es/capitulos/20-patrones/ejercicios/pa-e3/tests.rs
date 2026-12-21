#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn suma() {
        assert_eq!(suma_pila(vec![1, 2, 3]), 6);
        assert_eq!(suma_pila(vec![]), 0);
    }
}

fn main() {}
