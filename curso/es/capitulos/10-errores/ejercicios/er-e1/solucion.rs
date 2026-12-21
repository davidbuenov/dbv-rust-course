fn parsear_par(t: &str) -> Result<(i32, i32), String> {
    let (a, b) = t
        .split_once(',')
        .ok_or_else(|| format!("«{t}» no tiene coma"))?;
    let a: i32 = a.trim().parse().map_err(|_| format!("«{}» no es número", a.trim()))?;
    let b: i32 = b.trim().parse().map_err(|_| format!("«{}» no es número", b.trim()))?;
    Ok((a, b))
}
