use std::thread;

fn cuadrado_en_hilo(n: u64) -> u64 {
    thread::spawn(move || n * n).join().unwrap_or(0)
}
