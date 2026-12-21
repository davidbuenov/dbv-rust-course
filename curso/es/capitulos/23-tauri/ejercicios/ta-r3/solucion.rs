use std::sync::Mutex;

struct Estado(Mutex<u32>);

fn leer(e: &Estado) -> Result<u32, String> {
    let n = e.0.lock().map_err(|_| String::from("estado corrupto"))?;
    Ok(*n)
}
