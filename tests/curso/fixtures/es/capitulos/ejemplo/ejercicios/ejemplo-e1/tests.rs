#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cuenta_los_bytes() {
        assert_eq!(longitud("hola"), 4);
    }
}
