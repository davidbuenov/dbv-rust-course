fn pendientes(hechos: &[bool]) -> Vec<usize> {
    hechos
        .iter()
        .enumerate()
        .filter(|(_, h)| !**h)
        .map(|(i, _)| i + 1)
        .collect()
}
