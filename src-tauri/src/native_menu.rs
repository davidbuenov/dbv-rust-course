// =============================================================================
// dbv-rust-course — Descripción y saneado del menú nativo de macOS
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Parte PURA y multiplataforma (REQ-44): los tipos que llegan del frontend (`src/ui/nativeMenu.js`), la limpieza de lo
// que llega y la huella de la estructura. Pintar el menú con Tauri vive en `macos_menu.rs`. Portado de DBV Typst
// Editor (RF-125) y DBV Markdown Reader (RF-65): `dbv-specs-ops/docs/NATIVE_DESKTOP_APPS.md` §6 punto 10.

use serde::Deserialize;

/// Topes: la descripción viene del frontend y no se fía de su tamaño.
const MAX_MENUS: usize = 4;
const MAX_ITEMS: usize = 60;
const MAX_ID: usize = 96;
const MAX_LABEL: usize = 120;

#[derive(Debug, Clone, Deserialize, PartialEq)]
pub struct NativeItem {
    #[serde(default)]
    pub id: String,
    /// `item`, `check` (casilla u opción excluyente), `heading` (título de grupo, apagado) o `sep`.
    pub kind: String,
    #[serde(default)]
    pub label: String,
    #[serde(default)]
    pub accel: Option<String>,
    #[serde(default)]
    pub enabled: bool,
    #[serde(default)]
    pub checked: bool,
}

#[derive(Debug, Clone, Deserialize, PartialEq)]
pub struct NativeMenuDef {
    pub id: String,
    pub title: String,
    #[serde(default)]
    pub items: Vec<NativeItem>,
}

#[derive(Debug, Clone, Default, Deserialize, PartialEq)]
pub struct NativeMenuSpec {
    #[serde(default)]
    pub menus: Vec<NativeMenuDef>,
}

/// Texto plano: sin caracteres de control, espacios normalizados y con tope.
fn clean_text(text: &str) -> String {
    let words: Vec<&str> = text.split_whitespace().collect();
    words.join(" ").chars().filter(|c| !c.is_control()).take(MAX_LABEL).collect()
}

fn valid_id(id: &str) -> bool {
    !id.is_empty() && id.len() <= MAX_ID && id.chars().all(|c| c.is_ascii_alphanumeric() || "-_:".contains(c))
}

/// Limpia lo que llega del frontend: ids únicos y seguros, tipos conocidos, textos planos y topes de tamaño.
///
/// @spec REQ-44
pub fn sanitize(spec: NativeMenuSpec) -> NativeMenuSpec {
    let mut seen = std::collections::HashSet::new();
    let mut menus = Vec::new();
    for def in spec.menus.into_iter().take(MAX_MENUS) {
        if !valid_id(&def.id) || !seen.insert(def.id.clone()) {
            continue;
        }
        let mut items = Vec::new();
        for item in def.items.into_iter().take(MAX_ITEMS) {
            let known = matches!(item.kind.as_str(), "item" | "check" | "heading");
            if item.kind == "sep" {
                items.push(NativeItem { id: String::new(), label: String::new(), accel: None, enabled: true, checked: false, ..item });
            } else if known && valid_id(&item.id) && seen.insert(item.id.clone()) {
                items.push(NativeItem {
                    label: clean_text(&item.label),
                    enabled: item.enabled && item.kind != "heading",
                    checked: item.checked && item.kind == "check",
                    ..item
                });
            }
        }
        menus.push(NativeMenuDef { title: clean_text(&def.title), items, id: def.id });
    }
    NativeMenuSpec { menus }
}

/// Huella de la ESTRUCTURA (ids, tipos, textos y atajos): si no cambia, el menú se actualiza en sitio (marcado y
/// habilitado) sin reconstruirlo, para no cerrar un menú abierto.
pub fn structure_signature(spec: &NativeMenuSpec) -> String {
    let mut out = String::new();
    for menu in &spec.menus {
        out.push_str(&format!("[{}|{}", menu.id, menu.title));
        for item in &menu.items {
            out.push_str(&format!(";{}|{}|{}|{}", item.id, item.kind, item.label, item.accel.as_deref().unwrap_or("")));
        }
        out.push(']');
    }
    out
}

/// Último menú publicado: su huella y su descripción (para desplegar Preferencias con «Ajustes… ⌘,»).
#[derive(Default)]
pub struct NativeMenuState(pub std::sync::Mutex<Option<NativeMenuSpec>>);

/// Publica en la barra de macOS el menú que describe el frontend. En las demás plataformas no hace nada: el comando
/// existe en todas para que el frontend no tenga que distinguirlas.
///
/// @spec REQ-44
#[tauri::command]
pub fn set_native_menu(app: tauri::AppHandle, state: tauri::State<'_, NativeMenuState>, spec: NativeMenuSpec) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    return crate::macos_menu::publish(&app, &state, sanitize(spec));
    #[cfg(not(target_os = "macos"))]
    {
        let _ = (app, state, spec);
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn item(id: &str, kind: &str, label: &str) -> NativeItem {
        NativeItem { id: id.into(), kind: kind.into(), label: label.into(), accel: None, enabled: true, checked: false }
    }

    fn one(items: Vec<NativeItem>) -> NativeMenuSpec {
        NativeMenuSpec { menus: vec![NativeMenuDef { id: "tools".into(), title: "Herramientas".into(), items }] }
    }

    #[test]
    fn ids_repetidos_o_raros_y_tipos_desconocidos_no_entran() {
        let spec = sanitize(one(vec![
            item("tools:a", "item", "A"),
            item("tools:a", "item", "A otra vez"),
            item("", "item", "sin id"),
            item("tools:<b>", "item", "signos raros"),
            item("tools:c", "boton", "tipo desconocido"),
            item("", "sep", ""),
            item("tools:d", "heading", "  Grupo\n  uno "),
        ]));
        let items = &spec.menus[0].items;
        assert_eq!(items.len(), 3);
        assert_eq!(items[1].kind, "sep");
        assert_eq!(items[2].label, "Grupo uno");
        assert!(!items[2].enabled);
    }

    #[test]
    fn hay_topes_de_tamano() {
        let mut spec = one((0..500).map(|n| item(&format!("tools:{n}"), "item", &"x".repeat(500))).collect());
        spec.menus.extend((0..20).map(|n| NativeMenuDef { id: format!("m{n}"), title: "T".into(), items: vec![] }));
        let out = sanitize(spec);
        assert_eq!(out.menus.len(), MAX_MENUS);
        assert_eq!(out.menus[0].items.len(), MAX_ITEMS);
        assert_eq!(out.menus[0].items[0].label.len(), MAX_LABEL);
    }

    #[test]
    fn la_huella_ignora_el_estado_pero_no_la_estructura() {
        let a = one(vec![item("tools:a", "check", "A")]);
        let mut marcada = a.clone();
        marcada.menus[0].items[0].checked = true;
        marcada.menus[0].items[0].enabled = false;
        assert_eq!(structure_signature(&a), structure_signature(&marcada));
        let mut otra = a.clone();
        otra.menus[0].items[0].label = "B".into();
        assert_ne!(structure_signature(&a), structure_signature(&otra));
    }
}
