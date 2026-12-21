#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cuenta() {
        let mut c = crear_contador();
        assert_eq!(c(), 1);
        assert_eq!(c(), 2);
        assert_eq!(c(), 3);
    }

    #[test]
    fn son_independientes() {
        let mut a = crear_contador();
        let mut b = crear_contador();
        a();
        assert_eq!(b(), 1);
    }
}

fn main() {}
