macro_rules! minimo {
    ($x:expr) => ($x);
    ($x:expr, $($resto:expr),+) => {{
        let a = $x;
        let b = minimo!($($resto),+);
        if a < b { a } else { b }
    }};
}

fn menor_de_tres(a: i32, b: i32, c: i32) -> i32 {
    minimo!(a, b, c)
}
