struct NombreTemporal { siguiente: u64 }

impl NombreTemporal {
    fn nuevo() -> Self {
        NombreTemporal { siguiente: 0 }
    }

    fn siguiente(&mut self, prefijo: &str, pid: u32) -> String {
        let n = self.siguiente;
        self.siguiente += 1;
        format!("{prefijo}-{pid}-{n}")
    }
}
