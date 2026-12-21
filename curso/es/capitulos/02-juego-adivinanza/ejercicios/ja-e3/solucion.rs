fn intentos_hasta_acertar(secreto: u32, jugadas: &[&str]) -> Option<usize> {
    let mut intentos = 0;
    for texto in jugadas {
        let numero: u32 = match texto.trim().parse() {
            Ok(n) => n,
            Err(_) => continue,
        };
        intentos += 1;
        if numero == secreto {
            return Some(intentos);
        }
    }
    None
}
