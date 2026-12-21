fn version(t: &str) -> Option<(u32, u32, u32)> {
    let partes: Vec<&str> = t.trim().split('.').collect();
    if partes.len() != 3 {
        return None;
    }
    let a = partes[0].parse().ok()?;
    let b = partes[1].parse().ok()?;
    let c = partes[2].parse().ok()?;
    Some((a, b, c))
}
