struct Nodo { valor: i32, siguiente: Option<Box<Nodo>> }

struct Lista { cabeza: Option<Box<Nodo>> }

impl Lista {
    fn nueva() -> Self {
        Lista { cabeza: None }
    }

    fn apilar(&mut self, v: i32) {
        let antiguo = self.cabeza.take();
        self.cabeza = Some(Box::new(Nodo { valor: v, siguiente: antiguo }));
    }

    fn desapilar(&mut self) -> Option<i32> {
        self.cabeza.take().map(|n| {
            self.cabeza = n.siguiente;
            n.valor
        })
    }

    fn longitud(&self) -> usize {
        let mut n = 0;
        let mut actual = &self.cabeza;
        while let Some(nodo) = actual {
            n += 1;
            actual = &nodo.siguiente;
        }
        n
    }
}
