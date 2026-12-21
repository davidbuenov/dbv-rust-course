fn primero_mayor(v: &[i32]) -> Option<i32> {
    v.iter().find(|n| **n > 10).copied()
}
