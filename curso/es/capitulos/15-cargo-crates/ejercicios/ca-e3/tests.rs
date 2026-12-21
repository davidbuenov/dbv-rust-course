#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn casos() {
        assert!(compatible((1, 4, 2), (1, 2)));
        assert!(!compatible((1, 1, 0), (1, 2)));
        assert!(!compatible((2, 5, 0), (1, 2)));
    }
}

fn main() {}
