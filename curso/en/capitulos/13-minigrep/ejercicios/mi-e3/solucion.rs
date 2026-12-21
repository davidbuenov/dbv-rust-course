struct Config {
    consulta: String,
    ruta: String,
}

impl Config {
    fn crear(args: &[String]) -> Result<Config, String> {
        if args.len() < 3 {
            return Err(String::from("uso: minigrep <consulta> <fichero>"));
        }
        Ok(Config {
            consulta: args[1].clone(),
            ruta: args[2].clone(),
        })
    }
}
