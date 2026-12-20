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
// @spec REQ-09, RNF-05

(function () {
  /**
   * @param {object} o
   * @param {HTMLElement} o.panel  contenedor (`<aside>`), oculto hasta que se abre un código
   * @param {(host: HTMLElement, opciones: object) => Promise<{obtener, poner, enfocar, destruir}>} o.crearEditor
   * @param {(peticion: {codigo: string}) => Promise<{ok: boolean, value?: object, error?: string}>} o.ejecutar
   * @param {() => Promise<void>} [o.detener]  cancela la ejecución en curso
   * @param {() => string|null} o.donde  «local», «playground» o `null` si no hay dónde ejecutar
   * @param {(opciones: object) => Promise<string>} o.confirmar  diálogo con botones (resuelve con la `key` elegida)
   * @param {(clave: string, vars?: object) => string} o.t
   */
  function create(o) {
    let editor = null;
    let actual = null; // { id, titulo, inicial }
    let ejecucion = 0; // número de la ejecución vigente; 0 = ninguna
    let contador = 0;
    let refs = null;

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
      const boton = (clave, clase) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = o.t(clave);
        if (clase) b.className = clase;
        return b;
      };
      const ejecutar = boton('practica.ejecutar', 'practica-ejecutar');
      const detener = boton('practica.detener');
      detener.classList.add('hidden');
      const reiniciar = boton('practica.reiniciar');
      acciones.append(ejecutar, detener, reiniciar);

      const estado = document.createElement('p');
      estado.className = 'practica-estado';
      estado.setAttribute('role', 'status');
      const consola = document.createElement('pre');
      consola.className = 'practica-consola';
      consola.setAttribute('role', 'log');
      consola.setAttribute('aria-label', o.t('practica.consola'));
      consola.tabIndex = 0; // se puede recorrer con el teclado: tiene su propio desplazamiento

      o.panel.replaceChildren(cabecera, donde, host, acciones, estado, consola);
      refs = { titulo, cerrar, donde, host, ejecutar, detener, reiniciar, estado, consola };
      cerrar.addEventListener('click', cerrarPanel);
      ejecutar.addEventListener('click', lanzar);
      detener.addEventListener('click', parar);
      reiniciar.addEventListener('click', reiniciarCodigo);
    }

    function mostrarDonde() {
      const donde = o.donde();
      refs.donde.textContent = donde ? o.t('practica.dondeEjecuta', { donde: o.t(`practica.donde.${donde}`) }) : o.t('practica.sinEjecutor');
      refs.ejecutar.disabled = !donde || ejecucion !== 0;
    }

    function ocupado(si) {
      refs.ejecutar.disabled = si || !o.donde();
      refs.detener.classList.toggle('hidden', !si);
      refs.reiniciar.disabled = si;
    }

    function escribir(texto) {
      refs.consola.textContent = texto;
    }

    /** Texto de la consola a partir del resultado de una ejecución. */
    function formatear(resultado) {
      const { salida = '', error = '', detalle = '' } = resultado;
      return [salida, error, detalle].filter((parte) => parte.trim()).join('\n').trimEnd();
    }

    async function lanzar() {
      let result = false;
      if (editor && actual && ejecucion === 0 && o.donde()) {
        contador += 1;
        const mia = contador;
        ejecucion = mia;
        ocupado(true);
        escribir('');
        refs.estado.textContent = o.t('practica.ejecutando');
        let respuesta;
        try {
          respuesta = await o.ejecutar({ codigo: editor.obtener() });
        } catch (error) {
          respuesta = { ok: false, error: String(error?.message ?? error) };
        }
        if (ejecucion === mia) { // si no, se detuvo, se cerró el panel o se abrió otro código
          ejecucion = 0;
          ocupado(false);
          if (respuesta.ok) {
            escribir(formatear(respuesta.value));
            refs.estado.textContent = o.t(respuesta.value.exito ? 'practica.termino' : 'practica.fallo');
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
    async function abrir({ id, titulo, codigo }) {
      if (!refs) montarDom();
      o.panel.classList.remove('hidden');
      refs.titulo.textContent = titulo;
      o.panel.setAttribute('aria-labelledby', 'practica-titulo');
      if (!actual || actual.id !== id) {
        await parar();
        actual = { id, titulo, inicial: codigo };
        escribir('');
        refs.estado.textContent = '';
        if (editor) editor.poner(codigo);
        else editor = await o.crearEditor(refs.host, { doc: codigo, etiqueta: o.t('practica.etiquetaEditor') });
      }
      mostrarDonde();
      editor.enfocar();
      return actual.id;
    }

    return { abrir, ejecutar: lanzar, detener: parar, reiniciar: reiniciarCodigo, cerrar: cerrarPanel, actualizarDonde: () => refs && mostrarDonde(), codigo: () => editor?.obtener() ?? null };
  }

  window.DBVPractica = { create };
})();
