struct Hora { h: u8, m: u8 }

impl Hora {
    fn nueva(h: u8, m: u8) -> Option<Hora> {
        if h < 24 && m < 60 {
            Some(Hora { h, m })
        } else {
            None
        }
    }

    fn texto(&self) -> String {
        format!("{:02}:{:02}", self.h, self.m)
    }
}
