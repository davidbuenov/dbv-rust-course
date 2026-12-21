#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn encuentra() {
        assert_eq!(primer_par(&[1, 3, 8, 10]), Some(8));
        assert_eq!(primer_par(&[-2, 5]), Some(-2));
    }

    #[test]
    fn no_hay() {
        assert_eq!(primer_par(&[1, 3, 5]), None);
        assert_eq!(primer_par(&[]), None);
    }
}

fn main() {}
