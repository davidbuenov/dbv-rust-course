struct CuentaBancaria { saldo: u64 }

impl CuentaBancaria {
    fn nueva() -> Self {
        Self { saldo: 0 }
    }

    fn ingresar(&mut self, cantidad: u64) {
        self.saldo += cantidad;
    }

    fn retirar(&mut self, cantidad: u64) -> Result<(), String> {
        if cantidad > self.saldo {
            return Err(format!("saldo insuficiente: {} < {}", self.saldo, cantidad));
        }
        self.saldo -= cantidad;
        Ok(())
    }

    fn saldo(&self) -> u64 {
        self.saldo
    }
}
