#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn desde_revision_si() {
        let mut e = Entrada { estado: Estado::Revision };
        e.publicar();
        assert_eq!(e.estado, Estado::Publicada);
    }

    #[test]
    fn desde_borrador_no() {
        let mut e = Entrada { estado: Estado::Borrador };
        e.publicar();
        assert_eq!(e.estado, Estado::Borrador);
    }
}

fn main() {}
