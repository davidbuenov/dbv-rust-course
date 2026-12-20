// =============================================================================
// dbv-rust-course — Tests de las fuentes y licencias
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// La lista de la app, la tabla del README y la de `bloques.typ` deben decir lo mismo.
//
// @spec REQ-06

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

new Function('window', 'document', readFileSync(resolve(process.cwd(), 'src/fuentes/fuentes.js'), 'utf8'))(window, document);
const { lista, pintar } = window.DBVFuentes;
const leer = (ruta) => readFileSync(resolve(process.cwd(), ruta), 'utf8');

describe('fuentes', () => {
  it('cada fuente tiene nombre, autoría, licencia y una dirección https', () => {
    for (const f of lista) {
      expect(f.nombre && f.autoria && f.licencia).toBeTruthy();
      expect(f.url).toMatch(/^https:\/\//);
    }
  });

  it('todas están en la tabla «Fuentes» del README con la misma licencia', () => {
    const readme = leer('README.md');
    for (const f of lista) {
      const fila = readme.split('\n').find((l) => l.includes(f.url));
      expect(fila, f.nombre).toBeTruthy();
      expect(fila).toContain(f.licencia);
    }
  });

  it('las que se adaptan en el texto están en `bloques.typ` con la misma licencia', () => {
    const typ = leer('curso/comun/bloques.typ');
    for (const f of lista.filter((x) => ['rust-book', 'brown', 'aquascope'].includes(x.id))) {
      expect(typ).toContain(`"${f.id}": (nombre: "${f.nombre}", licencia: "${f.licencia}")`);
    }
  });

  it('pinta un enlace por fuente que no navega la ventana y la abre fuera', () => {
    document.body.innerHTML = '<ul id="l"></ul>';
    const abrir = vi.fn();
    pintar(document.querySelector('#l'), { t: (c, v = {}) => `${c}${JSON.stringify(v)}`, abrir });
    const enlaces = document.querySelectorAll('#l a');
    expect(enlaces.length).toBe(lista.length);
    const evento = new MouseEvent('click', { cancelable: true, bubbles: true });
    enlaces[0].dispatchEvent(evento);
    expect(evento.defaultPrevented).toBe(true);
    expect(abrir).toHaveBeenCalledWith(lista[0].url);
    expect(document.querySelector('#l li').textContent).toContain('fuentes.licencia{"licencia":"MIT / Apache-2.0"}');
  });
});
