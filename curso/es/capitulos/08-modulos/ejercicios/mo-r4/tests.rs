#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rechaza_menos_del_cero_absoluto() {
        assert!(Temperatura::nueva(-1.0).is_none());
    }

    #[test]
    fn acepta_el_resto() {
        let t = Temperatura::nueva(300.0).unwrap();
        assert_eq!(t.kelvin(), 300.0);
    }
}

fn main() {}
