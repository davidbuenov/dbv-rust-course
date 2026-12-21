fn dividir(a: i32, b: i32) -> Result<i32, String> {
    a.checked_div(b)
        .ok_or_else(|| String::from("no se puede dividir"))
}
