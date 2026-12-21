#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn comparten() {
        let (a, b) = contador_compartido();
        *a.borrow_mut() += 5;
        *b.borrow_mut() += 1;
        assert_eq!(*a.borrow(), 6);
        assert_eq!(*b.borrow(), 6);
    }
}

fn main() {}
