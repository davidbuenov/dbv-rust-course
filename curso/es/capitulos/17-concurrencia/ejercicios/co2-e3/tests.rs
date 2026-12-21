#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cuenta_todo() {
        assert_eq!(contar(4, 250), 1000);
        assert_eq!(contar(0, 10), 0);
        assert_eq!(contar(3, 0), 0);
    }
}

fn main() {}
