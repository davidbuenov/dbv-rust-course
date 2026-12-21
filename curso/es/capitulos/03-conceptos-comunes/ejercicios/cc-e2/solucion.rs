fn fibonacci(n: u32) -> u64 {
    let mut anterior: u64 = 0;
    let mut actual: u64 = 1;
    for _ in 0..n {
        let siguiente = anterior + actual;
        anterior = actual;
        actual = siguiente;
    }
    anterior
}
