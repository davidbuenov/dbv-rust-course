#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cuenta() {
        let mut c = Contador::nuevo();
        c.subir();
        c.subir();
        assert_eq!(c.valor(), 2);
    }
}

fn main() {}
