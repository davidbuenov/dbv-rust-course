fn es_bisiesto(a: u32) -> bool {
    (a % 4 == 0 && a % 100 != 0) || a % 400 == 0
}
