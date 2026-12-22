// =============================================================================
// dbv-rust-course — Comparar el código del alumno con la solución del curso
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Vista en paralelo: a la izquierda el código del alumno, a la derecha la solución. Las zonas iguales salen en las
// dos columnas; en las cambiadas, lo que solo está en un lado lleva una marca con símbolo (− o +) y un texto para el
// lector de pantalla, así que la diferencia no depende del color. Las zonas las calcula el diff del panel de IA
// (`src/ai/diff.js`, `diffRegions`), que se pasa ya resuelto: este fichero no lo importa.
//
// IIFE y script clásico (NATIVE_DESKTOP_APPS.md §3). Expone `window.DBVComparar`.
//
// @spec REQ-34

(function () {
  'use strict';

  /** Filas de la tabla a partir de las zonas: `[{izq, der, tipo}]`, con `null` donde un lado no tiene línea. */
  function filas(zonas) {
    const salida = [];
    for (const z of zonas) {
      if (z.type === 'equal') for (const linea of z.lines) salida.push({ izq: linea, der: linea, tipo: 'igual' });
      else {
        const n = Math.max(z.removed.length, z.added.length);
        for (let i = 0; i < n; i += 1) salida.push({ izq: z.removed[i] ?? null, der: z.added[i] ?? null, tipo: 'cambio' });
      }
    }
    return salida;
  }

  /**
   * Tabla con las dos columnas. `t('practica.compararTuyo'|'practica.compararSolucion'|'practica.soloTuyo'|
   * 'practica.soloSolucion')`.
   * @spec REQ-34
   */
  function pintar(zonas, t) {
    const el = (etiqueta, clase, texto) => {
      const n = document.createElement(etiqueta);
      if (clase) n.className = clase;
      if (texto !== undefined) n.textContent = texto;
      return n;
    };
    const tabla = el('table', 'comparar');
    const cabeza = el('tr');
    for (const clave of ['practica.compararTuyo', 'practica.compararSolucion']) {
      const th = el('th', '', t(clave));
      th.scope = 'col';
      cabeza.append(th);
    }
    const thead = el('thead');
    thead.append(cabeza);
    const tbody = el('tbody');
    const celda = (linea, lado, tipo) => {
      const td = el('td', 'comparar__celda');
      if (linea === null) td.classList.add('comparar__vacia');
      else if (tipo === 'cambio') {
        td.classList.add(lado === 'izq' ? 'comparar__quitada' : 'comparar__puesta');
        td.append(el('span', 'comparar__marca', lado === 'izq' ? '−' : '+'), el('span', 'sr-only', `${t(lado === 'izq' ? 'practica.soloTuyo' : 'practica.soloSolucion')}: `), el('code', '', linea));
      } else td.append(el('span', 'comparar__marca', ' '), el('code', '', linea));
      return td;
    };
    for (const f of filas(zonas)) {
      const tr = el('tr', `comparar__fila comparar__fila--${f.tipo}`);
      tr.append(celda(f.izq, 'izq', f.tipo), celda(f.der, 'der', f.tipo));
      tbody.append(tr);
    }
    tabla.append(thead, tbody);
    return tabla;
  }

  /** ¿Hay alguna diferencia? */
  const hayCambios = (zonas) => zonas.some((z) => z.type === 'change');

  window.DBVComparar = Object.freeze({ filas, pintar, hayCambios });
})();
