// IIFE obligatoria (dbv-specs-ops/docs/NATIVE_DESKTOP_APPS.md §3): los scripts clásicos comparten
// el ámbito global — sin este cierre, `const t` colisionaría con cualquier declaración de i18n.js
// y el SyntaxError resultante mataría este fichero entero en silencio, sin listeners ni error visible.
(function () {
  const { invoke } = window.__TAURI__.core;
  const { getCurrentWindow } = window.__TAURI__.window;
  const { getVersion } = window.__TAURI__.app;
  const { t, applyTranslations, setLanguage, getLanguage } = window.dbvI18n;

  let discardModalEl;
  let aboutVersionEl;
  let langSelectEl;
  let aboutModalEl;
  let btnAlwaysOnTop;
  let btnAi;
  let aiPanelEl;
  let connectModalEl;
  let visor;
  let practica;
  let ejecutorLocal;
  let retos;
  let tutor;
  let progreso;
  let ejerciciosIA = null; // ejercicios que propone la IA por MCP (REQ-37), aparte del progreso
  let personajes;
  let comparaciones; // bloques #comparacion con pestañas (REQ-38)
  let paneles;
  let themeDialog;
  let ejecutorPlayground;
  const CLAVE_EJECUTOR = "dbv-ejecutor";
  const CLAVE_AVISO_ENVIO = "dbv-aviso-playground";

  // Dónde se ejecuta: lo que eligió el alumno si está disponible; si no, su equipo, y si no hay Rust, el Playground.
  function donde() {
    const elegido = localStorage.getItem(CLAVE_EJECUTOR);
    const local = ejecutorLocal.disponible();
    return elegido === "playground" || !local ? "playground" : "local";
  }

  function ejecutorActual() {
    return donde() === "local" ? ejecutorLocal : ejecutorPlayground;
  }

  // RNF-04: antes del primer envío al Playground se avisa de que el código sale del equipo.
  async function avisarEnvio() {
    let acepta = localStorage.getItem(CLAVE_AVISO_ENVIO) === "1";
    if (!acepta) {
      const respuesta = await aiConfirm({
        title: t("practica.avisoEnvioTitulo"),
        text: t("practica.avisoEnvioTexto"),
        choices: [
          { key: "cancel", label: t("practica.cancelar") },
          { key: "ok", label: t("practica.avisoEnvioAceptar"), tone: "primary" },
        ],
      });
      acepta = respuesta === "ok";
      if (acepta) localStorage.setItem(CLAVE_AVISO_ENVIO, "1");
    }
    return acepta;
  }

  // REQ-23: antes de descargar crates de crates.io se avisa, se nombran y se explica el riesgo. Nunca se descarga sin aceptar.
  async function avisarCrates(dependencias) {
    const respuesta = await aiConfirm({
      title: t("practica.crates.titulo"),
      text: t("practica.crates.texto", { crates: dependencias.map((d) => `${d.name} ${d.version}`).join(", ") }),
      choices: [
        { key: "cancel", label: t("practica.cancelar") },
        { key: "ok", label: t("practica.crates.aceptar"), tone: "primary" },
      ],
    });
    return respuesta === "ok";
  }
  let currentWindow;

  let isDirty = false;
  let closeConfirmPending = false;

  function setDirty(value) {
    isDirty = value;
    document.body.classList.toggle("is-dirty", isDirty);
  }

  // ─── Carpeta de ejercicios (la «carpeta de trabajo» de la IA) ───────────────────────────────────
  let workspaceRoot = null;

  // ─── Avisos y confirmaciones ───────────────────────────────────────────────────────────────────
  let toastTimer = null;
  function showToast(message, tone) {
    let el = document.querySelector("#app-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "app-toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.className = "app-toast" + (tone === "error" ? " app-toast-error" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.className = "app-toast hidden";
    }, 4200);
  }

  /** Confirmación modal con botones propios (aviso de nube, borrar conversación). Resuelve con la `key` elegida. */
  function aiConfirm(options) {
    return new Promise((resolve) => {
      const modal = document.querySelector("#ai-confirm-modal");
      const actions = document.querySelector("#ai-confirm-actions");
      document.querySelector("#ai-confirm-title").textContent = options.title || "";
      document.querySelector("#ai-confirm-text").textContent = options.text || "";
      actions.replaceChildren();
      const finish = (key) => {
        modal.classList.add("hidden");
        document.removeEventListener("keydown", onKey, true);
        resolve(key);
      };
      const onKey = (event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        finish("cancel");
      };
      for (const choice of options.choices) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "button button--compact" + (choice.tone === "primary" ? " button--primary" : choice.tone === "danger" ? " button--danger" : "");
        button.textContent = choice.label;
        button.addEventListener("click", () => finish(choice.key));
        actions.append(button);
      }
      document.querySelector("#ai-confirm-backdrop").onclick = () => finish("cancel");
      document.addEventListener("keydown", onKey, true);
      modal.classList.remove("hidden");
      actions.lastElementChild?.focus();
    });
  }

  function confirmDiscardChanges() {
    return new Promise((resolve) => {
      discardModalEl.classList.remove("hidden");
      const confirmBtn = discardModalEl.querySelector("#discard-confirm");
      const cancelBtn = discardModalEl.querySelector("#discard-cancel");
      const cleanup = () => {
        discardModalEl.classList.add("hidden");
        confirmBtn.removeEventListener("click", onConfirm);
        cancelBtn.removeEventListener("click", onCancel);
      };
      const onConfirm = () => {
        cleanup();
        resolve(true);
      };
      const onCancel = () => {
        cleanup();
        resolve(false);
      };
      confirmBtn.addEventListener("click", onConfirm);
      cancelBtn.addEventListener("click", onCancel);
    });
  }

  // ─── IA opcional (docs/IA.md) ──────────────────────────────────────────────────────────────────
  // Zero-footprint: sin ninguna IA conectada, `src/ai/` no se descarga hasta que el usuario pulsa ✨ o
  // usa su atajo. `loadAi()` hace el `import()` dinámico (por eso `src/ai/` son módulos ES aunque el
  // resto de la app sean scripts clásicos: es la excepción documentada a NATIVE_DESKTOP_APPS.md §3).
  let aiApp = null;
  let aiLoading = null;

  function addCopyButton(pre) {
    const code = pre.querySelector("code")?.textContent ?? "";
    const actions = document.createElement("div");
    actions.className = "code-actions";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "code-action-btn";
    button.textContent = t("action.copy");
    button.addEventListener("click", () => {
      navigator.clipboard.writeText(code).catch(() => showToast(t("action.copyDenied"), "error"));
    });
    actions.append(button);
    pre.append(actions);
  }

  /**
   * Lo que la IA sabe de la app (ver `src/ai/aiApp.js`). De momento su «documento» es el capítulo abierto, en solo
   * lectura: puede explicarlo, pero `checkProposalPath` rechaza cualquier propuesta de cambio. El tutor completo,
   * con el código del ejercicio, llega con el editor.
   */
  function buildAiHost(renderMarkdownNodes) {
    const chapter = () => visor.contexto();
    return {
      elements: {
        panel: aiPanelEl,
        connectBody: document.querySelector("#ai-connect-body"),
        editorOverlay: document.createElement("div"), // la IA en línea necesita un editor: aún no hay
      },
      toast: showToast,
      filesChanged() {},
      confirm: aiConfirm,
      renderMarkdown(target, markdown) {
        // `markdown.js` construye nodos y todo texto entra por `textContent`: no hay `innerHTML`, así que ni
        // una imagen ni un atributo que venga de la salida de un modelo puede cargar nada (exfiltración).
        target.replaceChildren(renderMarkdownNodes(markdown));
        target.querySelectorAll("pre").forEach(addCopyButton);
      },
      // 📎: ficheros de cualquier carpeta. Devuelve sus rutas (o null); los lee Rust.
      pickFiles: () =>
        window.__TAURI__.dialog.open({
          multiple: true,
          filters: [
            { name: t("ai.attachKinds"), extensions: ["png", "jpg", "jpeg", "webp", "md", "txt", "json", "csv"] },
            { name: "*", extensions: ["*"] },
          ],
        }),
      getFolderName: () => (workspaceRoot ?? "").split(/[\\/]/).filter(Boolean).pop() ?? "",
      getActive() {
        const current = chapter();
        if (!workspaceRoot || !current) return null;
        return { relative: `${current.id}.md`, content: current.texto, cursor: 0, selection: "" };
      },
      isOpenDocument: () => false,
      getOpenText: () => chapter()?.texto ?? "",
      isDirty: () => false,
      getOutline: () => [],
      getVisibleSection: () => {
        const current = chapter();
        return current ? { title: current.titulo, text: current.texto.slice(0, 6000) } : null;
      },
      openDocument() {},
      applyToEditor: () => false,
      insertAtCursor: () => false,
      getEditorSelection: () => ({ from: 0, to: 0, text: "", value: chapter()?.texto ?? "" }),
      replaceRange: () => false,
      checkProposalPath: () => t("visor.soloLectura"),
      // Las herramientas de la app para el agente (REQ-29): este mismo ejecutable con `--mcp`. Sin ellas, el agente sigue
      // funcionando como tutor de solo texto.
      mcpServers: () =>
        invoke("mcp_server_spec")
          .then((spec) => [spec])
          .catch(() => []),
      promptDomain: (lang, options) => tutor.instrucciones(lang, options),
      contextNotes: () => tutor.notas(),
      showPanel(open) {
        if (open) aiPanelEl.classList.remove("hidden");
        else hidePanel();
      },
      openConnect() {
        connectModalEl.classList.remove("hidden");
      },
      closeConnect() {
        connectModalEl.classList.add("hidden");
      },
      onVisibilityChanged(info) {
        btnAi.classList.toggle("hidden", !info.visible);
      },
    };
  }

  function loadAi() {
    if (!aiLoading) {
      aiLoading = Promise.all([import("./ai/entry.js"), import("./ai/markdown.js")])
        .then(([entry, markdown]) => entry.createAi(buildAiHost(markdown.renderMarkdown)))
        .then((app) => {
          aiApp = app;
          app.onRootChanged(workspaceRoot);
          return app;
        })
        .catch((error) => {
          aiLoading = null;
          console.error("[ai]", error);
          showToast(t("ai.loadFailed"), "error");
          throw error;
        });
    }
    return aiLoading;
  }

  /** Le manda un mensaje al tutor; sin ninguna IA conectada, abre el asistente de conexión (el curso sigue sin ella). */
  function askTutor(text) {
    loadAi()
      .then((app) => {
        if (!app.isReady()) {
          app.openConnect();
          return;
        }
        aiPanelEl.classList.remove("hidden");
        app.ask(text);
      })
      .catch(() => {});
  }

  /** Abre el Asistente; sin ninguna IA conectada, abre antes el asistente de conexión. */
  function openAssistant() {
    loadAi()
      .then((app) => {
        if (!app.isReady()) {
          app.openConnect();
          return;
        }
        aiPanelEl.classList.remove("hidden");
        app.focusInput();
      })
      .catch(() => {});
  }

  /** Oculta el panel; si el foco estaba dentro, vuelve a ✨ en lugar de perderse. */
  function hidePanel() {
    const hadFocus = aiPanelEl.contains(document.activeElement);
    aiPanelEl.classList.add("hidden");
    if (hadFocus) btnAi.focus();
  }

  function toggleAssistant() {
    if (!aiPanelEl.classList.contains("hidden")) hidePanel();
    else openAssistant();
  }

  function closeConnectModal() {
    connectModalEl.classList.add("hidden");
  }

  /** Carga el editor (CodeMirror, ~0,5 MB) solo la primera vez que se abre un código. */
  let editorLoading = null;
  function loadEditor() {
    if (!editorLoading) {
      editorLoading = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "vendor/editor.js";
        script.onload = () => resolve(window.DBVEditor);
        script.onerror = () => reject(new Error("vendor/editor.js"));
        document.head.append(script);
      }).catch((error) => {
        editorLoading = null;
        throw error;
      });
    }
    return editorLoading;
  }

  /** Carga la escena 3D de los personajes (three.js, ~0,6 MB) solo si se van a ver animados. @spec REQ-39 */
  let personajesLoading = null;
  function loadPersonajes3D() {
    if (!personajesLoading) {
      personajesLoading = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "vendor/personajes.js";
        script.onload = () => resolve(window.DBVPersonajes3D);
        script.onerror = () => reject(new Error("vendor/personajes.js"));
        document.head.append(script);
      }).catch((error) => {
        personajesLoading = null;
        throw error;
      });
    }
    return personajesLoading;
  }

  /** Aviso a los personajes de lo que pasa en el curso (evento `dbv-curso`). @spec REQ-39 */
  function avisarCurso(tipo) {
    document.dispatchEvent(new CustomEvent("dbv-curso", { detail: { tipo } }));
  }

  const ANCHO_PERSONAJES = 426; // la escena (210 px) más el bocadillo de Baby Rust (left 196 + 230)
  const PANEL_MINIMO_PERSONAJES = 760; // por debajo, el capítulo no cabe a su lado: se ocultan, como con la ventana estrecha
  /** Profesor Rust y Baby Rust. Celebran el capítulo terminado y el ecuador del curso. @spec REQ-39 */
  function setUpPersonajes() {
    personajes = window.DBVPersonajes.create({ contenedor: document.querySelector("#personajes"), t, idioma: getLanguage, cargarMotor: loadPersonajes3D });
    document.addEventListener("dbv-lang-changed", () => personajes.rotular());
    personajes.reaccionar("bienvenida");
    // Siempre en la esquina del panel de contenido: con el índice abierto (o más ancho) no tapan la lista de capítulos.
    const contenido = document.querySelector('.panel[data-panel="contenido"]');
    const caja = document.querySelector("#personajes");
    const colocar = () => {
      const r = contenido?.getBoundingClientRect();
      const deseada = r && r.width > 0 ? r.left + 12 : 12;
      const maxima = window.innerWidth - ANCHO_PERSONAJES - 12; // con los dos bocadillos, nunca se salen por la derecha
      caja.style.left = `${Math.round(Math.max(12, Math.min(deseada, maxima)))}px`;
      // Con el editor y la IA abiertos el panel de contenido se estrecha: si no hay sitio para el capítulo y para
      // ellos, se apartan en vez de tapar el texto (WCAG 1.4.10).
      caja.classList.toggle("personajes--sin-sitio", Boolean(r && r.width > 0 && r.width < PANEL_MINIMO_PERSONAJES));
    };
    colocar();
    if (contenido && typeof ResizeObserver === "function") new ResizeObserver(colocar).observe(contenido);
    window.addEventListener("resize", colocar);
    window.__personajes = personajes; // para las pruebas e2e y la consola de desarrollo
  }

  /** Tras un acierto: ¿se ha completado el capítulo abierto o se ha pasado la mitad del curso? */
  const capitulosCelebrados = new Set();
  function celebrarAvance() {
    const resumen = visor?.resumenAbierto();
    if (resumen && resumen.total > 0 && resumen.hechos === resumen.total && !capitulosCelebrados.has(resumen.id)) {
      capitulosCelebrados.add(resumen.id);
      // Después de la reacción al último acierto (aplauso, salto), el baile.
      setTimeout(() => avisarCurso("capitulo-terminado"), 2500);
    }
  }

  /** Índice de errores del idioma (REQ-32), leído una vez por idioma. */
  const indicesErrores = new Map();
  function indiceErrores(idioma) {
    if (!indicesErrores.has(idioma)) {
      indicesErrores.set(idioma, fetch(`curso/${idioma}/indice-errores.json`).then((r) => (r.ok ? r.json() : { errores: {} })).then((d) => d.errores ?? {}).catch(() => ({})));
    }
    return indicesErrores.get(idioma);
  }

  /** Explicación de un código de error: `rustc --explain` (sin red) y dónde lo trata el curso. @spec REQ-32 */
  async function explicarError(codigo) {
    let texto = null;
    let sinRust = false;
    try {
      texto = await invoke("runner_explain", { code: codigo });
    } catch {
      sinRust = true;
    }
    const indice = await indiceErrores(getLanguage());
    return { texto, sinRust, curso: indice[codigo] ?? [] };
  }

  function copyCode(text) {
    navigator.clipboard.writeText(text).then(
      () => showToast(t("visor.copiado")),
      () => showToast(t("action.copyDenied"), "error"),
    );
  }

  // Panel de práctica (src/practica/practica.js). El ejecutor (local o Playground) llega en T10 y T11.
  function setUpPractica() {
    progreso = window.DBVProgreso.create({ alCambiar: () => visor?.actualizarProgreso() });
    ejerciciosIA = window.DBVEjerciciosIA.create();
    tutor = window.DBVTutor.create({ t, estadoPractica: () => practica?.estado() ?? null });
    ejecutorLocal = window.DBVEjecutores.local({
      invoke,
      t,
      listen: (evento, alRecibir) => window.__TAURI__?.event?.listen(evento, alRecibir),
      avisarCrates,
    });
    ejecutorPlayground = window.DBVEjecutores.playground({ fetch: (...args) => fetch(...args), avisar: avisarEnvio, t });
    ejecutorLocal.detectar().then(() => practica.actualizarDonde());
    practica = window.DBVPractica.create({
      panel: document.querySelector("#practica"),
      crearEditor: (host, options) => loadEditor().then((editor) => editor.crear(host, options)),
      ejecutar: (peticion) => ejecutorActual().ejecutar(peticion),
      explicarError,
      clippy: (codigo) => invoke("runner_clippy", { code: codigo }),
      diferencias: (base, nuevo) => import("./ai/diff.js").then((m) => m.diffRegions(base, nuevo)),
      yaResuelto: (id) => progreso.resuelto(id),
      abrirCapitulo: (capitulo, reto) => (reto ? visor.abrirReto(capitulo, reto) : visor.abrir(capitulo)),
      abrirEnlace: (url) => openExternal(url),
      detener: () => ejecutorActual().detener(),
      donde,
      entrada: {
        soportada: () => donde() === "local",
        enviar: (texto) => ejecutorLocal.enviar(texto),
        cerrar: () => ejecutorLocal.cerrarEntrada(),
      },
      alternativas: () => (ejecutorLocal.disponible() ? ["local", "playground"] : ["playground"]),
      cambiar: (elegido) => localStorage.setItem(CLAVE_EJECUTOR, elegido),
      confirmar: aiConfirm,
      codigoGuardado: (id) => progreso.codigo(id),
      guardarCodigo: (id, texto) => (texto === null ? progreso.olvidarCodigo(id) : progreso.guardarCodigo(id, texto)),
      pedirAyuda: (modo) => askTutor(t(modo === "explicar" ? "tutor.pedirExplicacion" : "tutor.pedirPista")),
      alResolver: (id) => {
        // Un ejercicio de la IA no cuenta en el progreso del curso: se marca en su propia lista (REQ-37).
        if (window.DBVEjerciciosIA.esDeIA(id)) ejerciciosIA.marcar(id, "resuelto");
        else {
          retos?.resuelto(id);
          celebrarAvance();
        }
      },
      alEvento: avisarCurso,
      t,
    });
  }

  /** «Vengo de…» (REQ-38): el lenguaje de origen del alumno, '' si ninguno. Marca la pestaña de las comparaciones. */
  const vengoDe = () => window.DBVComparacion.leerPreferencia(localStorage);
  function elegirVengoDe(lenguaje) {
    const valor = window.DBVComparacion.LENGUAJES.includes(lenguaje) ? lenguaje : "";
    localStorage.setItem(window.DBVComparacion.CLAVE, valor);
    if (valor) comparaciones?.preferir(document.querySelector("#capitulo"), valor);
    for (const radio of document.querySelectorAll('input[name="vengo-de"]')) radio.checked = radio.value === valor; // la portada, si está abierta
    document.dispatchEvent(new CustomEvent("dbv-vengo-de", { detail: { lenguaje: valor } }));
  }

  // Visor de capítulos (src/visor/visor.js): el contenido lo construye `npm run curso` en `src/curso/`.
  function setUpVisor() {
    retos = window.DBVRetos.create({
      t,
      alEvento: (tipo) => {
        avisarCurso(tipo);
        if (tipo === "reto-correcto" || tipo === "hito") celebrarAvance();
      },
      progreso,
      capitulo: () => visor?.resumenAbierto()?.id ?? null,
      pedirTutor: (bloque, texto) => askTutor(tutor.peticionExplicar(bloque, texto)),
      confirmar: aiConfirm,
      abrirEjercicio: (ejercicio) => practica.abrir(ejercicio).catch(() => showToast(t("ai.loadFailed"), "error")),
    });
    comparaciones = window.DBVComparacion.create({ t, preferido: vengoDe });
    visor = window.DBVVisor.create({
      indice: document.querySelector("#indice"),
      articulo: document.querySelector("#capitulo"),
      navegacion: document.querySelector("#capitulo-nav"),
      anuncio: document.querySelector("#anuncio"),
      leer: (ruta) => fetch(ruta).then((response) => (response.ok ? response.text() : Promise.reject(new Error(`${ruta}: ${response.status}`)))),
      esOscuro: () => getComputedStyle(document.documentElement).colorScheme.startsWith("dark"),
      idioma: getLanguage,
      alCopiar: copyCode,
      progreso,
      tarjeta: (bloque) => (bloque.tipo === "comparacion" ? comparaciones.pintar(bloque) : retos.tarjeta(bloque)),
      vengoDe: { valor: vengoDe, elegir: elegirVengoDe, lenguajes: window.DBVComparacion.LENGUAJES, nombres: window.DBVComparacion.NOMBRES },
      alAbrirCodigo: (code) => practica.abrir(code).catch(() => showToast(t("ai.loadFailed"), "error")),
      conPortada: true,
      t,
    });
    document.querySelector("#btn-inicio").addEventListener("click", () => visor.abrirPortada());
    visor.observar();
    document.addEventListener("dbv-lang-changed", () => visor.cargarIndice());
  }

  // Menú «Temas y colores» (src/theme/): en tu app puedes abrirlo también desde un menú «Preferencias».
  function setUpThemes() {
    themeDialog = window.DBVThemeDialog.create({ getLang: getLanguage, quickHost: document.querySelector("#theme-quick") });
    document.querySelector("#btn-themes").addEventListener("click", themeDialog.open);
    document.querySelector("#btn-progreso").addEventListener("click", async () => {
      const eleccion = await aiConfirm({
        title: t("progreso.borrarTitulo"),
        text: t("progreso.borrarTexto"),
        choices: [
          { key: "cancel", label: t("practica.cancelar") },
          { key: "ok", label: t("progreso.borrar"), tone: "danger" },
        ],
      });
      if (eleccion === "ok" && progreso.borrar()) {
        const abierto = visor.contexto()?.id;
        if (abierto) await visor.abrir(abierto);
        showToast(t("progreso.borrado"), "success");
      }
    });
  }

  /** «Ejercicios de la IA…»: abre uno de los últimos o borra la lista (no toca el progreso del curso). @spec REQ-37 */
  async function mostrarEjerciciosIA() {
    const lista = ejerciciosIA.lista().slice(-5).reverse();
    const eleccion = await aiConfirm({
      title: t("ejerciciosIA.titulo"),
      text: lista.length ? t("ejerciciosIA.texto", { n: ejerciciosIA.lista().length }) : t("ejerciciosIA.vacio"),
      choices: [
        { key: "cancel", label: t("guia.cerrar") },
        ...lista.map((e) => ({ key: e.id, label: `${e.estado === "resuelto" ? "✓ " : ""}${e.titulo}` })),
        ...(lista.length ? [{ key: "borrar", label: t("ejerciciosIA.borrar"), tone: "danger" }] : []),
      ],
    });
    const elegido = lista.find((e) => e.id === eleccion);
    if (elegido) {
      await practica.abrir({ id: elegido.id, titulo: elegido.titulo, codigo: elegido.inicial, tests: elegido.tests, solucion: elegido.solucion, enunciado: elegido.enunciado, origen: "ia" });
      practica.mostrar();
    } else if (eleccion === "borrar" && ejerciciosIA.borrar()) showToast(t("ejerciciosIA.borrados"), "success");
  }

  /** Preferencias que viajan con el progreso al exportarlo (REQ-35): las de los personajes (y, desde la ola 3, «Vengo de…»). */
  const PREFERENCIAS_EXPORTADAS = ["dbv-rust-course.personajes", "dbv-rust-course.vengo-de"];

  /** Exportar e importar el progreso: el diálogo de ficheros lo abre Rust (`progreso_fichero.rs`). @spec REQ-35 */
  function setUpExportarProgreso() {
    document.querySelector("#btn-progreso-exportar").addEventListener("click", async () => {
      const preferencias = Object.fromEntries(PREFERENCIAS_EXPORTADAS.map((k) => [k, localStorage.getItem(k)]).filter(([, v]) => v !== null));
      const nombre = `progreso-curso-rust-${new Date().toISOString().slice(0, 10)}.json`;
      try {
        const guardado = await invoke("progreso_exportar", { contenido: progreso.paquete(preferencias), nombre });
        if (guardado) showToast(t("progreso.exportado", { nombre: guardado }), "success");
      } catch (error) {
        showToast(t("progreso.exportarError", { error: String(error) }), "error");
      }
    });
    document.querySelector("#btn-progreso-importar").addEventListener("click", async () => {
      let texto = null;
      try {
        texto = await invoke("progreso_importar");
      } catch (error) {
        showToast(t("progreso.importarError.leer", { error: String(error) }), "error");
      }
      const leido = texto === null ? null : window.DBVProgreso.leerPaquete(texto);
      if (leido && !leido.ok) showToast(t(`progreso.importarError.${leido.error}`), "error");
      const modo = leido?.ok
        ? await aiConfirm({
            title: t("progreso.importarTitulo"),
            text: t("progreso.importarTexto"),
            choices: [
              { key: "cancel", label: t("practica.cancelar") },
              { key: "combinar", label: t("progreso.combinar") },
              { key: "sustituir", label: t("progreso.sustituir"), tone: "danger" },
            ],
          })
        : "cancel";
      if ((modo === "combinar" || modo === "sustituir") && progreso.importar(leido.progreso, modo)) {
        for (const k of PREFERENCIAS_EXPORTADAS) if (k in leido.preferencias) localStorage.setItem(k, leido.preferencias[k]);
        const modoPersonajes = leido.preferencias["dbv-rust-course.personajes"];
        if (modoPersonajes) personajes?.cambiarModo(modoPersonajes);
        const abierto = visor.contexto()?.id;
        if (abierto) await visor.abrir(abierto);
        showToast(t("progreso.importado"), "success");
      }
    });
  }

  function setAlwaysOnTopButtonState(active) {
    const key = active ? "toolbar.alwaysOnTopActive" : "toolbar.alwaysOnTop";
    btnAlwaysOnTop.setAttribute("data-i18n-title", key);
    btnAlwaysOnTop.title = t(key);
    btnAlwaysOnTop.setAttribute("aria-checked", String(Boolean(active)));
  }

  /** Herramientas del agente de IA sobre la ventana (src/mcp/mcpBridge.js): abrir capítulos, mostrar código, etc. */
  function setUpMcp() {
    const eventos = window.__TAURI__?.event;
    if (!eventos) return;
    window.DBVMcp.create({
      visor,
      practica,
      progreso,
      ejerciciosIA,
      personajes: () => personajes,
      confirmar: aiConfirm,
      mostrarPanel: (id) => (id === "practica" ? practica.mostrar() : paneles.mostrar(id, true)),
      aviso: showToast,
      t,
    }).conectar({
      escuchar: (evento, alRecibir) => eventos.listen(evento, alRecibir),
      responder: (id, value) => invoke("mcp_reply", { id, value }),
    });
  }

  /** Paneles (índice, contenido, editor, IA) y menús de la cabecera: src/ui/. */
  function setUpPaneles() {
    paneles = window.DBVPaneles.create({
      layout: document.querySelector("#layout"),
      selector: document.querySelector("#mode-switcher"),
      t,
      alternar: {
        practica: () => (practica.visible() ? practica.cerrar() : practica.mostrar()),
        ia: toggleAssistant,
      },
    });

    const elegirEjecutor = (donde) => {
      localStorage.setItem(CLAVE_EJECUTOR, donde);
      practica.actualizarDonde();
      refrescarMenus();
    };
    const refrescarMenus = () => {
      const actual = donde();
      for (const radio of document.querySelectorAll("[data-personajes]")) radio.setAttribute("aria-checked", String(radio.dataset.personajes === personajes?.modo()));
      for (const radio of document.querySelectorAll("[data-vengo-de]")) radio.setAttribute("aria-checked", String(radio.dataset.vengoDe === vengoDe()));
      for (const radio of document.querySelectorAll("[data-ejecutor]")) {
        radio.setAttribute("aria-checked", String(radio.dataset.ejecutor === actual));
        radio.disabled = radio.dataset.ejecutor === "local" && !ejecutorLocal.disponible();
      }
      const hayCodigo = Boolean(practica.estado());
      document.querySelector("#mi-contexto").disabled = !hayCodigo;
      document.querySelector("#mi-copiar-contexto").disabled = !hayCodigo;
    };
    window.DBVMenus.init(document.querySelector(".topbar"), { alAbrir: refrescarMenus });
    // El modo cambia desde el menú, desde la × de la esquina o desde la IA: el tick siempre al día.
    document.addEventListener("dbv-personajes-modo", refrescarMenus);
    document.addEventListener("dbv-vengo-de", refrescarMenus);

    for (const radio of document.querySelectorAll("[data-ejecutor]")) radio.addEventListener("click", () => elegirEjecutor(radio.dataset.ejecutor));
    for (const radio of document.querySelectorAll("[data-personajes]")) radio.addEventListener("click", () => personajes?.cambiarModo(radio.dataset.personajes));
    for (const radio of document.querySelectorAll("[data-vengo-de]")) radio.addEventListener("click", () => elegirVengoDe(radio.dataset.vengoDe));
    document.querySelector("#mi-asistente").addEventListener("click", toggleAssistant);
    document.querySelector("#mi-instalar-rust").addEventListener("click", () => mostrarGuiaRust());
    document.querySelector("#mi-ejercicios-ia").addEventListener("click", () => mostrarEjerciciosIA());
    document.querySelector("#mi-conectar").addEventListener("click", () => loadAi().then((app) => app.openConnect()).catch(() => {}));
    document.querySelector("#mi-contexto").addEventListener("click", () => {
      practica.mostrar();
      practica.alternarContexto();
    });
    document.querySelector("#mi-copiar-contexto").addEventListener("click", () => {
      const programa = practica.contexto();
      if (programa) copyCode(programa);
      else showToast(t("menu.sinCodigo"));
    });
    document.querySelector("#pref-temas").addEventListener("click", () => themeDialog.open());
    document.querySelector("#pref-restablecer").addEventListener("click", () => paneles.restablecer());

    // En macOS estos dos menús van en la barra del sistema (REQ-44).
    const eventos = window.__TAURI__?.event;
    if (eventos) window.DBVNativeMenu.create({ t, sincronizar: refrescarMenus, invocar: invoke, escuchar: eventos.listen });
  }

  async function toggleAlwaysOnTop() {
    const current = await currentWindow.isAlwaysOnTop();
    await currentWindow.setAlwaysOnTop(!current);
    setAlwaysOnTopButtonState(!current);
  }

  async function openAboutModal() {
    const version = await getVersion();
    aboutVersionEl.textContent = t("about.version", { version });
    window.DBVFuentes.pintar(document.querySelector("#about-fuentes"), { t, abrir: (url) => openExternal(url) });
    aboutModalEl.classList.remove("hidden");
  }

  // REQ-24: guía de instalación de Rust. No descarga ni ejecuta nada: enseña los pasos y, si el alumno lo pide, abre la página oficial.
  async function mostrarGuiaRust() {
    const { guia, plataforma, URL_OFICIAL } = window.DBVGuiaRust;
    await ejecutorLocal.detectar();
    const g = guia({ plataforma: plataforma(navigator.userAgent), version: ejecutorLocal.version(), cargo: ejecutorLocal.tieneCargo() }, t);
    const respuesta = await aiConfirm({
      title: g.titulo,
      text: g.texto,
      choices: [
        { key: "cancel", label: t("guia.cerrar") },
        { key: "abrir", label: t("guia.abrir"), tone: "primary" },
      ],
    });
    if (respuesta === "abrir") openExternal(URL_OFICIAL);
    practica?.actualizarDonde();
  }

  function openExternal(url) {
    const opener = window.__TAURI__?.opener;
    if (opener) opener.openUrl(url).catch(() => showToast(t("ai.loadFailed"), "error"));
    else window.open(url, "_blank", "noopener,noreferrer");
  }

  function closeAboutModal() {
    aboutModalEl.classList.add("hidden");
  }

  async function handleCloseRequested(event) {
    // Sin cambios sin guardar: no se llama a event.preventDefault(), así que Tauri completa el
    // cierre por su cuenta (internamente invoca destroy() — no hace falta llamarlo a mano).
    if (!isDirty) {
      aiApp?.dispose?.();
      return;
    }

    // Sin este guardián, un segundo cierre (doble clic en la X, Alt+F4 repetido) mientras el modal
    // ya está abierto reabriría un segundo modal encima del primero.
    if (closeConfirmPending) {
      event.preventDefault();
      return;
    }
    closeConfirmPending = true;

    const shouldClose = await confirmDiscardChanges();
    closeConfirmPending = false;

    // Solo se cancela el cierre si el usuario NO confirma. Si confirma, no se llama a
    // preventDefault() y Tauri procede a cerrar la ventana por su cuenta (patrón validado en
    // dbv-md-reader, ADR-030 de su memory.md: el wrapper de @tauri-apps/api/window hace destroy()
    // internamente cuando el handler no cancela el evento).
    if (!shouldClose) {
      event.preventDefault();
      return;
    }
    // Se detienen la respuesta en curso y el agente, si los hay.
    aiApp?.dispose?.();
  }

  window.addEventListener("DOMContentLoaded", async () => {
    discardModalEl = document.querySelector("#discard-modal");
    langSelectEl = document.querySelector("#lang-select");
    aboutModalEl = document.querySelector("#about-modal");
    aboutVersionEl = document.querySelector("#about-version");
    btnAlwaysOnTop = document.querySelector("#btn-always-on-top");
    btnAi = document.querySelector("#btn-ai");
    aiPanelEl = document.querySelector("#ai-panel-container");
    connectModalEl = document.querySelector("#ai-connect-modal");
    currentWindow = getCurrentWindow();

    // Listeners primero: si alguna llamada async al backend fallara, la interfaz seguiría
    // respondiendo en vez de quedarse muerta sin ningún error visible.
    langSelectEl.addEventListener("change", () => {
      setLanguage(langSelectEl.value);
    });

    btnAlwaysOnTop.addEventListener("click", toggleAlwaysOnTop);
    document.querySelector("#btn-about").addEventListener("click", openAboutModal);
    document.querySelector("#about-close").addEventListener("click", closeAboutModal);
    document.querySelector("#ai-connect-close").addEventListener("click", closeConnectModal);
    document.querySelector("#ai-connect-backdrop").addEventListener("click", closeConnectModal);

    const closeWithEscape = {
      "about-modal": closeAboutModal,
      "discard-modal": () => document.querySelector("#discard-cancel").click(),
    };
    document.querySelectorAll(".modal-overlay").forEach((overlay) => {
      window.DBVDialogFocus.manage(overlay, { onEscape: closeWithEscape[overlay.id] });
    });

    document.addEventListener("keydown", (event) => {
      const mod = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();
      if (event.key === "Escape" && !connectModalEl.classList.contains("hidden")) {
        closeConnectModal();
      } else if (mod && event.shiftKey && key === "i") {
        event.preventDefault();
        toggleAssistant();
      }
    });

    setUpThemes();
    setUpExportarProgreso();
    langSelectEl.value = getLanguage();
    applyTranslations();
    setUpPractica();
    setUpVisor();
    setUpPaneles();
    setUpMcp();
    setUpPersonajes();
    setAlwaysOnTopButtonState(await currentWindow.isAlwaysOnTop());
    workspaceRoot = await invoke("exercise_workspace").catch(() => null);
    await visor.cargarIndice();

    await currentWindow.onCloseRequested(handleCloseRequested);
  });
})();
