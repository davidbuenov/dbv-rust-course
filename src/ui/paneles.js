// =============================================================================
// dbv-rust-course — Paneles: mostrar u ocultar, separadores ajustables y zoom de cada uno
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// La ventana se reparte en cuatro paneles (índice, contenido, editor, IA). Cada uno puede ocultarse desde el
// selector de la cabecera, ensancharse arrastrando su separador (o con las flechas, si el separador tiene el foco)
// y ampliarse o reducirse sin tocar a los demás. Ancho, zoom y visibilidad se guardan en `localStorage`.
//
// Cada panel es un `.panel[data-panel]` con su barra, su separador y un cuerpo `.panel-cuerpo`. Quien abre o
// cierra el cuerpo (el editor, el asistente) solo añade o quita `hidden` en él: el CSS oculta entonces el panel entero
// (`:has`) y aquí se vigila el cambio para el estado de los botones.
//
// IIFE y script clásico (NATIVE_DESKTOP_APPS.md §3). Expone `window.DBVPaneles`.
//
// @spec REQ-04, RNF-03

(function () {
  'use strict';

  const ZOOMS = [0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
  const ANCHOS = {
    indice: { min: 160, max: 420, def: 250 },
    practica: { min: 280, max: 900, def: 520 },
    ia: { min: 280, max: 720, def: 400 },
  };
  const PASO_TECLADO = 16;
  const CLAVES = { ancho: 'dbv-panel-ancho-', zoom: 'dbv-panel-zoom-', oculto: 'dbv-panel-oculto-' };

  /** Lee un número guardado, o `null` si no hay o el almacenamiento está bloqueado. */
  function leer(almacen, clave) {
    let result = null;
    try {
      const n = Number(almacen.getItem(clave));
      if (almacen.getItem(clave) !== null && Number.isFinite(n)) result = n;
    } catch {
      result = null;
    }
    return result;
  }

  function guardar(almacen, clave, valor) {
    try {
      if (valor === null) almacen.removeItem(clave);
      else almacen.setItem(clave, String(valor));
    } catch {
      /* sin almacenamiento: la preferencia dura lo que dure la sesión */
    }
  }

  /** Zoom permitido más cercano al pedido. */
  function zoomValido(z) {
    return ZOOMS.reduce((mejor, v) => (Math.abs(v - z) < Math.abs(mejor - z) ? v : mejor), 1);
  }

  /**
   * @param {object} o
   * @param {HTMLElement} o.layout  contenedor de los paneles y separadores
   * @param {HTMLElement} o.selector  grupo de botones `[data-panel]` de la cabecera
   * @param {(clave: string, vars?: object) => string} o.t
   * @param {Record<string, () => void>} [o.alternar]  qué hacer al pulsar el botón de un panel que no es un simple «ocultar»
   * @param {Storage} [o.almacen]
   */
  function create(o) {
    const almacen = o.almacen ?? window.localStorage;
    const paneles = new Map();

    for (const seccion of o.layout.querySelectorAll(':scope > .panel[data-panel]')) {
      const id = seccion.dataset.panel;
      paneles.set(id, {
        id,
        seccion,
        cuerpo: seccion.querySelector('.panel-cuerpo'),
        separador: seccion.querySelector(':scope > .splitter'),
        boton: o.selector.querySelector(`[data-panel="${id}"]`),
        zoom: 1,
        pct: null,
      });
    }

    // ─── Visibilidad ─────────────────────────────────────────────────────────────────────────────────
    function sincronizar(p) {
      const oculto = p.cuerpo.classList.contains('hidden');
      p.boton?.setAttribute('aria-pressed', String(!oculto));
      p.seccion.dispatchEvent(new CustomEvent('dbv-panel', { bubbles: true, detail: { id: p.id, visible: !oculto } }));
    }

    function mostrar(id, si) {
      const p = paneles.get(id);
      if (p && p.cuerpo.classList.contains('hidden') === si) {
        const tenia = p.seccion.contains(document.activeElement);
        p.cuerpo.classList.toggle('hidden', !si);
        if (!si && tenia) p.boton?.focus();
      }
    }

    function esVisible(id) {
      const p = paneles.get(id);
      return Boolean(p) && !p.cuerpo.classList.contains('hidden');
    }

    function alternar(id) {
      if (o.alternar?.[id]) o.alternar[id]();
      else mostrar(id, !esVisible(id));
    }

    // ─── Ancho ───────────────────────────────────────────────────────────────────────────────────────
    function poner(p, px, persistir) {
      const lim = ANCHOS[p.id];
      if (lim) {
        const ancho = Math.round(Math.min(lim.max, Math.max(lim.min, px)));
        p.seccion.style.setProperty('--ancho', `${ancho}px`);
        p.separador?.setAttribute('aria-valuenow', String(ancho));
        if (persistir) guardar(almacen, CLAVES.ancho + p.id, ancho);
      }
    }

    function anchoActual(p) {
      return Math.round(p.seccion.getBoundingClientRect().width) || ANCHOS[p.id].def;
    }

    function prepararSeparador(p) {
      const sep = p.separador;
      const lim = ANCHOS[p.id];
      if (sep && lim) {
        // `antes`: el panel está a la izquierda del separador (crece al arrastrar a la derecha); `despues`, al revés.
        const signo = sep.dataset.lado === 'antes' ? 1 : -1;
        sep.setAttribute('aria-valuemin', String(lim.min));
        sep.setAttribute('aria-valuemax', String(lim.max));
        sep.setAttribute('aria-valuenow', String(lim.def));
        let inicio = null;
        sep.addEventListener('pointerdown', (e) => {
          inicio = { x: e.clientX, ancho: anchoActual(p) };
          sep.classList.add('is-dragging');
          document.body.classList.add('arrastrando');
          sep.setPointerCapture?.(e.pointerId);
          e.preventDefault();
        });
        sep.addEventListener('pointermove', (e) => {
          if (inicio) poner(p, inicio.ancho + signo * (e.clientX - inicio.x), false);
        });
        const soltar = (e) => {
          if (inicio) {
            poner(p, inicio.ancho + signo * (e.clientX - inicio.x), true);
            inicio = null;
            sep.classList.remove('is-dragging');
            document.body.classList.remove('arrastrando');
            sep.releasePointerCapture?.(e.pointerId);
          }
        };
        sep.addEventListener('pointerup', soltar);
        sep.addEventListener('pointercancel', soltar);
        sep.addEventListener('dblclick', () => restablecerAncho(p));
        sep.addEventListener('keydown', (e) => {
          const flecha = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
          if (flecha) {
            e.preventDefault();
            poner(p, anchoActual(p) + signo * flecha * PASO_TECLADO, true);
          } else if (e.key === 'Home' || e.key === 'End') {
            e.preventDefault();
            poner(p, e.key === 'Home' ? lim.min : lim.max, true);
          }
        });
        const guardado = leer(almacen, CLAVES.ancho + p.id);
        poner(p, guardado ?? lim.def, false);
      }
    }

    function restablecerAncho(p) {
      p.seccion.style.removeProperty('--ancho');
      guardar(almacen, CLAVES.ancho + p.id, null);
      if (ANCHOS[p.id]) poner(p, ANCHOS[p.id].def, false);
    }

    // ─── Zoom ────────────────────────────────────────────────────────────────────────────────────────
    function ponerZoom(p, z, persistir) {
      p.zoom = zoomValido(z);
      p.seccion.style.setProperty('--z', String(p.zoom));
      if (p.pct) p.pct.textContent = `${Math.round(p.zoom * 100)}%`;
      if (p.menos) p.menos.disabled = p.zoom <= ZOOMS[0];
      if (p.mas) p.mas.disabled = p.zoom >= ZOOMS[ZOOMS.length - 1];
      if (persistir) guardar(almacen, CLAVES.zoom + p.id, p.zoom === 1 ? null : p.zoom);
    }

    function paso(p, dir) {
      const i = ZOOMS.indexOf(p.zoom);
      ponerZoom(p, ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, i + dir))], true);
    }

    function montarZoom(p) {
      const host = p.seccion.querySelector('.zoom');
      if (host) {
        const boton = (clase, texto, clave, accion) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = clase;
          b.textContent = texto;
          b.title = o.t(clave);
          b.setAttribute('aria-label', `${o.t(clave)}: ${o.t(`panel.${p.id}`)}`);
          b.addEventListener('click', accion);
          return b;
        };
        const reset = boton('zoom__btn zoom__btn--reset', '↔', 'zoom.restablecer', () => ponerZoom(p, 1, true));
        p.menos = boton('zoom__btn', '−', 'zoom.reducir', () => paso(p, -1));
        p.mas = boton('zoom__btn', '+', 'zoom.ampliar', () => paso(p, 1));
        p.pct = document.createElement('span');
        p.pct.className = 'zoom__valor';
        p.pct.setAttribute('aria-live', 'polite');
        host.setAttribute('role', 'group');
        host.setAttribute('aria-label', `${o.t('zoom.grupo')}: ${o.t(`panel.${p.id}`)}`);
        host.replaceChildren(reset, p.menos, p.pct, p.mas);
        // Ctrl (o ⌘) + rueda amplía solo el panel que está debajo del puntero.
        p.seccion.addEventListener('wheel', (e) => {
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            paso(p, e.deltaY < 0 ? 1 : -1);
          }
        }, { passive: false });
      }
      ponerZoom(p, leer(almacen, CLAVES.zoom + p.id) ?? 1, false);
    }

    // ─── Arranque ────────────────────────────────────────────────────────────────────────────────────
    for (const p of paneles.values()) {
      for (const id of ['indice', 'contenido']) {
        if (p.id === id && leer(almacen, CLAVES.oculto + id) === 1) p.cuerpo.classList.add('hidden');
      }
      prepararSeparador(p);
      montarZoom(p);
      p.boton?.addEventListener('click', () => {
        alternar(p.id);
        if (p.id === 'indice' || p.id === 'contenido') guardar(almacen, CLAVES.oculto + p.id, esVisible(p.id) ? null : 1);
      });
      const vigilante = new MutationObserver(() => sincronizar(p));
      vigilante.observe(p.cuerpo, { attributes: true, attributeFilter: ['class'] });
      p.vigilante = vigilante;
      sincronizar(p);
    }

    /** Vuelve al reparto de fábrica: anchos, zoom y paneles de teoría visibles. */
    function restablecer() {
      for (const p of paneles.values()) {
        restablecerAncho(p);
        ponerZoom(p, 1, true);
        guardar(almacen, CLAVES.oculto + p.id, null);
      }
      mostrar('indice', true);
      mostrar('contenido', true);
    }

    function destruir() {
      for (const p of paneles.values()) p.vigilante.disconnect();
    }

    return { mostrar, esVisible, alternar, restablecer, destruir, zoom: (id) => paneles.get(id)?.zoom ?? 1 };
  }

  window.DBVPaneles = Object.freeze({ create, ZOOMS });
})();
