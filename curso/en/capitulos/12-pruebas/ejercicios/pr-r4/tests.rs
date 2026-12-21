#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn doble_de_cinco() {
        assert_eq!(doble(5), 10);
    }

    #[test]
    fn doble_de_cero_y_negativos() {
        assert_eq!(doble(0), 0);
        assert_eq!(doble(-3), -6);
    }
}

fn main() {}
