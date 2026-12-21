fn categoria(n: i32) -> &'static str {
    match n {
        0..=5 => "pocos",
        6..=9 => "algunos",
        _ => "muchos",
    }
}
