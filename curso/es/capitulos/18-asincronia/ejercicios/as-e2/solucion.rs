fn recomendar(esperas_de_red: u32, trabajo_cpu: bool) -> &'static str {
    if trabajo_cpu {
        "hilos"
    } else if esperas_de_red > 100 {
        "async"
    } else {
        "hilos"
    }
}
