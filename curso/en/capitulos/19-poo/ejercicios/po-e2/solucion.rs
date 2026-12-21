enum Semaforo { Rojo, Verde, Amarillo }

impl Semaforo {
    fn siguiente(&self) -> Semaforo {
        match self {
            Semaforo::Rojo => Semaforo::Verde,
            Semaforo::Verde => Semaforo::Amarillo,
            Semaforo::Amarillo => Semaforo::Rojo,
        }
    }

    fn segundos(&self) -> u32 {
        match self {
            Semaforo::Rojo => 30,
            Semaforo::Verde => 25,
            Semaforo::Amarillo => 5,
        }
    }
}
