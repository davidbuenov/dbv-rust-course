#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn filtra() {
        assert_eq!(largos(&["ana", "luis", "pedro"], 4), vec!["LUIS", "PEDRO"]);
        assert_eq!(largos(&["ñu"], 2), vec!["ÑU"]);
    }
}

fn main() {}
