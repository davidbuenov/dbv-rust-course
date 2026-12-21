mod fisica {
    pub struct Temperatura {
        kelvin: f64,
    }

    impl Temperatura {
        pub fn nueva(kelvin: f64) -> Option<Temperatura> {
            if kelvin < 0.0 {
                None
            } else {
                Some(Temperatura { kelvin })
            }
        }

        pub fn kelvin(&self) -> f64 {
            self.kelvin
        }
    }
}
use fisica::Temperatura;
