#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn el_agua_hierve_a_212() {
        assert_eq!(celsius_a_fahrenheit(100.0), 212.0);
    }

    #[test]
    fn el_agua_se_congela_a_32() {
        assert_eq!(celsius_a_fahrenheit(0.0), 32.0);
    }

    #[test]
    fn menos_40_es_igual_en_las_dos_escalas() {
        assert_eq!(celsius_a_fahrenheit(-40.0), -40.0);
    }

    #[test]
    fn la_temperatura_corporal() {
        assert!((celsius_a_fahrenheit(37.0) - 98.6).abs() < 1e-9);
    }
}

fn main() {}
