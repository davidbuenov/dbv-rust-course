use std::collections::HashSet;

fn sin_repetidos(v: &[i32]) -> Vec<i32> {
    let mut vistos = HashSet::new();
    let mut salida = Vec::new();
    for &n in v {
        if vistos.insert(n) {
            salida.push(n);
        }
    }
    salida
}
