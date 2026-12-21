enum ErrorApp {
    Vacio,
    Largo(usize),
}

impl From<ErrorApp> for String {
    fn from(e: ErrorApp) -> String {
        match e {
            ErrorApp::Vacio => String::from("vacío"),
            ErrorApp::Largo(n) => format!("demasiado largo: {n}"),
        }
    }
}

fn comprobar(t: &str) -> Result<(), ErrorApp> {
    if t.is_empty() {
        return Err(ErrorApp::Vacio);
    }
    if t.chars().count() > 10 {
        return Err(ErrorApp::Largo(t.chars().count()));
    }
    Ok(())
}

fn validar(t: &str) -> Result<(), String> {
    comprobar(t)?;
    Ok(())
}
