use std::sync::atomic::{AtomicU64, Ordering};

static CONTADOR: AtomicU64 = AtomicU64::new(0);

fn nombre_temporal(prefijo: &str, pid: u32) -> String {
    let n = CONTADOR.fetch_add(1, Ordering::Relaxed);
    format!("{prefijo}-{pid}-{n}")
}
