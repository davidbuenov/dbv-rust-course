fn contar_a(texto: &str) -> usize {
    texto.chars().filter(|c| *c == 'a').count()
}
