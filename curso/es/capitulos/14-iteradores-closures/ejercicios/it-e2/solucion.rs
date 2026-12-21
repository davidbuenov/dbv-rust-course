fn producto_impares(v: &[i64]) -> i64 {
    v.iter().filter(|n| *n % 2 != 0).product()
}
