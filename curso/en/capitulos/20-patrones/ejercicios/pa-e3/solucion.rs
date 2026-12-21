fn suma_pila(mut pila: Vec<i32>) -> i32 {
    let mut total = 0;
    while let Some(n) = pila.pop() {
        total += n;
    }
    total
}
