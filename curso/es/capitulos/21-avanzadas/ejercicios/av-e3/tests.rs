#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn menor() {
        assert_eq!(menor_de_tres(3, 1, 2), 1);
        assert_eq!(menor_de_tres(-5, 0, 9), -5);
    }
}

fn main() {}
