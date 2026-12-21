enum Moneda { Uno, Cinco, Diez, Cincuenta, Euro }

fn valor_en_centimos(m: &Moneda) -> u32 {
    match m {
        Moneda::Uno => 1,
        Moneda::Cinco => 5,
        Moneda::Diez => 10,
        Moneda::Cincuenta => 50,
        Moneda::Euro => 100,
    }
}
