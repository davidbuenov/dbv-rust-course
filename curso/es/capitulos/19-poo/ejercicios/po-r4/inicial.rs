#[derive(Debug, PartialEq)]
enum Estado { Borrador, Revision, Publicada }

struct Entrada { estado: Estado }

impl Entrada {
    fn publicar(&mut self) {
        self.estado = Estado::Publicada;
    }
}
