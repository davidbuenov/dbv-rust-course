#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn son_distintos() {
        let a = nombre_temporal("x", 1);
        let b = nombre_temporal("x", 1);
        assert_ne!(a, b);
        assert!(a.starts_with("x-1-"));
    }
}

fn main() {}
