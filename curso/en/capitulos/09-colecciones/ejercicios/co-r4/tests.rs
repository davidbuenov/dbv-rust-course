#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cuenta() {
        assert_eq!(contar_a("banana"), 3);
    }

    #[test]
    fn con_tildes_no_se_cae() {
        assert_eq!(contar_a("canción alá"), 2);
    }
}

fn main() {}
