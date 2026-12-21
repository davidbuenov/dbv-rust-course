#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn bien() {
        assert_eq!(parsear_par("3,4"), Ok((3, 4)));
        assert_eq!(parsear_par(" -1 , 7 "), Ok((-1, 7)));
    }

    #[test]
    fn mal() {
        assert!(parsear_par("34").is_err());
        assert!(parsear_par("a,4").is_err());
        assert!(parsear_par("3,").is_err());
    }
}

fn main() {}
