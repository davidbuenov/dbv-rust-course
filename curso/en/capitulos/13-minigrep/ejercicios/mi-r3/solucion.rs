fn buscar_sin_mayusculas<'a>(consulta: &str, contenido: &'a str) -> Vec<&'a str> {
    let consulta = consulta.to_lowercase();
    contenido
        .lines()
        .filter(|l| l.to_lowercase().contains(&consulta))
        .collect()
}
