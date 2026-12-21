#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ciclo() {
        let s = Semaforo::Rojo;
        assert_eq!(s.segundos(), 30);
        let s = s.siguiente();
        assert_eq!(s.segundos(), 25);
        let s = s.siguiente();
        assert_eq!(s.segundos(), 5);
        let s = s.siguiente();
        assert_eq!(s.segundos(), 30);
    }
}

fn main() {}
