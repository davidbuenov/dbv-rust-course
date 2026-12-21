fn es_bisiesto(anio: u32) -> bool {
    (anio % 4 == 0 && anio % 100 != 0) || anio % 400 == 0
}
