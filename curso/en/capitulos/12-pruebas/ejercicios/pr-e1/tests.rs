#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn casos() {
        assert!(es_bisiesto(2024));
        assert!(es_bisiesto(2000));
        assert!(!es_bisiesto(1900));
        assert!(!es_bisiesto(2023));
    }
}

fn main() {}
