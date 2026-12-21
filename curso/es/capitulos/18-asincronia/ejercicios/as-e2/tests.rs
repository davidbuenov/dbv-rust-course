#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn casos() {
        assert_eq!(recomendar(1000, true), "hilos");
        assert_eq!(recomendar(1000, false), "async");
        assert_eq!(recomendar(10, false), "hilos");
        assert_eq!(recomendar(100, false), "hilos");
    }
}

fn main() {}
