#[derive(Debug, PartialEq)]
enum Estado { Borrador, Revision, Publicada }

struct Entrada { estado: Estado }

impl Entrada {
    fn publicar(&mut self) {
        if self.estado == Estado::Revision {
            self.estado = Estado::Publicada;
        }
    }
}
