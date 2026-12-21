fn leer_limitado(datos: &[u8], maximo: usize) -> Result<&[u8], String> {
    if datos.len() > maximo {
        return Err(format!("{} bytes superan el máximo de {}", datos.len(), maximo));
    }
    Ok(datos)
}
