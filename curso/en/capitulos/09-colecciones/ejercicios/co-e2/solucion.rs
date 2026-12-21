use std::collections::HashMap;

fn frecuencias(texto: &str) -> HashMap<String, u32> {
    let mut m = HashMap::new();
    for p in texto.split_whitespace() {
        *m.entry(p.to_lowercase()).or_insert(0) += 1;
    }
    m
}
