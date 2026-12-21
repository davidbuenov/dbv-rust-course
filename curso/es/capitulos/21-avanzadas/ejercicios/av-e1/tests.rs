#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn suma() {
        let a = Vec2 { x: 1.0, y: 2.0 };
        let b = Vec2 { x: 3.0, y: 4.0 };
        assert_eq!(a + b, Vec2 { x: 4.0, y: 6.0 });
    }
}

fn main() {}
