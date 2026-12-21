struct Celsius(f64);
struct Fahrenheit(f64);

fn a_fahrenheit(c: Celsius) -> Fahrenheit {
    Fahrenheit(c.0 * 9.0 / 5.0 + 32.0)
}
