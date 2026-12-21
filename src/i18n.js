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
      "visor.pasoAnterior": "Paso anterior",
      "visor.pasoSiguiente": "Paso siguiente",
      "visor.pasoDe": "Paso {n} de {total}",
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
      "practica.resuelto": "¡Resuelto! Pasan todos los tests.",
      "retos.abrirEjercicio": "Abrir en el editor",
      "retos.pista": "Pista ({n} de {total})",
      "retos.sinMasPistas": "No hay más pistas.",
      "retos.verSolucion": "Ver la solución",
      "retos.solucionTitulo": "¿Ver la solución?",
      "retos.solucionTexto": "Es mejor intentarlo un poco más, pero tú decides. Se enseñará el código completo.",
      "retos.solucion": "Solución",
      "retos.resuelto": "Resuelto",
      "retos.pendiente": "Sin resolver",
      "retos.codigo": "Código del reto",
      "retos.comprobar": "Comprobar",
      "retos.verRespuesta": "Ver la respuesta",
      "retos.compila": "Compila",
      "retos.noCompila": "No compila",
      "retos.queImprime": "Lo que imprime el programa",
      "retos.numeroLinea": "Número de línea",
      "retos.correcto": "¡Correcto!",
      "retos.incorrecto": "No es esa. Prueba otra vez o pide una pista.",
      "retos.respuestaEs": "La respuesta es: {respuesta}",
      "retos.respuesta.compila": "compila",
      "retos.respuesta.noCompila": "no compila",
      "retos.respuesta.linea": "la línea {linea}",
      "retos.tuRespuesta": "Tu explicación",
      "retos.guardar": "Guardar",
      "retos.guardada": "Guardada.",
      "retos.pedirTutor": "Pedir opinión al tutor",
      "practica.sinEjecutor": "No hay dónde ejecutar el código.",
      "practica.pedirAyuda": "Pedir una pista al tutor",
      "tutor.codigoAlumno": "Código del alumno",
      "tutor.salida": "Salida del programa o del compilador",
      "tutor.pedirPista": "Mira mi código y dame una pista, sin darme la solución.",
      "tutor.sinTexto": "(todavía no he escrito nada)",
      "tutor.opinarExplicacion": "Reto «explicar»: {enunciado}\n\nMi explicación:\n{texto}\n\n¿Es correcta? Dime qué falta o qué está mal, pero sin escribir tú la explicación completa.",
      "practica.cambiarA": "Ejecutar en {donde}",
      "practica.sinRed": "No se pudo llegar al Rust Playground (¿sin conexión?). Puedes instalar Rust desde rustup.rs para ejecutar el código en tu equipo; el resto del curso funciona sin red.",
      "practica.playgroundError": "El Rust Playground respondió con un error ({codigo}). Prueba de nuevo en un rato.",
      "practica.envioCancelado": "No se ejecutó: no se envió el código al Playground.",
      "practica.avisoEnvioTitulo": "¿Enviar el código al Rust Playground?",
      "practica.avisoEnvioTexto": "Para ejecutarlo, el código de este editor se envía a play.rust-lang.org, un servicio externo del proyecto Rust. No se envía nada más. Si instalas Rust (rustup.rs), se ejecutará en tu equipo sin enviar nada.",
      "practica.avisoEnvioAceptar": "Enviar y ejecutar",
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
      "toolbar.borrarProgreso": "Borrar mi progreso…",
      "menu.herramientas": "Herramientas",
      "menu.preferencias": "Preferencias",
      "menu.asistente": "Asistente de IA",
      "menu.conectar": "Conectar una IA…",
      "menu.contexto": "Ver el contexto completo del ejemplo",
      "menu.copiarContexto": "Copiar el programa completo",
      "menu.ejecutarEn": "Ejecutar el código en",
      "menu.playground": "el Rust Playground (el código sale de tu equipo)",
      "menu.restablecer": "Restablecer paneles y zoom",
      "menu.sinCodigo": "Abre antes un ejemplo o un ejercicio en el editor.",
      "panel.grupo": "Paneles",
      "panel.indice": "Índice",
      "panel.contenido": "Contenido",
      "panel.editor": "Editor",
      "panel.ia": "IA",
      "panel.indiceTitulo": "Mostrar u ocultar el índice de capítulos",
      "panel.contenidoTitulo": "Mostrar u ocultar el contenido",
      "panel.editorTitulo": "Mostrar u ocultar el editor",
      "panel.separador": "Ajustar el ancho del panel (flechas; doble clic restablece)",
      "zoom.grupo": "Zoom",
      "zoom.ampliar": "Ampliar",
      "zoom.reducir": "Reducir",
      "zoom.restablecer": "Restablecer el zoom",
      "visor.inicio": "Inicio",
      "practica.vacio": "Aquí aparece el código de un ejemplo o de un ejercicio. Pulsa «Abrir en el editor» en el capítulo para empezar.",
      "practica.verContexto": "Programa completo",
      "practica.contextoTal": "Este programa se compila tal cual está en el editor.",
      "practica.contextoTests": "Al ejecutar, el curso añade a tu código los tests y compila todo con --test. Esto es lo que se compila:",
      "practica.contextoTuyo": "Tu código (el del editor)",
      "practica.contextoCurso": "Lo que añade el curso (tests y main)",
      "portada.titulo": "Aprende Rust",
      "portada.eyebrow": "Curso interactivo · para quien ya programa",
      "portada.lead": "Lo que Rust hace distinto, explicado desde lo que ya sabes de otros lenguajes. Lees un poco, resuelves un reto, ejecutas código de verdad.",
      "portada.empezar": "Empezar el curso",
      "portada.continuar": "Continuar: {titulo}",
      "portada.desdeElPrincipio": "Desde el principio",
      "portada.capitulos": "Capítulos",
      "portada.abierta": "Portada del curso",
      "portada.rasgo.teoria.titulo": "Teoría visual",
      "portada.rasgo.teoria.texto": "Páginas cortas y diagramas de memoria paso a paso.",
      "portada.rasgo.retos.titulo": "Retos de código",
      "portada.rasgo.retos.texto": "Predice, señala, arregla y explica; sin test de opciones.",
      "portada.rasgo.ejecuta.titulo": "Se ejecuta aquí",
      "portada.rasgo.ejecuta.texto": "Con tu rustc, o en el Playground si aún no lo tienes.",
      "portada.rasgo.tutor.titulo": "Tutor opcional",
      "portada.rasgo.tutor.texto": "Una IA que da pistas sin regalarte la solución.",
      "progreso.borrarTitulo": "¿Borrar tu progreso?",
      "progreso.borrarTexto": "Se olvidan los capítulos visitados, los retos resueltos, tus explicaciones y el código que escribiste. Solo está en este equipo y no se puede recuperar.",
      "progreso.borrar": "Borrar",
      "progreso.borrado": "Progreso borrado.",
      "visor.visitado": "visitado",
      "visor.resueltos": "Retos resueltos en este capítulo: {hechos} de {total}.",
      "about.title": "Acerca de Curso de Rust",
      "fuentes.titulo": "Fuentes y licencias",
      "fuentes.intro": "El curso adapta y resume material de otros autores, que conserva su licencia:",
      "fuentes.licencia": "Licencia {licencia}.",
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
      "visor.pasoAnterior": "Previous step",
      "visor.pasoSiguiente": "Next step",
      "visor.pasoDe": "Step {n} of {total}",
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
      "practica.resuelto": "Solved! All the tests pass.",
      "retos.abrirEjercicio": "Open in the editor",
      "retos.pista": "Hint ({n} of {total})",
      "retos.sinMasPistas": "There are no more hints.",
      "retos.verSolucion": "Show the solution",
      "retos.solucionTitulo": "Show the solution?",
      "retos.solucionTexto": "It is better to try a little longer, but it is up to you. The full code will be shown.",
      "retos.solucion": "Solution",
      "retos.resuelto": "Solved",
      "retos.pendiente": "Unsolved",
      "retos.codigo": "Challenge code",
      "retos.comprobar": "Check",
      "retos.verRespuesta": "Show the answer",
      "retos.compila": "It compiles",
      "retos.noCompila": "It does not compile",
      "retos.queImprime": "What the program prints",
      "retos.numeroLinea": "Line number",
      "retos.correcto": "Correct!",
      "retos.incorrecto": "Not that one. Try again or ask for a hint.",
      "retos.respuestaEs": "The answer is: {respuesta}",
      "retos.respuesta.compila": "it compiles",
      "retos.respuesta.noCompila": "it does not compile",
      "retos.respuesta.linea": "line {linea}",
      "retos.tuRespuesta": "Your explanation",
      "retos.guardar": "Save",
      "retos.guardada": "Saved.",
      "retos.pedirTutor": "Ask the tutor for feedback",
      "practica.sinEjecutor": "There is nowhere to run the code.",
      "practica.pedirAyuda": "Ask the tutor for a hint",
      "tutor.codigoAlumno": "Student code",
      "tutor.salida": "Program or compiler output",
      "tutor.pedirPista": "Look at my code and give me a hint, without giving me the solution.",
      "tutor.sinTexto": "(I have not written anything yet)",
      "tutor.opinarExplicacion": "“Explain” challenge: {enunciado}\n\nMy explanation:\n{texto}\n\nIs it right? Tell me what is missing or wrong, but do not write the full explanation for me.",
      "practica.cambiarA": "Run on {donde}",
      "practica.sinRed": "The Rust Playground could not be reached (offline?). You can install Rust from rustup.rs to run code on your computer; the rest of the course works without a network.",
      "practica.playgroundError": "The Rust Playground answered with an error ({codigo}). Try again in a while.",
      "practica.envioCancelado": "Not run: the code was not sent to the Playground.",
      "practica.avisoEnvioTitulo": "Send the code to the Rust Playground?",
      "practica.avisoEnvioTexto": "To run it, the code in this editor is sent to play.rust-lang.org, an external service run by the Rust project. Nothing else is sent. If you install Rust (rustup.rs) it will run on your computer and nothing is sent.",
      "practica.avisoEnvioAceptar": "Send and run",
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
      "toolbar.borrarProgreso": "Delete my progress…",
      "menu.herramientas": "Tools",
      "menu.preferencias": "Preferences",
      "menu.asistente": "AI assistant",
      "menu.conectar": "Connect an AI…",
      "menu.contexto": "Show the full context of the example",
      "menu.copiarContexto": "Copy the full program",
      "menu.ejecutarEn": "Run code on",
      "menu.playground": "the Rust Playground (the code leaves your computer)",
      "menu.restablecer": "Reset panels and zoom",
      "menu.sinCodigo": "Open an example or an exercise in the editor first.",
      "panel.grupo": "Panels",
      "panel.indice": "Index",
      "panel.contenido": "Content",
      "panel.editor": "Editor",
      "panel.ia": "AI",
      "panel.indiceTitulo": "Show or hide the chapter index",
      "panel.contenidoTitulo": "Show or hide the content",
      "panel.editorTitulo": "Show or hide the editor",
      "panel.separador": "Resize the panel (arrow keys; double-click resets)",
      "zoom.grupo": "Zoom",
      "zoom.ampliar": "Zoom in",
      "zoom.reducir": "Zoom out",
      "zoom.restablecer": "Reset zoom",
      "visor.inicio": "Home",
      "practica.vacio": "The code of an example or an exercise appears here. Press “Open in the editor” in a chapter to start.",
      "practica.verContexto": "Full program",
      "practica.contextoTal": "This program is compiled exactly as it is in the editor.",
      "practica.contextoTests": "When you run it, the course adds the tests to your code and compiles everything with --test. This is what gets compiled:",
      "practica.contextoTuyo": "Your code (the editor's)",
      "practica.contextoCurso": "Added by the course (tests and main)",
      "portada.titulo": "Learn Rust",
      "portada.eyebrow": "Interactive course · for people who already program",
      "portada.lead": "What Rust does differently, explained from what you already know from other languages. Read a little, solve a challenge, run real code.",
      "portada.empezar": "Start the course",
      "portada.continuar": "Continue: {titulo}",
      "portada.desdeElPrincipio": "From the beginning",
      "portada.capitulos": "Chapters",
      "portada.abierta": "Course cover",
      "portada.rasgo.teoria.titulo": "Visual theory",
      "portada.rasgo.teoria.texto": "Short pages and step-by-step memory diagrams.",
      "portada.rasgo.retos.titulo": "Code challenges",
      "portada.rasgo.retos.texto": "Predict, point out, fix and explain; no multiple choice.",
      "portada.rasgo.ejecuta.titulo": "Runs right here",
      "portada.rasgo.ejecuta.texto": "With your rustc, or on the Playground if you don't have it yet.",
      "portada.rasgo.tutor.titulo": "Optional tutor",
      "portada.rasgo.tutor.texto": "An AI that gives hints without handing you the solution.",
      "progreso.borrarTitulo": "Delete your progress?",
      "progreso.borrarTexto": "Visited chapters, solved challenges, your explanations and the code you wrote will be forgotten. It only exists on this computer and cannot be recovered.",
      "progreso.borrar": "Delete",
      "progreso.borrado": "Progress deleted.",
      "visor.visitado": "visited",
      "visor.resueltos": "Challenges solved in this chapter: {hechos} of {total}.",
      "about.title": "About Curso de Rust",
      "fuentes.titulo": "Sources and licenses",
      "fuentes.intro": "The course adapts and summarizes material by other authors, who keep their license:",
      "fuentes.licencia": "{licencia} license.",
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
