// =============================================================================
// dbv-rust-course — Menú «Temas y colores»: lo propio de esta app
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// NO es canónico: `scripts/sync-ai.mjs` nunca lo toca. Se carga antes que `themes.js`.
// Todo es opcional:
//   storageKey, slotsKey, customKey  claves de `localStorage`. Si la app ya guardaba temas, pon aquí las que usaba
//                                    y nadie perderá el suyo.
//   defaultTheme                     id de tema si no hay nada guardado. Sin él, el claro u oscuro del sistema.
//   defaultSlots                     los 3 botones rápidos iniciales. Sin él, Claro, Oscuro y Sepia.
//   extraTokens(tokens, isDark)      variables CSS propias de la app que se deducen de las del tema.
//   strings                          textos en otros idiomas (claves en `themeStrings.js`).
globalThis.DBV_THEME_CONFIG = {
  storageKey: 'dbv-rust-course:theme',
  // El óxido de Rust, para detalles decorativos (logo, reglas, barras de tarjeta). Nunca para texto.
  extraTokens: function (tokens, isDark) {
    return { '--marca': isDark ? '#e0703c' : '#b7410e' };
  },
};
