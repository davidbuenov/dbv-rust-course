fn rafagas(eventos: &[u64], espera: u64) -> usize {
    if eventos.is_empty() {
        return 0;
    }
    1 + eventos
        .windows(2)
        .filter(|p| p[1].saturating_sub(p[0]) > espera)
        .count()
}
