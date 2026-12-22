// =============================================================================
// dbv-rust-course — Panel de práctica: editor de código y consola
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Recibe el código de un bloque de la teoría (o de un ejercicio), lo deja editar y lo ejecuta con el ejecutor que
// le inyecta la app (local o Playground). Solo hay una ejecución a la vez y cada una lleva un número: el resultado de
// una ejecución que ya no es la actual (se detuvo, se cerró el panel o se abrió otro código) se descarta.
//
// IIFE y script clásico (NATIVE_DESKTOP_APPS.md §3). Expone `window.DBVPractica`.
//
// @spec REQ-09, REQ-22, REQ-32, REQ-33, REQ-34, REQ-37, RNF-05

(function () {
  /**
   * @param {object} o
   * @param {HTMLElement} o.panel  contenedor (`<aside>`), oculto hasta que se abre un código
   * @param {(host: HTMLElement, opciones: object) => Promise<{obtener, poner, enfocar, destruir}>} o.crearEditor
   * @param {(peticion: {codigo: string}) => Promise<{ok: boolean, value?: object, error?: string}>} o.ejecutar
   * @param {() => Promise<void>} [o.detener]  cancela la ejecución en curso
   * @param {{soportada: () => boolean, enviar: (texto: string) => Promise<void>, cerrar: () => Promise<void>}} [o.entrada]  entrada por teclado de un programa en marcha (REQ-22); `soportada` dice si el ejecutor actual la admite
   * @param {() => string|null} o.donde  «local», «playground» o `null` si no hay dónde ejecutar
   * @param {() => string[]} [o.alternativas]  dónde se puede ejecutar; con más de una se ofrece cambiar
   * @param {(donde: string) => void} [o.cambiar]
   * @param {(id: string) => string|null} [o.codigoGuardado]  último código del alumno en ese id
   * @param {(id: string, texto: string|null) => void} [o.guardarCodigo]  `null` para olvidarlo
   * @param {(modo: 'pista'|'explicar') => void} [o.pedirAyuda]  si existe, el panel ofrece «Pedir una pista al tutor» o,
   *   si el código del editor acaba de ejecutarse sin errores, que el tutor lo explique (`explicar`)
   * @param {(id: string) => void} [o.alResolver]  se llama cuando pasan los tests de un ejercicio
   * @param {(base: string, nuevo: string) => Promise<object[]>} [o.diferencias]  zonas de `diffRegions` (src/ai/diff.js): con ellas, un ejercicio resuelto se puede comparar con su solución (REQ-34)
   * @param {(id: string) => boolean} [o.yaResuelto]  si el ejercicio ya estaba resuelto al abrirlo
   * @param {(codigo: string) => Promise<{ok: boolean, diagnostics: string}>} [o.clippy]  si existe, al resolver se ofrece revisar el código con clippy (REQ-33); rechaza con `sin-clippy` o `sin-rust`
   * @param {(codigo: string) => Promise<{texto: string|null, sinRust: boolean, curso: object[]}>} [o.explicarError]  si existe, los códigos de error de la consola se pueden pulsar (REQ-32)
   * @param {(capitulo: string, reto: string|null) => void} [o.abrirCapitulo]
   * @param {(url: string) => void} [o.abrirEnlace]
   * @param {(opciones: object) => Promise<string>} o.confirmar  diálogo con botones (resuelve con la `key` elegida)
   * @param {(clave: string, vars?: object) => string} o.t
   */
  /** Iconos de los botones (trazo, heredan el color del texto). */
  const ICONOS = {
    play: '<svg aria-hidden="true" viewBox="0 0 20 20" width="14" height="14" fill="currentColor"><path d="M6 4.2v11.6a.6.6 0 0 0 .9.5l9-5.8a.6.6 0 0 0 0-1L6.9 3.7a.6.6 0 0 0-.9.5z"/></svg>',
    stop: '<svg aria-hidden="true" viewBox="0 0 20 20" width="14" height="14" fill="currentColor"><rect x="5" y="5" width="10" height="10" rx="1.5"/></svg>',
    undo: '<svg aria-hidden="true" viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h8a4 4 0 0 1 0 8H8"/><path d="M7 5L4 8l3 3"/></svg>',
    swap: '<svg aria-hidden="true" viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h11l-3-3"/><path d="M16 13H5l3 3"/></svg>',
    code: '<svg aria-hidden="true" viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 6L3 10l4 4"/><path d="M13 6l4 4-4 4"/></svg>',
    spark: '<svg aria-hidden="true" viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2.5l1.7 4.3 4.3 1.7-4.3 1.7L10 14.5l-1.7-4.3L4 8.5l4.3-1.7z"/></svg>',
  };

  function create(o) {
    let editor = null;
    let actual = null; // { id, titulo, inicial, tests }
    let alCambiarActual = null; // el editor se crea una vez: este enlace apunta al código abierto ahora
    let ejecucion = 0; // número de la ejecución vigente; 0 = ninguna
    let contador = 0;
    let refs = null;

    /** ¿Lo que se va a ejecutar lee del teclado? Es la misma regla que aplica el ejecutor local de Rust. */
    const leeTeclado = () => Boolean(actual && !actual.tests && componer().includes('stdin'));

    function montarDom() {
      const cabecera = document.createElement('div');
      cabecera.className = 'practica-cabecera';
      const titulo = document.createElement('h2');
      titulo.id = 'practica-titulo';
      const cerrar = document.createElement('button');
      cerrar.type = 'button';
      cerrar.className = 'btn-icon';
      cerrar.textContent = '✕';
      cerrar.title = o.t('practica.cerrar');
      cerrar.setAttribute('aria-label', o.t('practica.cerrar'));
      cabecera.append(titulo, cerrar);

      const donde = document.createElement('p');
      donde.className = 'practica-donde';
      const host = document.createElement('div');
      host.className = 'practica-editor';

      const acciones = document.createElement('div');
      acciones.className = 'practica-acciones';
      const boton = (clave, clase, icono) => {
        const b = document.createElement('button');
        b.type = 'button';
        if (clase) b.className = clase;
        if (icono) b.insertAdjacentHTML('afterbegin', ICONOS[icono]);
        const texto = document.createElement('span');
        texto.textContent = o.t(clave);
        b.append(texto);
        return b;
      };
      const ejecutar = boton('practica.ejecutar', 'practica-ejecutar', 'play');
      const detener = boton('practica.detener', 'practica-detener', 'stop');
      detener.classList.add('hidden');
      const reiniciar = boton('practica.reiniciar', '', 'undo');
      const cambiar = boton('practica.cambiarA', 'practica-cambiar', 'swap');
      const contexto = boton('practica.verContexto', 'practica-contexto-btn', 'code');
      contexto.setAttribute('aria-expanded', 'false');
      acciones.append(ejecutar, detener, reiniciar, contexto, cambiar);
      const ayuda = o.pedirAyuda ? boton('practica.pedirAyuda', 'practica-ayuda', 'spark') : null;
      if (ayuda) {
        ayuda.addEventListener('click', () => o.pedirAyuda(funciona() ? 'explicar' : 'pista'));
        acciones.append(ayuda);
      }
      const programa = document.createElement('div');
      programa.className = 'practica-programa hidden';
      programa.id = 'practica-programa';
      contexto.setAttribute('aria-controls', programa.id);

      const estado = document.createElement('p');
      estado.className = 'practica-estado';
      estado.setAttribute('role', 'status');
      const consola = document.createElement('pre');
      consola.className = 'practica-consola';
      consola.setAttribute('role', 'log');
      consola.setAttribute('aria-label', o.t('practica.consola'));
      consola.tabIndex = 0; // se puede recorrer con el teclado: tiene su propio desplazamiento

      // Entrada por teclado del programa en marcha (REQ-22): solo se ve mientras el programa la espera.
      const entrada = document.createElement('form');
      entrada.className = 'practica-entrada hidden';
      const entradaEtiqueta = document.createElement('label');
      entradaEtiqueta.htmlFor = 'practica-entrada-texto';
      entradaEtiqueta.textContent = o.t('practica.entrada');
      const entradaTexto = document.createElement('input');
      entradaTexto.type = 'text';
      entradaTexto.id = 'practica-entrada-texto';
      entradaTexto.autocomplete = 'off';
      entradaTexto.spellcheck = false;
      entradaTexto.setAttribute('aria-describedby', 'practica-entrada-ayuda');
      const entradaEnviar = boton('practica.enviar', '');
      entradaEnviar.type = 'submit';
      const entradaFin = boton('practica.finEntrada', '');
      const entradaAyuda = document.createElement('p');
      entradaAyuda.id = 'practica-entrada-ayuda';
      entradaAyuda.className = 'practica-entrada__ayuda';
      entradaAyuda.textContent = o.t('practica.entradaAyuda');
      entrada.append(entradaEtiqueta, entradaTexto, entradaEnviar, entradaFin, entradaAyuda);

      const crates = document.createElement('p');
      crates.className = 'practica-crates hidden';

      const vacio = document.createElement('p');
      vacio.className = 'practica-vacio';
      vacio.textContent = o.t('practica.vacio');
      const contenido = document.createElement('div');
      contenido.className = 'practica-contenido';
      // Código que propone la IA (REQ-29): se dice quién lo escribió y que hay que leerlo antes de ejecutarlo.
      const avisoIA = document.createElement('p');
      avisoIA.className = 'practica-aviso-ia hidden';
      avisoIA.setAttribute('role', 'note');
      avisoIA.textContent = o.t('practica.avisoIA');
      // Ejercicio propuesto por la IA (REQ-37): su enunciado, encima del editor.
      const enunciado = document.createElement('p');
      enunciado.className = 'practica-enunciado hidden';
      // Errores pulsables (REQ-32): el panel de la explicación va justo debajo de la consola.
      const explicacion = o.explicarError && window.DBVErrores
        ? window.DBVErrores.panel({ t: o.t, explicar: o.explicarError, abrirCapitulo: (c, r) => o.abrirCapitulo?.(c, r), abrirEnlace: (url) => o.abrirEnlace?.(url) })
        : null;
      // Clippy al resolver (REQ-33): una oferta opcional, no cambia el «resuelto».
      const clippy = document.createElement('div');
      clippy.className = 'practica-clippy hidden';
      const clippyOferta = boton('practica.clippyOferta', 'btn-secundario');
      const clippyResultado = document.createElement('div');
      clippyResultado.className = 'practica-clippy__resultado';
      clippyResultado.setAttribute('role', 'status');
      // Comparar con la solución (REQ-34): vista en paralelo, el editor sigue ahí con el código del alumno.
      const compararBtn = boton('practica.comparar', 'btn-secundario');
      const comparar = document.createElement('section');
      comparar.className = 'practica-comparar hidden';
      comparar.setAttribute('aria-labelledby', 'practica-comparar-titulo');
      const compararCab = document.createElement('div');
      compararCab.className = 'practica-comparar__cabecera';
      const compararTitulo = document.createElement('h3');
      compararTitulo.id = 'practica-comparar-titulo';
      compararTitulo.tabIndex = -1;
      compararTitulo.textContent = o.t('practica.compararTitulo');
      const volver = boton('practica.volverEditor', '');
      compararCab.append(compararTitulo, volver);
      const compararCuerpo = document.createElement('div');
      compararCuerpo.className = 'practica-comparar__cuerpo';
      comparar.append(compararCab, compararCuerpo);
      clippy.append(clippyOferta, compararBtn, clippyResultado, comparar);
      contenido.append(donde, crates, avisoIA, enunciado, host, acciones, programa, estado, clippy, consola, ...(explicacion ? [explicacion.nodo] : []), entrada);
      o.panel.replaceChildren(cabecera, vacio, contenido);
      refs = { titulo, cerrar, donde, avisoIA, host, ayuda, ejecutar, detener, reiniciar, cambiar, contexto, programa, vacio, contenido, estado, consola, entrada, entradaTexto, entradaFin, crates, explicacion, enunciado, clippy, clippyOferta, clippyResultado, compararBtn, comparar, compararTitulo, compararCuerpo };
      clippyOferta.addEventListener('click', revisarConClippy);
      compararBtn.addEventListener('click', compararConSolucion);
      volver.addEventListener('click', () => {
        comparar.classList.add('hidden');
        editor?.enfocar();
      });
      entrada.addEventListener('submit', (e) => {
        e.preventDefault();
        enviarLinea();
      });
      entradaFin.addEventListener('click', cerrarEntrada);
      contexto.addEventListener('click', () => alternarContexto());
      cerrar.addEventListener('click', cerrarPanel);
      ejecutar.addEventListener('click', lanzar);
      detener.addEventListener('click', parar);
      reiniciar.addEventListener('click', reiniciarCodigo);
      cambiar.addEventListener('click', () => {
        const otro = (o.alternativas?.() ?? []).find((d) => d !== o.donde());
        if (otro && ejecucion === 0) {
          o.cambiar(otro);
          mostrarDonde();
        }
      });
    }

    /** Manda al programa la línea escrita y la deja en la consola, como haría una terminal. @spec REQ-22 */
    async function enviarLinea() {
      const texto = refs.entradaTexto.value;
      if (ejecucion !== 0 && o.entrada) {
        try {
          await o.entrada.enviar(texto);
          refs.consola.textContent += `${texto}\n`;
          refs.entradaTexto.value = '';
        } catch (error) {
          refs.estado.textContent = String(error?.message ?? error);
        }
        refs.entradaTexto.focus();
      }
    }

    async function cerrarEntrada() {
      if (ejecucion !== 0 && o.entrada) {
        try {
          await o.entrada.cerrar();
          refs.estado.textContent = o.t('practica.entradaCerrada');
        } catch (error) {
          refs.estado.textContent = String(error?.message ?? error);
        }
      }
    }

    /** La fila de entrada solo se ve con un programa en marcha que lee del teclado y un ejecutor que lo admite. */
    function mostrarEntrada(si) {
      refs.entrada.classList.toggle('hidden', !(si && o.entrada?.soportada()));
    }

    function mostrarDonde() {
      const donde = o.donde();
      refs.donde.textContent = donde ? o.t('practica.dondeEjecuta', { donde: o.t(`practica.donde.${donde}`) }) : o.t('practica.sinEjecutor');
      refs.ejecutar.disabled = !donde || ejecucion !== 0;
      const otro = (o.alternativas?.() ?? []).find((d) => d !== donde);
      refs.cambiar.classList.toggle('hidden', !otro);
      if (otro) refs.cambiar.querySelector('span').textContent = o.t('practica.cambiarA', { donde: o.t(`practica.donde.${otro}`) });
    }

    function ocupado(si) {
      refs.ejecutar.disabled = si || !o.donde();
      refs.detener.classList.toggle('hidden', !si);
      refs.reiniciar.disabled = si;
      refs.cambiar.disabled = si;
      mostrarEntrada(si && leeTeclado());
    }

    /** Lo que se compila de verdad: el código del editor y, si es un ejercicio, los tests que añade el curso. */
    function partes() {
      return { tuyo: editor ? editor.obtener() : '', curso: actual?.tests || '' };
    }

    function componer() {
      const { tuyo, curso } = partes();
      return curso ? `${tuyo}\n\n${curso}` : tuyo;
    }

    /** Pinta el programa completo, separando lo del alumno de lo que añade el curso. */
    function pintarContexto() {
      const { tuyo, curso } = partes();
      const bloque = (clase, titulo, texto) => {
        const caja = document.createElement('div');
        caja.className = `practica-programa__parte ${clase}`;
        const cab = document.createElement('p');
        cab.className = 'practica-programa__titulo';
        cab.textContent = titulo;
        const pre = document.createElement('pre');
        pre.tabIndex = 0;
        pre.setAttribute('aria-label', titulo);
        const code = document.createElement('code');
        code.textContent = texto.replace(/\s+$/, '');
        pre.append(code);
        caja.append(cab, pre);
        return caja;
      };
      const nota = document.createElement('p');
      nota.className = 'practica-programa__nota';
      nota.textContent = o.t(curso ? 'practica.contextoTests' : 'practica.contextoTal');
      const hijos = [nota, bloque('es-tuyo', o.t('practica.contextoTuyo'), tuyo)];
      if (curso) hijos.push(bloque('es-curso', o.t('practica.contextoCurso'), curso));
      refs.programa.replaceChildren(...hijos);
    }

    function alternarContexto(forzar) {
      let abierto = false;
      if (refs && actual) {
        abierto = forzar ?? refs.programa.classList.contains('hidden');
        if (abierto) pintarContexto();
        refs.programa.classList.toggle('hidden', !abierto);
        refs.contexto.setAttribute('aria-expanded', String(abierto));
      }
      return abierto;
    }

    function escribir(texto) {
      refs.consola.textContent = texto;
      if (!texto) {
        refs.explicacion?.ocultar();
        ofrecerTrasResolver(false);
      }
    }

    /**
     * Lo que se ofrece con un ejercicio resuelto: clippy (REQ-33) y comparar con la solución (REQ-34). Borra lo anterior.
     * @spec REQ-33, REQ-34
     */
    function ofrecerTrasResolver(si) {
      const conClippy = Boolean(si && o.clippy);
      const conComparar = Boolean(si && o.diferencias && actual?.solucion);
      refs.clippy.classList.toggle('hidden', !(conClippy || conComparar));
      refs.clippyOferta.classList.toggle('hidden', !conClippy);
      refs.compararBtn.classList.toggle('hidden', !conComparar);
      refs.clippyOferta.disabled = false;
      refs.clippyResultado.replaceChildren();
      refs.comparar.classList.add('hidden');
    }

    /** Vista en paralelo del código del alumno y la solución del curso. @spec REQ-34 */
    async function compararConSolucion() {
      const mio = actual;
      let contenido;
      try {
        const zonas = await o.diferencias(editor.obtener(), mio.solucion);
        contenido = window.DBVComparar.hayCambios(zonas)
          ? window.DBVComparar.pintar(zonas, o.t)
          : Object.assign(document.createElement('p'), { textContent: o.t('practica.compararIgual') });
      } catch (error) {
        contenido = Object.assign(document.createElement('p'), { textContent: o.t('practica.compararNoSePudo', { error: String(error?.message ?? error) }) });
      }
      if (actual === mio) {
        refs.compararCuerpo.replaceChildren(contenido);
        refs.comparar.classList.remove('hidden');
        refs.compararTitulo.focus();
      }
    }

    /** Pasa clippy al código del alumno (sin los tests ni ejecutar nada) y enseña sus sugerencias. @spec REQ-33 */
    async function revisarConClippy() {
      const mio = actual;
      refs.clippyOferta.disabled = true;
      refs.clippyResultado.textContent = o.t('practica.clippyRevisando');
      let partes;
      try {
        const r = await o.clippy(editor.obtener());
        const avisos = /^(warning|error)/m.test(r.diagnostics ?? '');
        const pre = document.createElement('pre');
        pre.className = 'practica-clippy__texto';
        pre.tabIndex = 0;
        pre.textContent = r.diagnostics;
        partes = avisos ? [document.createTextNode(o.t('practica.clippyAvisos')), pre] : [document.createTextNode(o.t('practica.clippyLimpio'))];
      } catch (error) {
        const motivo = String(error?.message ?? error);
        const clave = motivo === 'sin-clippy' ? 'practica.clippySin' : motivo === 'sin-rust' ? 'practica.clippySinRust' : null;
        partes = [document.createTextNode(clave ? o.t(clave) : o.t('practica.clippyNoSePudo', { error: motivo }))];
      }
      if (actual === mio) {
        refs.clippyResultado.replaceChildren(...partes);
        refs.clippyOferta.disabled = false;
      }
    }

    /** Convierte los `error[Exxxx]` de la consola en botones que abren su explicación. @spec REQ-32 */
    function enlazarErrores() {
      if (refs.explicacion) {
        window.DBVErrores.enlazar(refs.consola, {
          t: o.t,
          alPulsar: (codigo, boton) => {
            refs.explicacion.mostrar(codigo, boton);
            o.alEvento?.('pista-error');
          },
        });
      }
    }

    /** Lo que escribe en vivo un programa interactivo (si la ejecución sigue siendo la vigente). */
    function alSalida(numero, evento) {
      if (ejecucion === numero) refs.consola.textContent += evento.text;
    }

    /** Texto con `código` entre comillas invertidas → nodos de texto y `<code>` (nunca HTML). @spec REQ-37 */
    function conCodigo(texto) {
      return String(texto ?? '').split('`')
        .map((trozo, i) => (i % 2 ? Object.assign(document.createElement('code'), { textContent: trozo }) : document.createTextNode(trozo)))
        .filter((nodo) => nodo.textContent);
    }

    /**
     * ¿El código del editor es el que acaba de ejecutarse sin errores? Entonces no hay pista que dar: el botón del tutor
     * pide que se lo explique (el alumno quiere entenderlo, no arreglarlo).
     */
    const funciona = () => Boolean(actual?.funcionaCon != null && editor && editor.obtener() === actual.funcionaCon);
    function rotularAyuda() {
      const texto = refs?.ayuda?.querySelector('span');
      if (texto) texto.textContent = o.t(funciona() ? 'practica.pedirExplicacion' : 'practica.pedirAyuda');
    }

    /** Qué deben saber los personajes de una ejecución (REQ-39): resuelto, error de compilación, tests fallidos. */
    function eventoDe(resultado, resuelto) {
      let evento = null;
      if (resuelto) evento = 'resuelto';
      else if (/error\[E\d{4}\]|^error(\[|:)/m.test(resultado.error ?? '')) evento = 'error-compilador';
      else if (!resultado.exito && actual.tests) evento = 'fallo';
      return evento;
    }

    /** Texto de la consola a partir del resultado de una ejecución. */
    function formatear(resultado) {
      const { salida = '', error = '', detalle = '' } = resultado;
      return [salida, error, detalle].filter((parte) => parte.trim()).join('\n').trimEnd();
    }

    /** Los riesgos del código de la IA que el alumno aún no ha visto (REQ-29); vacío si no es de la IA o ya los aceptó. */
    function riesgosSinAvisar() {
      return actual?.origenIA && !actual.avisado ? (window.DBVRiesgos?.detectar(componer()) ?? []) : [];
    }

    /** Un código de la IA que toca archivos, red, procesos, entorno o `unsafe` pide confirmación la primera vez. */
    async function aceptaRiesgos(riesgos) {
      const eleccion = await o.confirmar({
        title: o.t('practica.riesgosTitulo'),
        text: `${o.t('practica.riesgosTexto')} ${riesgos.map((r) => o.t(`practica.riesgo.${r}`)).join(' · ')}`,
        choices: [
          { key: 'cancel', label: o.t('practica.cancelar') },
          { key: 'ok', label: o.t('practica.ejecutarIgual'), tone: 'danger' },
        ],
      });
      if (eleccion === 'ok' && actual) actual.avisado = true;
      return eleccion === 'ok';
    }

    async function lanzar() {
      let result = false;
      // Sin riesgos no se espera nada: la ejecución empieza en el mismo instante que antes.
      const riesgos = editor && actual && ejecucion === 0 && o.donde() ? riesgosSinAvisar() : [];
      const permitido = riesgos.length ? await aceptaRiesgos(riesgos) : true;
      if (permitido && editor && actual && ejecucion === 0 && o.donde()) {
        contador += 1;
        const mia = contador;
        ejecucion = mia;
        ocupado(true);
        escribir('');
        refs.estado.textContent = o.t('practica.ejecutando');
        const ejecutado = editor.obtener();
        let respuesta;
        try {
          respuesta = await o.ejecutar({ codigo: componer(), tests: Boolean(actual.tests), dependencias: actual.dependencias ?? [], alSalida: (evento) => alSalida(mia, evento) });
          if (ejecucion === mia && respuesta.ok && respuesta.value.enVivo) {
            // La salida ya está en la consola: solo falta lo que añade el ejecutor (límite de tiempo, código de salida…).
            respuesta = { ok: true, value: { ...respuesta.value, salida: '', error: '', _vivo: true } };
          }
        } catch (error) {
          respuesta = { ok: false, error: String(error?.message ?? error) };
        }
        if (ejecucion === mia) { // si no, se detuvo, se cerró el panel o se abrió otro código
          ejecucion = 0;
          ocupado(false);
          if (respuesta.ok) {
            if (respuesta.value._vivo) {
              const extra = formatear(respuesta.value);
              if (extra) refs.consola.textContent = `${refs.consola.textContent.replace(/\n*$/, '\n')}${extra}`;
            } else escribir(formatear(respuesta.value));
            enlazarErrores();
            const resuelto = Boolean(respuesta.value.exito && actual.tests);
            refs.estado.textContent = o.t(resuelto ? 'practica.resuelto' : respuesta.value.exito ? 'practica.termino' : 'practica.fallo');
            if (resuelto) o.alResolver?.(actual.id);
            ofrecerTrasResolver(resuelto);
            o.alEvento?.(eventoDe(respuesta.value, resuelto));
            actual.funcionaCon = respuesta.value.exito ? ejecutado : null;
            rotularAyuda();
          } else {
            escribir(respuesta.error);
            refs.estado.textContent = o.t('practica.noSePudo');
          }
          result = true;
        }
      }
      return result;
    }

    async function parar() {
      if (ejecucion !== 0) {
        ejecucion = 0; // lo que devuelva la ejecución detenida ya no vale
        ocupado(false);
        refs.estado.textContent = o.t('practica.detenida');
        await o.detener?.();
      }
    }

    async function reiniciarCodigo() {
      if (!actual) return;
      const eleccion = await o.confirmar({
        title: o.t('practica.reiniciarTitulo'),
        text: o.t('practica.reiniciarTexto'),
        choices: [
          { key: 'cancel', label: o.t('practica.cancelar') },
          { key: 'ok', label: o.t('practica.reiniciar'), tone: 'danger' },
        ],
      });
      if (eleccion === 'ok') {
        editor.poner(actual.inicial);
        o.guardarCodigo?.(actual.id, null);
        escribir('');
        refs.estado.textContent = '';
        editor.enfocar();
      }
    }

    function cerrarPanel() {
      ejecucion = 0;
      o.detener?.();
      o.panel.classList.add('hidden');
      o.alCerrar?.();
    }

    /** Abre un código. Si es el mismo que ya estaba, conserva lo que el alumno haya escrito. */
    async function abrir({ id, titulo, codigo, tests = '', dependencias = [], origen = '', solucion = '', enunciado = '' }) {
      if (!refs) montarDom();
      o.panel.classList.remove('hidden');
      refs.titulo.textContent = titulo;
      refs.vacio.classList.add('hidden');
      refs.contenido.classList.remove('hidden');
      if (!actual || actual.id !== id) {
        await parar();
        actual = { id, titulo, inicial: codigo, tests, dependencias, solucion, origenIA: origen === 'ia', avisado: false };
        refs.avisoIA.classList.toggle('hidden', !actual.origenIA);
        refs.avisoIA.textContent = o.t(actual.origenIA && tests ? 'practica.avisoEjercicioIA' : 'practica.avisoIA');
        refs.enunciado.replaceChildren(...conCodigo(enunciado));
        refs.enunciado.classList.toggle('hidden', !enunciado);
        const lista = dependencias.map((d) => `${d.name} ${d.version}`).join(', ');
        refs.crates.textContent = lista ? o.t('practica.usaCrates', { crates: lista }) : '';
        refs.crates.classList.toggle('hidden', !lista);
        const mio = actual;
        const empezar = actual.origenIA ? codigo : (o.codigoGuardado?.(id) ?? codigo);
        escribir('');
        refs.estado.textContent = '';
        const alCambiar = (texto) => {
          // El código de la IA no se guarda: cada vez que la IA muestra uno es un id nuevo y se acumularían.
          if (actual === mio && !mio.origenIA && texto !== mio.inicial) o.guardarCodigo?.(mio.id, texto);
          if (actual === mio && !refs.programa.classList.contains('hidden')) pintarContexto();
          if (actual === mio) rotularAyuda();
        };
        if (editor) editor.poner(empezar);
        else editor = await o.crearEditor(refs.host, { doc: empezar, etiqueta: o.t('practica.etiquetaEditor'), alCambiar: (texto) => alCambiarActual?.(texto) });
        alCambiarActual = alCambiar;
        ofrecerTrasResolver(Boolean(o.yaResuelto?.(id))); // un ejercicio resuelto en otra sesión también se puede revisar
        rotularAyuda();
      }
      mostrarDonde();
      if (!refs.programa.classList.contains('hidden')) pintarContexto();
      editor.enfocar();
      return actual.id;
    }

    /** Muestra el panel aunque no haya ningún código abierto: entonces explica cómo abrir uno. */
    function mostrar() {
      if (!refs) montarDom();
      if (!actual) {
        refs.titulo.textContent = o.t('panel.editor');
        refs.vacio.classList.remove('hidden');
        refs.contenido.classList.add('hidden');
      }
      o.panel.classList.remove('hidden');
    }

    /** Lo que sabe el tutor del código abierto (sin solución): el texto del editor y lo que haya en la consola. */
    function estado() {
      return actual && editor ? { id: actual.id, titulo: actual.titulo, codigo: editor.obtener(), consola: refs?.consola.textContent ?? '', tests: Boolean(actual.tests) } : null;
    }

    /** ¿Tiene el alumno cambios que se perderían al sustituir el código abierto? */
    const hayCambios = () => Boolean(actual && editor && editor.obtener() !== actual.inicial);

    /** ¿Hay cambios que no se guardan? Solo el código que propuso la IA (el de los ejercicios se guarda al teclear). */
    const cambiosSinGuardar = () => Boolean(actual?.origenIA) && hayCambios();

    /** Lleva el foco al botón «Ejecutar» (la IA deja el programa preparado, pero no lo ejecuta). */
    const enfocarEjecutar = () => refs?.ejecutar.focus();

    return { estado, hayCambios, cambiosSinGuardar, enfocarEjecutar, abrir, mostrar, alternarContexto, contexto: () => (actual ? componer() : null), visible: () => !o.panel.classList.contains('hidden'), ejecutar: lanzar, detener: parar, reiniciar: reiniciarCodigo, cerrar: cerrarPanel, actualizarDonde: () => refs && mostrarDonde(), codigo: () => editor?.obtener() ?? null };
  }

  window.DBVPractica = { create };
})();
