fn primer_par(v: &[i32]) -> Option<i32> {
    v.iter().find(|n| *n % 2 == 0).copied()
}
