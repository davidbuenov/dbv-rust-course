#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn quita_repetidos() {
        assert_eq!(sin_repetidos(&[3, 1, 3, 2, 1]), vec![3, 1, 2]);
        assert_eq!(sin_repetidos(&[]), Vec::<i32>::new());
    }
}

fn main() {}
