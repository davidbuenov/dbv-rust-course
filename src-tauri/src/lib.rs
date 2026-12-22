// =============================================================================
// dbv-rust-course — Punto de entrada de la aplicación Tauri
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================

// IA integrada y OPCIONAL (ver docs/IA.md). Solo escritorio: en móvil no hay `keyring`, ni procesos
// hijos para los agentes ACP. Sin ninguna IA conectada no se carga nada (cero huella).
#[cfg(desktop)]
pub mod ai;
// Ejecutor local del código del alumno con `rustc` (REQ-10). Solo escritorio: en móvil no hay procesos hijos.
#[cfg(desktop)]
pub mod runner;
// Servidor MCP de la app para el agente de IA (REQ-29): herramientas, canal local con la ventana y servidor por stdio.
#[cfg(desktop)]
pub mod mcp;
#[cfg(desktop)]
pub mod mcp_app;
#[cfg(desktop)]
pub mod mcp_bridge;
#[cfg(desktop)]
pub mod mcp_tools;
// Exportar e importar el progreso (REQ-35): el diálogo se abre en Rust, la ventana no recibe permisos de ficheros.
#[cfg(desktop)]
pub mod progreso_fichero;
// Menú en la barra del sistema de macOS (REQ-44): la descripción es multiplataforma; pintarlo, solo en macOS (y en tests).
#[cfg(desktop)]
pub mod native_menu;
#[cfg(any(target_os = "macos", all(desktop, test)))]
pub mod macos_menu;

use std::path::{Path, PathBuf};

use tauri::Manager;

/// Crea (si no existe) la carpeta donde vivirán los ficheros de los ejercicios del alumno y la devuelve.
/// Es la «carpeta de trabajo» de la IA: confina lo que puede leer y proponer (RNF-IA.3).
///
/// @spec RNF-IA.3
fn ensure_exercise_workspace(dir: &Path) -> Result<PathBuf, String> {
    std::fs::create_dir_all(dir).map_err(|e| format!("no se pudo crear la carpeta de ejercicios: {e}"))?;
    Ok(dir.to_path_buf())
}

/// Carpeta de ejercicios del alumno (en los datos de la aplicación, nunca junto al ejecutable).
#[tauri::command]
fn exercise_workspace(app: tauri::AppHandle) -> Result<String, String> {
    let base = app.path().app_data_dir().map_err(|e| e.to_string())?;
    ensure_exercise_workspace(&base.join("ejercicios")).map(|dir| dir.to_string_lossy().into_owned())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[allow(unused_mut)]
    let mut builder = tauri::Builder::default().plugin(tauri_plugin_opener::init()).plugin(tauri_plugin_dialog::init());

    #[cfg(desktop)]
    {
        builder = builder.manage(ai::AiState::default()).manage(ai::acp::AcpState::default()).manage(runner::RunnerState::default()).manage(native_menu::NativeMenuState::default());
    }

    builder
        .invoke_handler(tauri::generate_handler![
            exercise_workspace,
            #[cfg(desktop)]
            native_menu::set_native_menu,
            #[cfg(desktop)]
            progreso_fichero::progreso_exportar,
            #[cfg(desktop)]
            progreso_fichero::progreso_importar,
            #[cfg(desktop)]
            runner::runner_detect,
            #[cfg(desktop)]
            runner::runner_explain,
            #[cfg(desktop)]
            runner::runner_clippy,
            #[cfg(desktop)]
            runner::runner_run,
            #[cfg(desktop)]
            runner::runner_cancel,
            #[cfg(desktop)]
            runner::runner_run_cargo,
            #[cfg(desktop)]
            runner::runner_has_cargo,
            #[cfg(desktop)]
            mcp_app::mcp_reply,
            #[cfg(desktop)]
            mcp_app::mcp_server_spec,
            #[cfg(desktop)]
            runner::runner_send_input,
            #[cfg(desktop)]
            runner::runner_close_input,
            #[cfg(desktop)]
            ai::commands::ai_connections,
            #[cfg(desktop)]
            ai::commands::ai_save_connection,
            #[cfg(desktop)]
            ai::commands::ai_delete_connection,
            #[cfg(desktop)]
            ai::commands::ai_set_preferences,
            #[cfg(desktop)]
            ai::commands::ai_providers,
            #[cfg(desktop)]
            ai::commands::ai_detect,
            #[cfg(desktop)]
            ai::commands::ai_list_models,
            #[cfg(desktop)]
            ai::commands::ai_list_agent_models,
            #[cfg(desktop)]
            ai::commands::ai_model_info,
            #[cfg(desktop)]
            ai::commands::ai_chat,
            #[cfg(desktop)]
            ai::commands::ai_cancel,
            #[cfg(desktop)]
            ai::commands::ai_check_proposal,
            #[cfg(desktop)]
            ai::commands::ai_project_state_load,
            #[cfg(desktop)]
            ai::commands::ai_project_state_save,
            #[cfg(desktop)]
            ai::files::ai_list_files,
            #[cfg(desktop)]
            ai::files::ai_read_file,
            #[cfg(desktop)]
            ai::files::ai_search_files,
            #[cfg(desktop)]
            ai::files::ai_write_file,
            #[cfg(desktop)]
            ai::files::ai_delete_created,
            #[cfg(desktop)]
            ai::attachments::ai_read_attachment,
            #[cfg(desktop)]
            ai::attachments::ai_save_clipboard_image,
            #[cfg(desktop)]
            ai::acp::acp_start,
            #[cfg(desktop)]
            ai::acp::acp_request,
            #[cfg(desktop)]
            ai::acp::acp_notify,
            #[cfg(desktop)]
            ai::acp::acp_respond,
            #[cfg(desktop)]
            ai::acp::acp_stop,
            #[cfg(desktop)]
            ai::acp::acp_snapshot,
            #[cfg(desktop)]
            ai::acp::acp_changes,
        ])
        .setup(|app| {
            #[cfg(target_os = "macos")]
            macos_menu::setup(app)?;
            #[cfg(desktop)]
            {
                // Un fallo aquí no impide usar el curso: solo deja sin herramientas al agente (REQ-29).
                match mcp_app::start(app.handle()) {
                    Ok(state) => {
                        app.manage(state);
                    }
                    Err(reason) => eprintln!("servidor MCP desactivado: {reason}"),
                }
            }
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|_app, _event| {
            #[cfg(desktop)]
            if let tauri::RunEvent::Exit = _event {
                mcp_app::stop(tauri::Manager::try_state::<mcp_app::McpState>(_app).as_deref());
            }
        });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn exercise_workspace_is_created_once_and_keeps_its_files() {
        let base = tempfile::tempdir().unwrap();
        let dir = base.path().join("ejercicios");
        ensure_exercise_workspace(&dir).unwrap();
        assert!(dir.is_dir());
        // Una segunda llamada no pisa lo que el alumno haya escrito.
        std::fs::write(dir.join("c01.rs"), "mío").unwrap();
        ensure_exercise_workspace(&dir).unwrap();
        assert_eq!(std::fs::read_to_string(dir.join("c01.rs")).unwrap(), "mío");
    }
}
