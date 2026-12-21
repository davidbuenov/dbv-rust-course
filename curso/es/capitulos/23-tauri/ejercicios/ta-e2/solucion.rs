use std::sync::Mutex;

struct Contador { n: Mutex<u32> }

impl Contador {
    fn nuevo() -> Self {
        Contador { n: Mutex::new(0) }
    }

    fn incrementar(&self) -> Result<u32, String> {
        let mut n = self.n.lock().map_err(|_| String::from("estado corrupto"))?;
        *n += 1;
        Ok(*n)
    }

    fn valor(&self) -> Result<u32, String> {
        let n = self.n.lock().map_err(|_| String::from("estado corrupto"))?;
        Ok(*n)
    }
}
