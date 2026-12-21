#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cuenta() {
        let c = Contador::nuevo();
        assert_eq!(c.valor(), Ok(0));
        assert_eq!(c.incrementar(), Ok(1));
        assert_eq!(c.incrementar(), Ok(2));
        assert_eq!(c.valor(), Ok(2));
    }
}

fn main() {}
