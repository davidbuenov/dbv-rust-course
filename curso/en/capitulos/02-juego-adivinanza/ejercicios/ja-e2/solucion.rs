fn leer_numero(texto: &str) -> Option<u32> {
    texto.trim().parse::<u32>().ok()
}
