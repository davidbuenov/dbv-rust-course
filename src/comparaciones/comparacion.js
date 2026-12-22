// =============================================================================
// dbv-rust-course — Comparaciones con otros lenguajes (pestañas)
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Pinta un bloque `#comparacion` del curso: a la izquierda el código de Rust, fijo; a la derecha una pestaña por
// lenguaje (patrón de pestañas de ARIA: flechas, Inicio y Fin; activación automática) y debajo la trampa, en texto.
// La pestaña marcada al abrir es la del lenguaje de origen del alumno («Vengo de…»); si el bloque no lo trae, la
// primera que haya. Todo con textContent: nada del manifiesto se interpreta como HTML.
//
// @spec REQ-38

(function () {
  'use strict';

  /** Lenguajes de origen, en el orden de las pestañas (el mismo que `_lenguajes` en `curso/comun/bloques.typ`). */
  const LENGUAJES = ['python', 'javascript', 'csharp', 'java', 'cpp'];
  /** Nombres propios: no se traducen. */
  const NOMBRES = { python: 'Python', javascript: 'JavaScript / TypeScript', csharp: 'C#', java: 'Java', cpp: 'C++' };
  /** Preferencia «Vengo de…» (viaja con el progreso exportado, REQ-35). Vacía: ninguno. */
  const CLAVE = 'dbv-rust-course.vengo-de';

  /** Índice de la pestaña que se marca al abrir: la del lenguaje preferido, o la primera. */
  function elegirPestana(lenguajes, preferido) {
    const i = lenguajes.findIndex((l) => l.lenguaje === preferido);
    return i >= 0 ? i : 0;
  }

  /** Lee la preferencia; un valor que no es un lenguaje conocido cuenta como «ninguno». */
  function leerPreferencia(almacen) {
    const v = almacen?.getItem(CLAVE) ?? '';
    return LENGUAJES.includes(v) ? v : '';
  }

  /**
   * @param {object} o
   * @param {(clave: string, vars?: object) => string} o.t
   * @param {() => string} o.preferido  lenguaje de origen del alumno ('' si ninguno)
   */
  function create(o) {
    let contador = 0;
    const el = (tag, clase, texto) => {
      const n = document.createElement(tag);
      if (clase) n.className = clase;
      if (texto !== undefined) n.textContent = texto;
      return n;
    };
    const conCodigo = (nodo, texto) => {
      String(texto ?? '').split('`').forEach((trozo, i) => {
        if (trozo) nodo.append(i % 2 ? el('code', 'comparacion__enlinea', trozo) : document.createTextNode(trozo));
      });
      return nodo;
    };
    const codigo = (texto, etiqueta) => {
      const pre = el('pre', 'comparacion__codigo');
      pre.tabIndex = 0; // se puede desplazar con el teclado si es ancho
      pre.setAttribute('aria-label', etiqueta);
      pre.append(el('code', '', String(texto ?? '').replace(/\n$/, '')));
      return pre;
    };
    const salida = (texto) => {
      const caja = el('div', 'comparacion__salida');
      caja.append(el('span', 'comparacion__salida-rotulo', o.t('comparacion.salida')), el('pre', '', String(texto).replace(/\n$/, '')));
      return caja;
    };

    /** Panel fijo de Rust: código y, debajo, su salida o el aviso de que no compila (que es lo que se enseña). */
    function panelRust(rust) {
      const panel = el('div', 'comparacion__rust');
      panel.append(el('div', 'comparacion__rotulo', 'Rust'), codigo(rust.codigo, o.t('comparacion.codigoDe', { lenguaje: 'Rust' })));
      if (rust.compila === false) panel.append(el('p', 'comparacion__nocompila', o.t('comparacion.noCompila')));
      else if (rust.salida) panel.append(salida(rust.salida));
      return panel;
    }

    /** Pestañas de los otros lenguajes (patrón de ARIA). */
    function pestanas(bloque, base) {
      const lenguajes = bloque.lenguajes ?? [];
      const caja = el('div', 'comparacion__otros');
      const lista = el('div', 'comparacion__pestanas');
      lista.setAttribute('role', 'tablist');
      lista.setAttribute('aria-label', o.t('comparacion.lenguajes'));
      const botones = [];
      const paneles = [];
      const activar = (i, enfocar) => {
        botones.forEach((b, j) => {
          const si = i === j;
          b.setAttribute('aria-selected', String(si));
          b.tabIndex = si ? 0 : -1;
          paneles[j].hidden = !si;
        });
        if (enfocar) botones[i].focus();
      };
      lenguajes.forEach((l, i) => {
        const nombre = NOMBRES[l.lenguaje] ?? l.lenguaje;
        const b = el('button', 'comparacion__pestana', nombre);
        b.type = 'button';
        b.id = `${base}-tab-${i}`;
        b.dataset.lenguaje = l.lenguaje;
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-controls', `${base}-panel-${i}`);
        b.addEventListener('click', () => activar(i, false));
        const panel = el('div', 'comparacion__panel');
        panel.id = `${base}-panel-${i}`;
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', b.id);
        panel.append(codigo(l.codigo, o.t('comparacion.codigoDe', { lenguaje: nombre })));
        if (l.salida) panel.append(salida(l.salida));
        botones.push(b);
        paneles.push(panel);
        lista.append(b);
      });
      lista.addEventListener('keydown', (e) => {
        const actual = botones.indexOf(document.activeElement);
        const n = botones.length;
        const destino = { ArrowRight: actual + 1, ArrowLeft: actual - 1 + n, Home: 0, End: n - 1 }[e.key];
        if (actual >= 0 && destino !== undefined) {
          e.preventDefault();
          activar(destino % n, true);
        }
      });
      caja.append(lista, ...paneles);
      if (botones.length) activar(elegirPestana(lenguajes, o.preferido?.() ?? ''), false);
      return caja;
    }

    /** El componente entero de un bloque `comparacion` del manifiesto. */
    function pintar(bloque) {
      contador += 1;
      const base = `comparacion-${contador}`;
      const seccion = el('section', 'bloque bloque-comparacion');
      seccion.dataset.id = bloque.id;
      const titulo = el('h3', 'comparacion__titulo');
      titulo.id = `${base}-titulo`;
      titulo.append(el('span', 'comparacion__eyebrow', o.t('comparacion.rotulo')), document.createTextNode(bloque.titulo ?? ''));
      seccion.setAttribute('aria-labelledby', titulo.id);
      const cuerpo = el('div', 'comparacion__cuerpo');
      cuerpo.append(panelRust(bloque.rust ?? {}), pestanas(bloque, base));
      const trampa = el('p', 'comparacion__trampa');
      trampa.append(el('strong', '', `${o.t('comparacion.trampa')} `));
      conCodigo(trampa, bloque.trampa);
      seccion.append(titulo, cuerpo, trampa);
      return seccion;
    }

    /** Marca en todas las comparaciones ya pintadas la pestaña del nuevo lenguaje preferido (si la tienen). */
    function preferir(raiz, lenguaje) {
      for (const lista of raiz.querySelectorAll('.bloque-comparacion [role=tablist]')) {
        [...lista.querySelectorAll('[role=tab]')].find((b) => b.dataset.lenguaje === lenguaje)?.click();
      }
    }

    return { pintar, preferir };
  }

  window.DBVComparacion = Object.freeze({ create, elegirPestana, leerPreferencia, LENGUAJES, NOMBRES, CLAVE });
})();
