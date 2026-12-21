#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn se_puede_usar_dos_veces() {
        let r = Rectangulo { ancho: 3, alto: 4 };
        assert_eq!(r.area(), 12);
        assert_eq!(r.area(), 12);
    }
}

fn main() {}
