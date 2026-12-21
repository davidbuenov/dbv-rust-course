#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cuenta() {
        assert_eq!(intentos(0), 1);
        assert_eq!(intentos(3), 4);
        assert_eq!(intentos(u32::MAX), u32::MAX);
    }
}

fn main() {}
