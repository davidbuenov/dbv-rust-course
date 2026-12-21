#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn con_y_sin_extra() {
        let a = Empleado { nombre: String::from("ana"), base: 1000.0, extra: Some(200.0) };
        let b = Empleado { nombre: String::from("luis"), base: 900.0, extra: None };
        assert_eq!(a.sueldo(), 1200.0);
        assert_eq!(b.sueldo(), 900.0);
        assert_eq!(a.nombre, "ana");
    }
}

fn main() {}
