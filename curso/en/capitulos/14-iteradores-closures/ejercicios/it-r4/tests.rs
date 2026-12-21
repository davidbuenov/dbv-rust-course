#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn suma() {
        assert_eq!(suma_de_cuadrados_pares(&[1, 2, 3, 4]), 20);
        assert_eq!(suma_de_cuadrados_pares(&[]), 0);
    }
}

fn main() {}
