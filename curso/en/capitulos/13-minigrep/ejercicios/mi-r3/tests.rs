#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ignora_mayusculas() {
        let t = "Rust\nrusty\nPython";
        assert_eq!(buscar_sin_mayusculas("RUST", t), vec!["Rust", "rusty"]);
    }
}

fn main() {}
