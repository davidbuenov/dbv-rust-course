#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn casos() {
        assert_eq!(pendientes(&[true, false, true, false]), vec![2, 4]);
        assert!(pendientes(&[true, true]).is_empty());
        assert!(pendientes(&[]).is_empty());
    }
}

fn main() {}
