#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn conversiones() {
        assert_eq!(a_fahrenheit(Celsius(0.0)).0, 32.0);
        assert_eq!(a_fahrenheit(Celsius(100.0)).0, 212.0);
    }
}

fn main() {}
