#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn casos() {
        assert_eq!(validar("hola"), Ok(()));
        assert_eq!(validar(""), Err(String::from("vacío")));
        assert_eq!(validar("12345678901"), Err(String::from("demasiado largo: 11")));
    }
}

fn main() {}
