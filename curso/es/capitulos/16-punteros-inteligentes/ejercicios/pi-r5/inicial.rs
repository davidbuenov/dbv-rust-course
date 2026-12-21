struct Pila { items: Vec<String> }

impl Pila {
    fn ver_cima(&self) -> Option<String> {
        self.items.last().cloned()
    }
}
