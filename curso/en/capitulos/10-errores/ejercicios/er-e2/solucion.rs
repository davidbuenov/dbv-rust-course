#[derive(Debug, PartialEq)]
enum ErrorRaiz {
    Negativo,
    NoEntera,
}

fn raiz_entera(n: i32) -> Result<i32, ErrorRaiz> {
    if n < 0 {
        return Err(ErrorRaiz::Negativo);
    }
    let n = n as i64;
    let mut r: i64 = 0;
    while r * r < n {
        r += 1;
    }
    if r * r == n {
        Ok(r as i32)
    } else {
        Err(ErrorRaiz::NoEntera)
    }
}
