// i18n mínima sin librería — mismo patrón que dbv-md-reader (ver dbv-specs-ops/docs/NATIVE_DESKTOP_APPS.md
// §4, lección 7): dos objetos planos, sustitución simple de {placeholder}, sin dependencia nueva.
//
// IIFE obligatoria (NATIVE_DESKTOP_APPS.md §3): los scripts clásicos comparten el ámbito global —
// sin este cierre, cualquier nombre declarado aquí (t, currentLang...) colisionaría con main.js
// y el SyntaxError resultante mataría el script entero en silencio.
//
// Expone `window.dbvI18n` (la API de la demo) y `window.DBV_I18N` (la que esperan los módulos de la
// IA de `src/ai/`: `t`, `getLang`, `setLang`, `applyTranslations`, `register`). Los textos de la IA
// no viven aquí: se registran con `register()` al cargarla (carga perezosa, `src/ai/translations.js`).
(function () {
  const translations = {
    es: {
      "app.title": "Curso de Rust",
      "modal.title": "¿Cerrar sin guardar?",
      "modal.body": "Hay cambios sin guardar. Si cierras ahora, se perderán.",
      "modal.confirm": "Cerrar de todas formas",
      "modal.cancel": "Cancelar",
      "visor.indice": "Capítulos",
      "visor.reto": "Reto",
      "visor.ejercicio": "Ejercicio",
      "visor.modalidad.predecir": "Predice",
      "visor.modalidad.senalar": "Señala",
      "visor.modalidad.arreglar": "Arregla",
      "visor.modalidad.explicar": "Explica",
      "visor.pronto": "La práctica interactiva llega en una próxima versión.",
      "visor.abierto": "Capítulo abierto: {titulo}",
      "visor.noCargo": "No se pudo cargar el capítulo. Reinicia la aplicación e inténtalo de nuevo.",
      "visor.sinContenido": "Todavía no hay contenido: ejecuta «npm run curso» para construirlo.",
      "visor.soloLectura": "El capítulo es de solo lectura: la IA no puede proponer cambios en él.",
      "visor.copiar": "Copiar el código ({n} de {total})",
      "visor.abrirEditor": "Abrir el código ({n} de {total}) en el editor",
      "visor.copiado": "Código copiado.",
      "practica.cerrar": "Cerrar el editor",
      "practica.ejecutar": "Ejecutar",
      "practica.detener": "Detener",
      "practica.reiniciar": "Reiniciar",
      "practica.cancelar": "Cancelar",
      "practica.consola": "Salida del programa",
      "practica.etiquetaEditor": "Código en Rust",
      "practica.dondeEjecuta": "Se ejecuta en: {donde}",
      "practica.donde.local": "tu equipo (rustc)",
      "practica.donde.playground": "el Rust Playground (el código sale de tu equipo)",
      "practica.sinEjecutor": "No se encontró Rust (rustc) en este equipo. Instálalo desde rustup.rs para ejecutar el código aquí.",
      "practica.tiempoAgotado": "Se pasó del tiempo: el programa se detuvo a los {s} s.",
      "practica.salidaRecortada": "La salida era demasiado larga y se recortó.",
      "practica.codigoSalida": "El programa terminó con el código {codigo}.",
      "practica.ejecutando": "Ejecutando…",
      "practica.termino": "Terminó correctamente.",
      "practica.fallo": "Terminó con errores.",
      "practica.noSePudo": "No se pudo ejecutar.",
      "practica.detenida": "Ejecución detenida.",
      "practica.reiniciarTitulo": "¿Volver al código inicial?",
      "practica.reiniciarTexto": "Se perderán los cambios que hayas hecho en este código.",
      "lang.label": "Idioma",
      "ai.button": "Asistente de IA (Ctrl+Mayús+I)",
      "ai.connectTitle": "Conectar una IA",
      "ai.loadFailed": "No se pudo cargar la IA. Reinicia la aplicación e inténtalo de nuevo.",
      "action.close": "Cerrar",
      "action.copy": "Copiar",
      "action.copyDenied": "El sistema no permitió acceder al portapapeles.",
      "toolbar.alwaysOnTop": "Mantener siempre visible",
      "toolbar.alwaysOnTopActive": "Siempre visible (activado)",
      "toolbar.themes": "Temas y colores",
      "toolbar.about": "Acerca de",
      "about.title": "Acerca de Curso de Rust",
      "about.version": "Versión {version}",
      "about.builtWith": "Construido con dbv-specs-ops.",
      "about.updatesTitle": "Actualizaciones",
      "about.updatesHint": "La búsqueda de actualizaciones todavía no está disponible.",
      "about.checkUpdates": "Buscar actualizaciones",
      "about.close": "Cerrar",
    },
    en: {
      "app.title": "Curso de Rust",
      "modal.title": "Close without saving?",
      "modal.body": "There are unsaved changes. Closing now will discard them.",
      "modal.confirm": "Close anyway",
      "modal.cancel": "Cancel",
      "visor.indice": "Chapters",
      "visor.reto": "Challenge",
      "visor.ejercicio": "Exercise",
      "visor.modalidad.predecir": "Predict",
      "visor.modalidad.senalar": "Point out",
      "visor.modalidad.arreglar": "Fix",
      "visor.modalidad.explicar": "Explain",
      "visor.pronto": "Interactive practice arrives in a later version.",
      "visor.abierto": "Chapter opened: {titulo}",
      "visor.noCargo": "The chapter could not be loaded. Restart the app and try again.",
      "visor.sinContenido": "There is no content yet: run “npm run curso” to build it.",
      "visor.soloLectura": "The chapter is read-only: the AI cannot propose changes to it.",
      "visor.copiar": "Copy the code ({n} of {total})",
      "visor.abrirEditor": "Open the code ({n} of {total}) in the editor",
      "visor.copiado": "Code copied.",
      "practica.cerrar": "Close the editor",
      "practica.ejecutar": "Run",
      "practica.detener": "Stop",
      "practica.reiniciar": "Reset",
      "practica.cancelar": "Cancel",
      "practica.consola": "Program output",
      "practica.etiquetaEditor": "Rust code",
      "practica.dondeEjecuta": "Runs on: {donde}",
      "practica.donde.local": "your computer (rustc)",
      "practica.donde.playground": "the Rust Playground (the code leaves your computer)",
      "practica.sinEjecutor": "Rust (rustc) was not found on this computer. Install it from rustup.rs to run code here.",
      "practica.tiempoAgotado": "Out of time: the program was stopped after {s} s.",
      "practica.salidaRecortada": "The output was too long and was cut.",
      "practica.codigoSalida": "The program exited with code {codigo}.",
      "practica.ejecutando": "Running…",
      "practica.termino": "Finished successfully.",
      "practica.fallo": "Finished with errors.",
      "practica.noSePudo": "It could not be run.",
      "practica.detenida": "Run stopped.",
      "practica.reiniciarTitulo": "Go back to the initial code?",
      "practica.reiniciarTexto": "The changes you made to this code will be lost.",
      "lang.label": "Language",
      "ai.button": "AI assistant (Ctrl+Shift+I)",
      "ai.connectTitle": "Connect an AI",
      "ai.loadFailed": "Could not load the AI. Restart the app and try again.",
      "action.close": "Close",
      "action.copy": "Copy",
      "action.copyDenied": "The system did not allow access to the clipboard.",
      "toolbar.alwaysOnTop": "Keep always on top",
      "toolbar.alwaysOnTopActive": "Always on top (active)",
      "toolbar.themes": "Themes and colors",
      "toolbar.about": "About",
      "about.title": "About Curso de Rust",
      "about.version": "Version {version}",
      "about.builtWith": "Built with dbv-specs-ops.",
      "about.updatesTitle": "Updates",
      "about.updatesHint": "Checking for updates is not available yet.",
      "about.checkUpdates": "Check for updates",
      "about.close": "Close",
    },
  };

  const STORAGE_KEY = "dbv-rust-course:lang";

  function detectLanguage() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "es" || stored === "en") return stored;
    const browserLang = (navigator.language || "es").slice(0, 2);
    return browserLang === "en" ? "en" : "es";
  }

  let currentLang = detectLanguage();

  function t(key, vars) {
    const dict = translations[currentLang] || translations.es;
    let text = dict[key] || translations.es[key] || key;
    if (vars) {
      for (const [placeholder, value] of Object.entries(vars)) {
        text = text.replace(`{${placeholder}}`, value);
      }
    }
    return text;
  }

  function applyTranslations() {
    document.documentElement.lang = currentLang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      el.title = t(el.getAttribute("data-i18n-title"));
      // Los botones de icono no tienen más texto que un símbolo: su nombre para un lector de pantalla es este.
      if (el.classList.contains("btn-icon")) el.setAttribute("aria-label", el.title);
    });
    document.querySelectorAll("[data-i18n-label]").forEach((el) => {
      el.setAttribute("aria-label", t(el.getAttribute("data-i18n-label")));
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      el.placeholder = t(el.getAttribute("data-i18n-placeholder"));
    });
  }

  function setLanguage(lang) {
    if (lang !== "es" && lang !== "en") return;
    currentLang = lang;
    localStorage.setItem(STORAGE_KEY, lang);
    applyTranslations();
    document.dispatchEvent(new CustomEvent("dbv-lang-changed", { detail: { lang } }));
  }

  function getLanguage() {
    return currentLang;
  }

  // Añade textos al diccionario: los módulos de la IA se cargan de forma perezosa y traen los suyos.
  function registerTranslations(more) {
    if (!more) return;
    for (const [lang, strings] of Object.entries(more)) {
      translations[lang] = Object.assign(translations[lang] || {}, strings);
    }
    applyTranslations();
  }

  window.dbvI18n = { t, applyTranslations, setLanguage, getLanguage, registerTranslations };
  // Nombres que esperan los módulos de `src/ai/` (mismos que dbv-md-reader).
  window.DBV_I18N = { t, applyTranslations, setLang: setLanguage, getLang: getLanguage, register: registerTranslations };
})();
