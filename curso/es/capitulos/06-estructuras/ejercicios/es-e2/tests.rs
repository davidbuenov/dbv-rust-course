#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ingresa_y_retira() {
        let mut c = CuentaBancaria::nueva();
        c.ingresar(100);
        assert_eq!(c.retirar(30), Ok(()));
        assert_eq!(c.saldo(), 70);
    }

    #[test]
    fn no_deja_saldo_negativo() {
        let mut c = CuentaBancaria::nueva();
        c.ingresar(10);
        assert!(c.retirar(11).is_err());
        assert_eq!(c.saldo(), 10);
    }
}

fn main() {}
