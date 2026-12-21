fn ruta_segura(ruta: &str) -> bool {
    if ruta.is_empty() || ruta.starts_with('/') || ruta.contains('\0') {
        return false;
    }
    !ruta.split('/').any(|parte| parte == "..")
}
