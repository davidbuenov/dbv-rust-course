#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn da_nombre_y_edad() {
        assert_eq!(ficha("Ana", 30), "Ana (30 años)");
    }

    #[test]
    fn con_otra_persona() {
        assert_eq!(ficha("Luis", 7), "Luis (7 años)");
    }
}

fn main() {}
