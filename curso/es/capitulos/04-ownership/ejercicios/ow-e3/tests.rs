#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn anade_al_final() {
        let v = vec![1, 2];
        let v = agregar(v, 3);
        assert_eq!(v, vec![1, 2, 3]);
    }

    #[test]
    fn desde_un_vector_vacio() {
        assert_eq!(agregar(Vec::new(), 9), vec![9]);
    }
}

fn main() {}
