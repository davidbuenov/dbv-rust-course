struct Empleado {
    nombre: String,
    base: f64,
    extra: Option<f64>,
}

impl Empleado {
    fn sueldo(&self) -> f64 {
        self.base + self.extra.unwrap_or(0.0)
    }
}
