fn respuesta(metodo: &str, ruta: &str) -> (u16, &'static str) {
    if metodo != "GET" {
        return (405, "METHOD NOT ALLOWED");
    }
    if ruta == "/" {
        (200, "OK")
    } else {
        (404, "NOT FOUND")
    }
}
