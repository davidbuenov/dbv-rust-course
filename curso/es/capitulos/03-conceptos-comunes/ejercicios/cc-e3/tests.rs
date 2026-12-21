#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn divisible_entre_4() {
        assert!(es_bisiesto(2024));
        assert!(!es_bisiesto(2023));
    }

    #[test]
    fn los_siglos_no_lo_son_salvo_entre_400() {
        assert!(!es_bisiesto(1900));
        assert!(es_bisiesto(2000));
    }
}

fn main() {}
