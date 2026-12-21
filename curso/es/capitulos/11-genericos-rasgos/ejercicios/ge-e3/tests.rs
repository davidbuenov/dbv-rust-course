#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn compara() {
        assert_eq!(mas_larga("rust", "ferrocarril"), "ferrocarril");
        assert_eq!(mas_larga("abc", "xyz"), "abc");
        assert_eq!(mas_larga("largo", "ya"), "largo");
    }
}

fn main() {}
