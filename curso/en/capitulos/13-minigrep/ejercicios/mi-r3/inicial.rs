fn buscar_sin_mayusculas<'a>(consulta: &str, contenido: &'a str) -> Vec<&'a str> {
    contenido
        .lines()
        .filter(|l| l.contains(consulta))
        .collect()
}
