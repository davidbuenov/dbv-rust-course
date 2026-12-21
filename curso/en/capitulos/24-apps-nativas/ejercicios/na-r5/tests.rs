#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn detecta_variantes() {
        assert!(es_de_tienda("C:\\Program Files\\WindowsApps\\X\\app.exe"));
        assert!(es_de_tienda("c:\\program files\\windowsapps\\x\\app.exe"));
    }

    #[test]
    fn instalacion_normal() {
        assert!(!es_de_tienda("C:\\Users\\yo\\AppData\\Local\\App\\app.exe"));
    }
}

fn main() {}
