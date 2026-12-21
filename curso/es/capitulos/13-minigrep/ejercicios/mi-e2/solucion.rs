fn contar(consulta: &str, contenido: &str) -> usize {
    if consulta.is_empty() {
        return 0;
    }
    contenido.matches(consulta).count()
}
