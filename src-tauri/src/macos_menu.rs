// =============================================================================
// dbv-rust-course — Menú nativo de macOS
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// REQ-44: en macOS, «Herramientas» y «Preferencias» viven en la barra del sistema, no en la cabecera de la ventana. Las
// describe el DOM (`src/ui/nativeMenu.js` → `set_native_menu`); un clic emite `menu-item` con su id y la ventana pulsa
// el botón original: ninguna acción se reimplementa en Rust. Se compila también en los tests de las demás plataformas.

use tauri::menu::{CheckMenuItem, Menu, MenuItem, MenuItemKind, PredefinedMenuItem, Submenu, SubmenuBuilder};
use tauri::{App, AppHandle, Emitter, Manager, Runtime};

use crate::native_menu::{structure_signature, NativeItem, NativeMenuDef, NativeMenuSpec, NativeMenuState};

/// Prefijo de las entradas que devuelven su id a la ventana.
const DOM_PREFIX: &str = "nm:";
/// «Ajustes… ⌘,» del menú de la aplicación.
const SETTINGS_ID: &str = "menu-settings";
const MAIN_WINDOW: &str = "main";
const APP_NAME: &str = "DBV Rust desde Cero";

fn is_spanish() -> bool {
    sys_locale::get_locale().is_some_and(|locale| locale.to_lowercase().starts_with("es"))
}

/// Menú de arranque (sin Herramientas ni Preferencias, que llegan cuando carga la ventana) y sus clics.
pub fn setup<R: Runtime>(app: &App<R>) -> tauri::Result<()> {
    app.set_menu(build(app.handle(), None)?)?;
    app.on_menu_event(|app, event| {
        let id = event.id().0.as_str();
        if id == SETTINGS_ID {
            popup_preferences(app);
        } else if let Some(dom_id) = id.strip_prefix(DOM_PREFIX) {
            let _ = app.emit_to(MAIN_WINDOW, "menu-item", dom_id.to_string());
        }
    });
    Ok(())
}

/// Una entrada del DOM; si Tauri no entiende el atajo, sale sin él.
fn entry<R: Runtime>(handle: &AppHandle<R>, item: &NativeItem) -> tauri::Result<MenuItemKind<R>> {
    if item.kind == "sep" {
        return Ok(MenuItemKind::Predefined(PredefinedMenuItem::separator(handle)?));
    }
    let id = format!("{DOM_PREFIX}{}", item.id);
    let accel = item.accel.as_deref();
    Ok(if item.kind == "check" {
        MenuItemKind::Check(
            CheckMenuItem::with_id(handle, id.clone(), &item.label, item.enabled, item.checked, accel)
                .or_else(|_| CheckMenuItem::with_id(handle, id, &item.label, item.enabled, item.checked, None::<&str>))?,
        )
    } else {
        MenuItemKind::MenuItem(
            MenuItem::with_id(handle, id.clone(), &item.label, item.enabled, accel)
                .or_else(|_| MenuItem::with_id(handle, id, &item.label, item.enabled, None::<&str>))?,
        )
    })
}

fn submenu<R: Runtime>(handle: &AppHandle<R>, def: &NativeMenuDef) -> tauri::Result<Submenu<R>> {
    let submenu = Submenu::with_id(handle, format!("{DOM_PREFIX}{}", def.id), &def.title, true)?;
    for item in &def.items {
        submenu.append(&entry(handle, item)?)?;
    }
    Ok(submenu)
}

/// Menú completo: aplicación, Edición (sin él no funcionan ⌘C ni ⌘V), los del DOM y Ventana.
fn build<R: Runtime>(handle: &AppHandle<R>, spec: Option<&NativeMenuSpec>) -> tauri::Result<Menu<R>> {
    let es = is_spanish();
    let about = if es { format!("Acerca de {APP_NAME}") } else { format!("About {APP_NAME}") };
    let about = MenuItem::with_id(handle, format!("{DOM_PREFIX}app:about"), about, spec.is_some(), None::<&str>)?;
    let settings = if es { "Ajustes…" } else { "Settings…" };
    let settings = MenuItem::with_id(handle, SETTINGS_ID, settings, spec.is_some(), Some("Cmd+,"))?;

    let app_menu = SubmenuBuilder::new(handle, APP_NAME)
        .item(&about)
        .separator()
        .item(&settings)
        .separator()
        .services()
        .separator()
        .hide()
        .hide_others()
        .show_all()
        .separator()
        .quit()
        .build()?;
    let edit_menu = SubmenuBuilder::new(handle, if es { "Edición" } else { "Edit" })
        .undo()
        .redo()
        .separator()
        .cut()
        .copy()
        .paste()
        .select_all()
        .build()?;
    let window_menu = SubmenuBuilder::new(handle, if es { "Ventana" } else { "Window" })
        .minimize()
        .maximize()
        .fullscreen()
        .separator()
        .close_window()
        .build()?;

    let menu = Menu::new(handle)?;
    menu.append(&app_menu)?;
    menu.append(&edit_menu)?;
    for def in spec.iter().flat_map(|s| &s.menus) {
        menu.append(&submenu(handle, def)?)?;
    }
    menu.append(&window_menu)?;
    Ok(menu)
}

/// Marcado y habilitado de las entradas ya creadas, sin reconstruir el menú.
fn update_in_place<R: Runtime>(handle: &AppHandle<R>, spec: &NativeMenuSpec) {
    let Some(menu) = handle.menu() else { return };
    for def in &spec.menus {
        let Some(MenuItemKind::Submenu(submenu)) = menu.get(&format!("{DOM_PREFIX}{}", def.id)) else { continue };
        for item in def.items.iter().filter(|i| i.kind != "sep") {
            match submenu.get(&format!("{DOM_PREFIX}{}", item.id)) {
                Some(MenuItemKind::Check(check)) => {
                    let _ = check.set_enabled(item.enabled);
                    let _ = check.set_checked(item.checked);
                }
                Some(MenuItemKind::MenuItem(entry)) => {
                    let _ = entry.set_enabled(item.enabled);
                }
                _ => {}
            }
        }
    }
}

/// Misma estructura que la anterior → solo estado; otra (p. ej. cambió el idioma) → menú nuevo.
pub fn publish<R: Runtime>(app: &AppHandle<R>, state: &NativeMenuState, spec: NativeMenuSpec) -> Result<(), String> {
    let mut current = state.0.lock().map_err(|_| "estado del menú no disponible".to_string())?;
    if current.as_ref().is_some_and(|old| structure_signature(old) == structure_signature(&spec)) {
        update_in_place(app, &spec);
    } else {
        let menu = build(app, Some(&spec)).map_err(|e| e.to_string())?;
        app.set_menu(menu).map_err(|e| e.to_string())?;
    }
    *current = Some(spec);
    Ok(())
}

/// «Ajustes… ⌘,»: despliega Preferencias junto al puntero. Es un menú nuevo con los mismos ids, para no dar dos padres
/// al de la barra.
fn popup_preferences<R: Runtime>(app: &AppHandle<R>) {
    let def = {
        let state = app.state::<NativeMenuState>();
        let Ok(current) = state.0.lock() else { return };
        current.as_ref().and_then(|s| s.menus.iter().find(|m| m.id == "prefs")).cloned()
    };
    let (Some(def), Some(window), Ok(menu)) = (def, app.get_webview_window(MAIN_WINDOW), Menu::new(app)) else { return };
    for item in &def.items {
        let Ok(item) = entry(app, item) else { return };
        let _ = menu.append(&item);
    }
    let _ = window.popup_menu(&menu);
}
