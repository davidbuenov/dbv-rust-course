#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lee() {
        let e = Estado(Mutex::new(7));
        assert_eq!(leer(&e), Ok(7));
    }

    #[test]
    fn con_cerrojo_envenenado_devuelve_error() {
        let e = std::sync::Arc::new(Estado(Mutex::new(1)));
        let e2 = std::sync::Arc::clone(&e);
        let _ = std::thread::spawn(move || {
            let _g = e2.0.lock();
            panic!("envenenar");
        })
        .join();
        assert_eq!(leer(&e), Err(String::from("estado corrupto")));
    }
}

fn main() {}
