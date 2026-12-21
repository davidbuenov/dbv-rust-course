use std::thread;

fn sumar_en_hilos(v: Vec<u64>) -> u64 {
    let medio = v.len() / 2;
    let h = thread::spawn(|| v[..medio].iter().sum::<u64>());
    let resto: u64 = v[medio..].iter().sum();
    h.join().unwrap_or(0) + resto
}
