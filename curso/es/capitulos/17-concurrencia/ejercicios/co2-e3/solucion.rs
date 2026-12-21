use std::sync::{Arc, Mutex};
use std::thread;

fn contar(hilos: usize, veces: usize) -> usize {
    let total = Arc::new(Mutex::new(0usize));
    let mut manejadores = Vec::new();
    for _ in 0..hilos {
        let t = Arc::clone(&total);
        manejadores.push(thread::spawn(move || {
            for _ in 0..veces {
                if let Ok(mut n) = t.lock() {
                    *n += 1;
                }
            }
        }));
    }
    for m in manejadores {
        m.join().ok();
    }
    let resultado = total.lock().map(|n| *n).unwrap_or(0);
    resultado
}
