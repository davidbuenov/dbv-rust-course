use std::thread;

fn suma_paralela(v: &[u64]) -> u64 {
    let (a, b) = v.split_at(v.len() / 2);
    thread::scope(|s| {
        let ha = s.spawn(|| a.iter().sum::<u64>());
        let hb = s.spawn(|| b.iter().sum::<u64>());
        ha.join().unwrap_or(0) + hb.join().unwrap_or(0)
    })
}
