fn nota(n: u8) -> &'static str {
    match n {
        0..=4 => "suspenso",
        5..=6 => "aprobado",
        7..=8 => "notable",
        9..=10 => "sobresaliente",
        _ => "inválida",
    }
}
