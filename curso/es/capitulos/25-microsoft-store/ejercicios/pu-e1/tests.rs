#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn coinciden() {
        let a = Identidad { nombre_paquete: "A.B", editor: "CN=X", nombre_visible: "App" };
        let b = Identidad { nombre_paquete: "A.B", editor: "CN=X", nombre_visible: "App" };
        assert!(diferencias(&a, &b).is_empty());
    }

    #[test]
    fn difieren() {
        let a = Identidad { nombre_paquete: "A.B", editor: "CN=X", nombre_visible: "app" };
        let b = Identidad { nombre_paquete: "A.C", editor: "CN=X", nombre_visible: "App" };
        assert_eq!(diferencias(&a, &b), vec!["nombre_paquete", "nombre_visible"]);
    }
}

fn main() {}
