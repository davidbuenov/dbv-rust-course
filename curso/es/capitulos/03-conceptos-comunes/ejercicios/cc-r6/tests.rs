#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dobla() {
        assert_eq!(doble(4), 8);
        assert_eq!(doble(-3), -6);
    }
}

fn main() {}
