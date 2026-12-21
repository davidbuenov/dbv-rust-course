struct Identidad<'a> {
    nombre_paquete: &'a str,
    editor: &'a str,
    nombre_visible: &'a str,
}

fn diferencias(manifiesto: &Identidad, consola: &Identidad) -> Vec<&'static str> {
    let mut d = Vec::new();
    if manifiesto.nombre_paquete != consola.nombre_paquete {
        d.push("nombre_paquete");
    }
    if manifiesto.editor != consola.editor {
        d.push("editor");
    }
    if manifiesto.nombre_visible != consola.nombre_visible {
        d.push("nombre_visible");
    }
    d
}
