#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn producto() {
        assert_eq!(producto_impares(&[1, 2, 3, 4, 5]), 15);
        assert_eq!(producto_impares(&[2, 4]), 1);
        assert_eq!(producto_impares(&[-3, 5]), -15);
    }
}

fn main() {}
