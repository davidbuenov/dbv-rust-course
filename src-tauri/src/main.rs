// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    // `--mcp`: en lugar de la ventana, el servidor MCP por stdio que usa el agente de IA (REQ-29). Se decide ANTES de
    // crear nada de la interfaz.
    #[cfg(desktop)]
    {
        let args: Vec<String> = std::env::args().collect();
        if tauri_app_lib::mcp::requested(&args) {
            std::process::exit(tauri_app_lib::mcp::run(&args));
        }
    }
    tauri_app_lib::run()
}
