#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn numera() {
        let r = buscar_con_numero("a", "uno\ndos\ntres\ncasa");
        assert_eq!(r, vec![(4, String::from("casa"))]);
    }

    #[test]
    fn varias() {
        let r = buscar_con_numero("o", "uno\ndos\ntres");
        assert_eq!(r.len(), 2);
        assert_eq!(r[0].0, 1);
    }
}

fn main() {}
