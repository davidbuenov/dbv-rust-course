fn es_de_tienda(ruta_exe: &str) -> bool {
    ruta_exe.to_lowercase().contains("windowsapps")
}
