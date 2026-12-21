fn sin_prefijo_verbatim(ruta: &str) -> String {
    if let Some(resto) = ruta.strip_prefix("\\\\?\\UNC\\") {
        return format!("\\\\{resto}");
    }
    match ruta.strip_prefix("\\\\?\\") {
        Some(resto) => resto.to_string(),
        None => ruta.to_string(),
    }
}
