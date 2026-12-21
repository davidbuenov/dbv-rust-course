trait Componente {
    fn ancho(&self) -> usize;
}

struct Etiqueta(String);
struct Boton(String);

impl Componente for Etiqueta {
    fn ancho(&self) -> usize {
        self.0.chars().count()
    }
}

impl Componente for Boton {
    fn ancho(&self) -> usize {
        self.0.chars().count() + 2
    }
}

fn ancho_total(c: &[Box<dyn Componente>]) -> usize {
    c.iter().map(|x| x.ancho()).sum()
}
