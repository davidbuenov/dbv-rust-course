#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn numera() {
        let mut t = NombreTemporal::nuevo();
        assert_eq!(t.siguiente("curso", 7), "curso-7-0");
        assert_eq!(t.siguiente("curso", 7), "curso-7-1");
    }
}

fn main() {}
