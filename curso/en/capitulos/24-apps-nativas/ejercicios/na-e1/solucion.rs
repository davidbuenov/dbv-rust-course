fn encaja(patron: &str, etiqueta: &str) -> bool {
    match patron.strip_suffix('*') {
        Some(prefijo) => etiqueta.starts_with(prefijo),
        None => patron == etiqueta,
    }
}

fn permitido(ventanas: &[&str], permisos: &[&str], etiqueta: &str, permiso: &str) -> bool {
    ventanas.iter().any(|p| encaja(p, etiqueta)) && permisos.contains(&permiso)
}
