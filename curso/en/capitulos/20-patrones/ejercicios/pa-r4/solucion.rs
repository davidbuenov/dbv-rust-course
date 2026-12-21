fn categoria(n: i32) -> &'static str {
    match n {
        i32::MIN..=-1 => "negativo",
        0..=5 => "pocos",
        6..=9 => "algunos",
        _ => "muchos",
    }
}
