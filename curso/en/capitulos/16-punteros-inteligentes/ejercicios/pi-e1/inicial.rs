struct Nodo { valor: i32, siguiente: Option<Box<Nodo>> }

struct Lista { cabeza: Option<Box<Nodo>> }

impl Lista {
    fn nueva() -> Self { todo!() }
    fn apilar(&mut self, v: i32) { todo!() }
    fn desapilar(&mut self) -> Option<i32> { todo!() }
    fn longitud(&self) -> usize { todo!() }
}
