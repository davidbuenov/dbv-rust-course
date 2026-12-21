struct Identidad<'a> {
    nombre_paquete: &'a str,
    editor: &'a str,
    nombre_visible: &'a str,
}

fn diferencias(manifiesto: &Identidad, consola: &Identidad) -> Vec<&'static str> {
    todo!()
}
