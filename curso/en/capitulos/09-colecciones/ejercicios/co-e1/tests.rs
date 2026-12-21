#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn con_datos() {
        assert_eq!(media(&[1.0, 2.0, 3.0]), Some(2.0));
    }

    #[test]
    fn vacio() {
        assert_eq!(media(&[]), None);
    }
}

fn main() {}
