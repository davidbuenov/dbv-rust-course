#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn suma_anchos() {
        let v: Vec<Box<dyn Componente>> = vec![
            Box::new(Etiqueta(String::from("Hola"))),
            Box::new(Boton(String::from("Ok"))),
        ];
        assert_eq!(ancho_total(&v), 8);
        assert_eq!(ancho_total(&[]), 0);
    }
}

fn main() {}
