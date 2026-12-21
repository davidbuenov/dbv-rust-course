type Resultado<T> = Result<T, String>;

fn dividir(a: i32, b: i32) -> Resultado<i32> {
    a.checked_div(b).ok_or_else(|| String::from("división inválida"))
}
