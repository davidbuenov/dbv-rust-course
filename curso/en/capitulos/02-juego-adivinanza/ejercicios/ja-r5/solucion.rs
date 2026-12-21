fn pista(intento: u32, secreto: u32) -> &'static str {
    if intento < secreto {
        "menor"
    } else if intento > secreto {
        "mayor"
    } else {
        "acierto"
    }
}
