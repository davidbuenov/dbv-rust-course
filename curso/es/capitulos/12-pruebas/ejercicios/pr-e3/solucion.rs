fn es_palindromo(t: &str) -> bool {
    let limpio: Vec<char> = t
        .chars()
        .filter(|c| c.is_alphanumeric())
        .flat_map(|c| c.to_lowercase())
        .collect();
    limpio.iter().eq(limpio.iter().rev())
}
