fn pista(intento: u32, secreto: u32) -> &'static str {
    if intento < secreto {
        "mayor"
    } else if intento > secreto {
        "menor"
    } else {
        "acierto"
    }
}
