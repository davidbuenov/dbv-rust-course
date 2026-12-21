fn buscar_con_numero(consulta: &str, contenido: &str) -> Vec<(usize, String)> {
    contenido
        .lines()
        .enumerate()
        .filter(|(_, l)| l.contains(consulta))
        .map(|(i, l)| (i + 1, l.to_string()))
        .collect()
}
