#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn suma() {
        let v: Vec<u64> = (1..=100).collect();
        assert_eq!(suma_paralela(&v), 5050);
        assert_eq!(suma_paralela(&[]), 0);
        assert_eq!(suma_paralela(&[9]), 9);
    }
}

fn main() {}
