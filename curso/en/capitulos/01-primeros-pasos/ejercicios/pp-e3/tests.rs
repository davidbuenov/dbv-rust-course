#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pone_adornos_y_mayusculas() {
        assert_eq!(titulo("hola"), "== HOLA ==");
    }

    #[test]
    fn respeta_los_espacios_del_texto() {
        assert_eq!(titulo("curso de rust"), "== CURSO DE RUST ==");
    }
}

fn main() {}
