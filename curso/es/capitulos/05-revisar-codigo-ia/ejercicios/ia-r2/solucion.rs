fn primer_numero(texto: &str) -> Result<u32, String> {
    texto
        .trim()
        .parse()
        .map_err(|_| format!("«{}» no es un número", texto.trim()))
}
