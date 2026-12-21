use std::cmp::Ordering;

fn pista(intento: u32, secreto: u32) -> &'static str {
    match intento.cmp(&secreto) {
        Ordering::Less => "menor",
        Ordering::Greater => "mayor",
        Ordering::Equal => "acierto",
    }
}
