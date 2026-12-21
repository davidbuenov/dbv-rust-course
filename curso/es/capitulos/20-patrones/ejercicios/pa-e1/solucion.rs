fn cuadrante(x: i32, y: i32) -> &'static str {
    match (x, y) {
        (0, 0) => "origen",
        (0, _) | (_, 0) => "eje",
        (x, y) if x > 0 && y > 0 => "I",
        (x, y) if x < 0 && y > 0 => "II",
        (x, y) if x < 0 && y < 0 => "III",
        _ => "IV",
    }
}
