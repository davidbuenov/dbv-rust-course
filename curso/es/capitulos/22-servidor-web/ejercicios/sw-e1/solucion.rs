fn parsear_peticion(l: &str) -> Option<(String, String)> {
    let partes: Vec<&str> = l.split_whitespace().collect();
    if partes.len() != 3 {
        return None;
    }
    Some((partes[0].to_string(), partes[1].to_string()))
}
