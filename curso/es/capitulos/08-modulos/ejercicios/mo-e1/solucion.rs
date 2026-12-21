mod contador {
    pub struct Contador {
        n: u32,
    }

    impl Contador {
        pub fn nuevo() -> Self {
            Contador { n: 0 }
        }

        pub fn subir(&mut self) {
            self.n += 1;
        }

        pub fn valor(&self) -> u32 {
            self.n
        }
    }
}
use contador::Contador;
