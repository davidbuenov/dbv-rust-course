fn suma_de_cuadrados_pares(v: &[i32]) -> i32 {
    let mut total = 0;
    let mut i = 0;
    while i < v.len() - 1 {
        if v[i] % 2 == 0 {
            total += v[i] * v[i];
        }
        i += 1;
    }
    total
}
