#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cuenta() {
        let a = Rc::new(String::from("x"));
        assert_eq!(dueños(&a), 1);
        let _b = Rc::clone(&a);
        assert_eq!(dueños(&a), 2);
    }
}

fn main() {}
