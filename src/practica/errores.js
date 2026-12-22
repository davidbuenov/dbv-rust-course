// =============================================================================
// dbv-rust-course — Errores del compilador que se pueden pulsar
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// En la consola, cada `error[E0382]` de rustc se convierte en un botón. Al pulsarlo se abre, debajo de la consola,
// la explicación oficial (`rustc --explain`, sin red, la da Rust) y los capítulos y retos del curso que tratan ese
// error (`curso/<idioma>/indice-errores.json`, generado al construir el curso). Sin Rust en el equipo, un texto dice
// cómo verla y enlaza al índice oficial de errores.
//
// IIFE y script clásico (NATIVE_DESKTOP_APPS.md §3). Expone `window.DBVErrores`.
//
// @spec REQ-32

(function () {
  'use strict';

  const PATRON = /error\[(E\d{4})\]/g;
  const urlOficial = (codigo) => `https://doc.rust-lang.org/error_codes/${codigo}.html`;

  /** Códigos distintos que aparecen como `error[Exxxx]` en un texto, en orden de aparición. */
  function codigos(texto) {
    return [...new Set([...String(texto ?? '').matchAll(PATRON)].map((m) => m[1]))];
  }

  /**
   * Vuelve a pintar el texto de `pre` con un botón en cada código de error. El texto visible no cambia (el botón
   * muestra el código), así que `pre.textContent` sigue siendo la salida tal cual.
   * @spec REQ-32
   */
  function enlazar(pre, { t, alPulsar }) {
    const texto = pre.textContent;
    const trozos = [];
    let desde = 0;
    for (const m of texto.matchAll(PATRON)) {
      const inicio = m.index + 'error['.length;
      trozos.push(document.createTextNode(texto.slice(desde, inicio)));
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'consola-error';
      b.textContent = m[1];
      b.setAttribute('aria-label', t('practica.explicarError', { codigo: m[1] }));
      b.addEventListener('click', () => alPulsar(m[1], b));
      trozos.push(b);
      desde = inicio + m[1].length;
    }
    if (trozos.length) {
      trozos.push(document.createTextNode(texto.slice(desde)));
      pre.replaceChildren(...trozos);
    }
    return trozos.length > 0;
  }

  /**
   * Panel de la explicación. `explicar(codigo)` → `{texto: string|null, sinRust: boolean, curso: [{capitulo, titulo,
   * teoria, retos}]}`.
   * @param {object} o
   * @param {(clave: string, vars?: object) => string} o.t
   * @param {(codigo: string) => Promise<{texto: string|null, sinRust: boolean, curso: object[]}>} o.explicar
   * @param {(capitulo: string, reto: string|null) => void} o.abrirCapitulo
   * @param {(url: string) => void} o.abrirEnlace
   * @spec REQ-32
   */
  function panel(o) {
    const el = (etiqueta, clase, texto) => {
      const n = document.createElement(etiqueta);
      if (clase) n.className = clase;
      if (texto !== undefined) n.textContent = texto;
      return n;
    };
    const nodo = el('section', 'practica-explicacion hidden');
    nodo.setAttribute('aria-labelledby', 'practica-explicacion-titulo');
    const cabecera = el('div', 'practica-explicacion__cabecera');
    const titulo = el('h3', 'practica-explicacion__titulo');
    titulo.id = 'practica-explicacion-titulo';
    titulo.tabIndex = -1;
    const cerrar = el('button', 'practica-explicacion__cerrar', '✕');
    cerrar.type = 'button';
    cerrar.setAttribute('aria-label', o.t('practica.cerrarExplicacion'));
    cabecera.append(titulo, cerrar);
    const cuerpo = el('div', 'practica-explicacion__cuerpo');
    nodo.append(cabecera, cuerpo);
    let origen = null;
    let peticion = 0;

    function ocultar() {
      nodo.classList.add('hidden');
      origen?.focus?.();
      origen = null;
    }
    cerrar.addEventListener('click', ocultar);
    nodo.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); ocultar(); } });

    function enlaceBoton(texto, accion) {
      const b = el('button', 'practica-explicacion__enlace', texto);
      b.type = 'button';
      b.addEventListener('click', accion);
      return b;
    }

    async function mostrar(codigo, desde = null) {
      peticion += 1;
      const mia = peticion;
      origen = desde;
      titulo.textContent = o.t('practica.errorTitulo', { codigo });
      cuerpo.replaceChildren(el('p', 'practica-explicacion__cargando', o.t('practica.errorCargando')));
      nodo.classList.remove('hidden');
      titulo.focus();
      let r;
      try {
        r = await o.explicar(codigo);
      } catch {
        r = { texto: null, sinRust: true, curso: [] };
      }
      if (mia === peticion) {
        const partes = [];
        if (r.curso?.length) {
          partes.push(el('h4', '', o.t('practica.errorEnCurso')));
          const lista = el('ul', 'practica-explicacion__curso');
          for (const c of r.curso) {
            const li = el('li');
            const detalle = c.retos?.length ? o.t('practica.errorRetos', { n: c.retos.length }) : o.t('practica.errorTeoria');
            li.append(enlaceBoton(`${c.titulo} · ${detalle}`, () => o.abrirCapitulo(c.capitulo, c.retos?.[0] ?? null)));
            lista.append(li);
          }
          partes.push(lista);
        }
        if (r.texto) {
          const pre = el('pre', 'practica-explicacion__texto', r.texto);
          pre.tabIndex = 0; // tiene su propio desplazamiento
          partes.push(el('h4', '', o.t('practica.errorOficial')), pre);
        } else partes.push(el('p', '', o.t(r.sinRust ? 'practica.errorSinRust' : 'practica.errorDesconocido', { codigo })));
        partes.push(enlaceBoton(o.t('practica.errorWeb'), () => o.abrirEnlace(urlOficial(codigo))));
        cuerpo.replaceChildren(...partes);
      }
    }

    return { nodo, mostrar, ocultar, visible: () => !nodo.classList.contains('hidden') };
  }

  window.DBVErrores = Object.freeze({ codigos, enlazar, panel, urlOficial });
})();
