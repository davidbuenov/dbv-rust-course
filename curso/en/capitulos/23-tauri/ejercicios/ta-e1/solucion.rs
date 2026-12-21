fn saludar(nombre: &str) -> Result<String, String> {
    let n = nombre.trim();
    if n.is_empty() {
        return Err(String::from("el nombre está vacío"));
    }
    if n.chars().count() > 40 {
        return Err(String::from("el nombre es demasiado largo"));
    }
    Ok(format!("Hola, {n}"))
}
