#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn casos() {
        let v = ["main", "doc-*"];
        let p = ["core:window:allow-destroy"];
        assert!(permitido(&v, &p, "main", "core:window:allow-destroy"));
        assert!(permitido(&v, &p, "doc-12", "core:window:allow-destroy"));
        assert!(!permitido(&v, &p, "ajustes", "core:window:allow-destroy"));
        assert!(!permitido(&v, &p, "main", "core:window:allow-close"));
        assert!(!permitido(&v, &p, "main2", "core:window:allow-destroy"));
    }
}

fn main() {}
