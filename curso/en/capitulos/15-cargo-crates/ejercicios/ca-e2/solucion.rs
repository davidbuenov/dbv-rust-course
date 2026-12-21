fn dependencia(linea: &str) -> Option<(String, String)> {
    let (nombre, version) = linea.split_once('=')?;
    let nombre = nombre.trim();
    let version = version.trim().trim_matches('"');
    if nombre.is_empty() || version.is_empty() {
        return None;
    }
    Some((nombre.to_string(), version.to_string()))
}
