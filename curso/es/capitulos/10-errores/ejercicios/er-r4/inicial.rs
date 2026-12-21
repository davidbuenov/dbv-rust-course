fn primero_mayor(v: &[i32]) -> i32 {
    *v.iter().find(|n| **n > 10).unwrap()
}
