// =============================================================================
// dbv-rust-course — Exportar e importar el progreso a un fichero elegido por el alumno
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// El diálogo de guardar y abrir se abre aquí, en Rust: la ventana no recibe permiso para escribir ni leer rutas
// arbitrarias (`dialog:allow-save` o `fs:*`). La ventana solo manda el texto que se exporta y recibe el texto
// importado; el formato y la versión los valida JS (`progreso.js`). Tope de 1 MB en los dos sentidos.
//
// @spec REQ-35

use std::path::{Path, PathBuf};

use tauri::AppHandle;
use tauri_plugin_dialog::DialogExt;

/// Tamaño máximo del fichero de progreso. Un progreso real ocupa unos pocos KB (los códigos guardados son lo que más
/// pesa); 1 MB deja margen y corta cualquier fichero que no sea de la app.
pub const MAX_BYTES: u64 = 1024 * 1024;

/// Escribe `contenido` en `ruta` si no supera el tope.
fn escribir_limitado(ruta: &Path, contenido: &str) -> Result<(), String> {
    if contenido.len() as u64 > MAX_BYTES {
        return Err("el progreso ocupa más de 1 MB".into());
    }
    std::fs::write(ruta, contenido).map_err(|e| format!("no se pudo guardar el fichero: {e}"))
}

/// Lee `ruta` como UTF-8 si no supera el tope.
fn leer_limitado(ruta: &Path) -> Result<String, String> {
    let tam = std::fs::metadata(ruta).map_err(|e| format!("no se pudo leer el fichero: {e}"))?.len();
    if tam > MAX_BYTES {
        return Err("el fichero ocupa más de 1 MB: no es un progreso del curso".into());
    }
    let bytes = std::fs::read(ruta).map_err(|e| format!("no se pudo leer el fichero: {e}"))?;
    String::from_utf8(bytes).map_err(|_| "el fichero no es de texto: no es un progreso del curso".into())
}

fn a_ruta(elegido: Option<tauri_plugin_dialog::FilePath>) -> Result<Option<PathBuf>, String> {
    elegido.map(|f| f.into_path().map_err(|e| format!("ruta no válida: {e}"))).transpose()
}

/// Pide dónde guardar y escribe el progreso. `Ok(None)` si el alumno cancela; si no, el nombre del fichero (sin la
/// carpeta, para el aviso). `async` para que el diálogo bloqueante no se abra en el hilo principal.
#[tauri::command]
pub async fn progreso_exportar(app: AppHandle, contenido: String, nombre: String) -> Result<Option<String>, String> {
    let elegido = app.dialog().file().add_filter("JSON", &["json"]).set_file_name(nombre).blocking_save_file();
    let ruta = a_ruta(elegido)?;
    if let Some(r) = &ruta {
        escribir_limitado(r, &contenido)?;
    }
    Ok(ruta.map(|r| r.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default()))
}

/// Pide qué fichero abrir y devuelve su texto. `Ok(None)` si el alumno cancela.
#[tauri::command]
pub async fn progreso_importar(app: AppHandle) -> Result<Option<String>, String> {
    let elegido = app.dialog().file().add_filter("JSON", &["json"]).blocking_pick_file();
    a_ruta(elegido)?.map(|r| leer_limitado(&r)).transpose()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temporal(nombre: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("dbv-progreso-{}-{nombre}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        dir.join("progreso.json")
    }

    #[test]
    fn guarda_y_lee_el_mismo_texto() {
        let ruta = temporal("ida-vuelta");
        escribir_limitado(&ruta, "{\"version\":2,\"ñ\":\"á\"}").unwrap();
        assert_eq!(leer_limitado(&ruta).unwrap(), "{\"version\":2,\"ñ\":\"á\"}");
    }

    #[test]
    fn rechaza_lo_que_pasa_de_1_mb() {
        let ruta = temporal("grande");
        let grande = "x".repeat(MAX_BYTES as usize + 1);
        assert!(escribir_limitado(&ruta, &grande).unwrap_err().contains("1 MB"));
        std::fs::write(&ruta, &grande).unwrap();
        assert!(leer_limitado(&ruta).unwrap_err().contains("1 MB"));
    }

    #[test]
    fn rechaza_un_fichero_binario() {
        let ruta = temporal("binario");
        std::fs::write(&ruta, [0xff, 0xfe, 0x00, 0x9f]).unwrap();
        assert!(leer_limitado(&ruta).unwrap_err().contains("no es de texto"));
    }
}
