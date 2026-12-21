fn largos(nombres: &[&str], minimo: usize) -> Vec<String> {
    nombres
        .iter()
        .filter(|n| n.chars().count() >= minimo)
        .map(|n| n.to_uppercase())
        .collect()
}
