fn sumar_lista(v: &[&str]) -> Result<i32, String> {
    let mut total = 0;
    for t in v {
        let n: i32 = t.trim().parse().map_err(|_| format!("«{t}» no es número"))?;
        total += n;
    }
    Ok(total)
}
