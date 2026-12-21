fn parsear_edad(texto: &str) -> Result<u8, String> {
    let edad: u8 = texto
        .trim()
        .parse()
        .map_err(|_| format!("«{}» no es una edad", texto.trim()))?;
    if edad > 150 {
        return Err(format!("{edad} no es una edad creíble"));
    }
    Ok(edad)
}
