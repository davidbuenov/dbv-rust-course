#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn indice_valido() {
        let v = [10, 20, 30];
        assert_eq!(obtener(&v, 0), Some(10));
        assert_eq!(obtener(&v, 2), Some(30));
    }

    #[test]
    fn indice_fuera_de_rango() {
        let v = [10, 20, 30];
        assert_eq!(obtener(&v, 3), None);
        assert_eq!(obtener(&v, 1000), None);
        assert_eq!(obtener(&[], 0), None);
    }
}

fn main() {}
