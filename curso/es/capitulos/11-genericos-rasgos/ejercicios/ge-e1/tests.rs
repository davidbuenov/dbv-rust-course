#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn varios_tipos() {
        assert_eq!(menor(&[3, 1, 2]), Some(1));
        assert_eq!(menor(&[2.5, 0.5]), Some(0.5));
        assert_eq!(menor::<i32>(&[]), None);
    }
}

fn main() {}
