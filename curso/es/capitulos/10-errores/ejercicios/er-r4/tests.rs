#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn encuentra() {
        assert_eq!(primero_mayor(&[1, 20, 30]), Some(20));
    }

    #[test]
    fn no_se_cae() {
        assert_eq!(primero_mayor(&[]), None);
        assert_eq!(primero_mayor(&[1, 2]), None);
    }
}

fn main() {}
