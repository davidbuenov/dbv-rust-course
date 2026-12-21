#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn casos() {
        assert_eq!(respuesta("GET", "/"), (200, "OK"));
        assert_eq!(respuesta("GET", "/otra"), (404, "NOT FOUND"));
        assert_eq!(respuesta("POST", "/"), (405, "METHOD NOT ALLOWED"));
    }
}

fn main() {}
