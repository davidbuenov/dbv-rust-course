use std::sync::Mutex;

struct Estado(Mutex<u32>);

fn leer(e: &Estado) -> Result<u32, String> {
    Ok(*e.0.lock().unwrap())
}
