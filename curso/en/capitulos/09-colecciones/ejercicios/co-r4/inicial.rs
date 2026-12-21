fn contar_a(texto: &str) -> usize {
    let mut n = 0;
    for i in 0..texto.len() {
        if &texto[i..i + 1] == "a" {
            n += 1;
        }
    }
    n
}
