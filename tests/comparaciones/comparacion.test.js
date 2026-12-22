// =============================================================================
// dbv-rust-course — Tests de las comparaciones con pestañas
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// @spec REQ-38

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';

new Function('window', readFileSync(resolve(process.cwd(), 'src/comparaciones/comparacion.js'), 'utf8'))(window);
const { create, elegirPestana, leerPreferencia, CLAVE } = window.DBVComparacion;

const BLOQUE = {
  tipo: 'comparacion', id: 'k1', titulo: 'Asignar una colección',
  rust: { codigo: 'let w = v;\n', compila: false },
  lenguajes: [
    { lenguaje: 'python', codigo: 'w = v\n', salida: '[1, 2, 3, 4]\n' },
    { lenguaje: 'javascript', codigo: 'const w = v;', salida: '[ 1, 2, 3, 4 ]\n' },
    { lenguaje: 'cpp', codigo: 'auto w = v;', salida: '3\n' },
  ],
  trampa: 'En Python, `w` y `v` son la misma lista; en Rust, `v` ya no vale. <img src=x onerror=alert(1)>',
};
const t = (clave, vars = {}) => `${clave}${vars.lenguaje ? `:${vars.lenguaje}` : ''}`;
let preferido;
let pintado;
const tecla = (nodo, key) => nodo.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
const seleccionada = () => pintado.querySelector('[role=tab][aria-selected=true]').dataset.lenguaje;

beforeEach(() => {
  preferido = '';
  document.body.replaceChildren();
  pintado = create({ t, preferido: () => preferido }).pintar(BLOQUE);
  document.body.append(pintado);
});

describe('pestaña inicial', () => {
  it('elige la del lenguaje de origen o, si falta, la primera', () => {
    expect(elegirPestana(BLOQUE.lenguajes, 'javascript')).toBe(1);
    expect(elegirPestana(BLOQUE.lenguajes, 'java')).toBe(0);
    expect(elegirPestana(BLOQUE.lenguajes, '')).toBe(0);
    preferido = 'cpp';
    const otro = create({ t, preferido: () => preferido }).pintar(BLOQUE);
    expect(otro.querySelector('[aria-selected=true]').dataset.lenguaje).toBe('cpp');
  });

  it('una preferencia guardada que no es un lenguaje cuenta como ninguno', () => {
    const almacen = (v) => ({ getItem: (k) => (k === CLAVE ? v : null) });
    expect(leerPreferencia(almacen('java'))).toBe('java');
    expect(leerPreferencia(almacen('cobol'))).toBe('');
    expect(leerPreferencia(almacen(null))).toBe('');
  });
});

describe('patrón de pestañas de ARIA', () => {
  it('tablist con nombre, cada pestaña controla su panel y solo uno se ve', () => {
    const lista = pintado.querySelector('[role=tablist]');
    expect(lista.getAttribute('aria-label')).toBe('comparacion.lenguajes');
    const tabs = [...lista.querySelectorAll('[role=tab]')];
    expect(tabs.map((b) => b.textContent)).toEqual(['Python', 'JavaScript / TypeScript', 'C++']);
    for (const b of tabs) {
      const panel = document.getElementById(b.getAttribute('aria-controls'));
      expect(panel.getAttribute('role')).toBe('tabpanel');
      expect(panel.getAttribute('aria-labelledby')).toBe(b.id);
      expect(panel.hidden).toBe(b.getAttribute('aria-selected') !== 'true');
    }
    expect(tabs.map((b) => b.tabIndex)).toEqual([0, -1, -1]);
  });

  it('flechas, Inicio y Fin mueven la selección y el foco, dando la vuelta', () => {
    const tabs = [...pintado.querySelectorAll('[role=tab]')];
    tabs[0].focus();
    tecla(tabs[0], 'ArrowRight');
    expect(seleccionada()).toBe('javascript');
    expect(document.activeElement).toBe(tabs[1]);
    tecla(tabs[1], 'End');
    expect(seleccionada()).toBe('cpp');
    tecla(tabs[2], 'ArrowRight');
    expect(seleccionada()).toBe('python');
    tecla(tabs[0], 'ArrowLeft');
    expect(seleccionada()).toBe('cpp');
    tecla(tabs[2], 'Home');
    expect(seleccionada()).toBe('python');
  });

  it('pulsar una pestaña la selecciona', () => {
    pintado.querySelectorAll('[role=tab]')[1].click();
    expect(seleccionada()).toBe('javascript');
  });

  it('preferir cambia la pestaña de las comparaciones ya pintadas que tienen ese lenguaje', () => {
    const c = create({ t, preferido: () => '' });
    c.preferir(document.body, 'cpp');
    expect(seleccionada()).toBe('cpp');
    c.preferir(document.body, 'java'); // no lo tiene: se queda como está
    expect(seleccionada()).toBe('cpp');
  });
});

describe('contenido', () => {
  it('Rust a la izquierda con su aviso de que no compila; la salida de cada lenguaje; la trampa en texto', () => {
    expect(pintado.querySelector('.comparacion__rust').textContent).toContain('let w = v;');
    expect(pintado.querySelector('.comparacion__nocompila').textContent).toBe('comparacion.noCompila');
    expect(pintado.querySelector('.comparacion__panel').textContent).toContain('[1, 2, 3, 4]');
    const trampa = pintado.querySelector('.comparacion__trampa');
    expect(trampa.textContent).toMatch(/^comparacion\.trampa En Python/);
    expect([...trampa.querySelectorAll('code')].map((c) => c.textContent)).toEqual(['w', 'v', 'v']);
    expect(trampa.querySelector('img')).toBeNull(); // texto, nunca HTML
    expect(pintado.getAttribute('aria-labelledby')).toBe(pintado.querySelector('h3').id);
  });

  it('con un Rust que compila enseña su salida', () => {
    const p = create({ t, preferido: () => '' }).pintar({ ...BLOQUE, rust: { codigo: 'x', salida: '42\n', compila: true } });
    expect(p.querySelector('.comparacion__rust .comparacion__salida').textContent).toContain('42');
    expect(p.querySelector('.comparacion__nocompila')).toBeNull();
  });
});
