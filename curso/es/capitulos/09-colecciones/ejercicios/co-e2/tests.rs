#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cuenta() {
        let m = frecuencias("Hola hola MUNDO");
        assert_eq!(m.get("hola"), Some(&2));
        assert_eq!(m.get("mundo"), Some(&1));
        assert_eq!(m.get("adios"), None);
    }
}

fn main() {}
