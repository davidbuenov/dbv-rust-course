#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn casos() {
        assert_eq!(capitalizar("hola mundo"), "Hola mundo");
        assert_eq!(capitalizar(""), "");
        assert_eq!(capitalizar("élite"), "Élite");
    }
}

fn main() {}
