fn recortar(texto: &str, maximo: usize) -> String {
    if maximo == 0 {
        return String::new();
    }
    if texto.chars().count() <= maximo {
        return texto.to_string();
    }
    let mut s: String = texto.chars().take(maximo - 1).collect();
    s.push('…');
    s
}
