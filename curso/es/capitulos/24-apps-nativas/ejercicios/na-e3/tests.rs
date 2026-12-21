#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn casos() {
        assert_eq!(rafagas(&[], 150), 0);
        assert_eq!(rafagas(&[5], 150), 1);
        assert_eq!(rafagas(&[0, 20, 45, 900], 150), 2);
        assert_eq!(rafagas(&[10, 30, 60, 400, 420], 150), 2);
        assert_eq!(rafagas(&[0, 200, 400], 150), 3);
    }
}

fn main() {}
