// =============================================================================
// dbv-rust-course — Tests de los errores del compilador que se pueden pulsar
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// @spec REQ-32

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

new Function('window', 'document', readFileSync(resolve(process.cwd(), 'src/practica/errores.js'), 'utf8'))(window, document);
const { codigos, enlazar, panel, urlOficial } = window.DBVErrores;

const t = (clave, vars = {}) => `${clave}${Object.keys(vars).length ? JSON.stringify(vars) : ''}`;
const esperar = () => new Promise((r) => setTimeout(r, 0));
const SALIDA = 'error[E0382]: borrow of moved value: `s1`\n --> src/main.rs:4:20\n\nerror[E0499]: cannot borrow\nerror[E0382]: otra vez\nFor more information, try `rustc --explain E0382`.';

describe('códigos de la consola', () => {
  it('saca los códigos distintos en orden, solo los de `error[...]`', () => {
    expect(codigos(SALIDA)).toEqual(['E0382', 'E0499']);
    expect(codigos('hola E1234 sin corchetes')).toEqual([]);
  });

  it('convierte cada código en un botón sin cambiar el texto de la consola', () => {
    const pre = document.createElement('pre');
    pre.textContent = SALIDA;
    const alPulsar = vi.fn();
    expect(enlazar(pre, { t, alPulsar })).toBe(true);
    expect(pre.textContent).toBe(SALIDA);
    const botones = [...pre.querySelectorAll('button.consola-error')];
    expect(botones.map((b) => b.textContent)).toEqual(['E0382', 'E0499', 'E0382']);
    expect(botones[1].getAttribute('aria-label')).toBe('practica.explicarError{"codigo":"E0499"}');
    botones[1].click();
    expect(alPulsar).toHaveBeenCalledWith('E0499', botones[1]);
  });

  it('una salida sin errores se deja como está', () => {
    const pre = document.createElement('pre');
    pre.textContent = 'hola\n';
    expect(enlazar(pre, { t, alPulsar: vi.fn() })).toBe(false);
    expect(pre.childNodes.length).toBe(1);
  });
});

describe('panel de la explicación', () => {
  let o; let p;
  beforeEach(() => {
    o = { t, explicar: vi.fn(), abrirCapitulo: vi.fn(), abrirEnlace: vi.fn() };
    p = panel(o);
    document.body.replaceChildren(p.nodo);
  });

  it('enseña dónde lo explica el curso, la explicación oficial y el enlace a la web (E0382 → ownership)', async () => {
    o.explicar.mockResolvedValue({ texto: 'This error occurs when a value is moved.', sinRust: false, curso: [{ capitulo: 'ownership', titulo: 'Ownership', teoria: true, retos: ['ow-r1', 'ow-r3'] }] });
    await p.mostrar('E0382');
    await esperar();
    expect(p.visible()).toBe(true);
    expect(document.activeElement.id).toBe('practica-explicacion-titulo');
    expect(p.nodo.querySelector('.practica-explicacion__texto').textContent).toContain('moved');
    const enlaces = [...p.nodo.querySelectorAll('.practica-explicacion__enlace')];
    expect(enlaces[0].textContent).toBe('Ownership · practica.errorRetos{"n":2}');
    enlaces[0].click();
    expect(o.abrirCapitulo).toHaveBeenCalledWith('ownership', 'ow-r1');
    enlaces.at(-1).click();
    expect(o.abrirEnlace).toHaveBeenCalledWith(urlOficial('E0382'));
    expect(urlOficial('E0382')).toBe('https://doc.rust-lang.org/error_codes/E0382.html');
  });

  it('sin Rust local no falla: dice cómo verla y enlaza a la web', async () => {
    o.explicar.mockRejectedValue(new Error('no hay rustc'));
    await p.mostrar('E0382');
    expect(p.nodo.textContent).toContain('practica.errorSinRust');
    expect(p.nodo.querySelector('.practica-explicacion__enlace').textContent).toBe('practica.errorWeb');
  });

  it('se cierra con ✕ o Escape y devuelve el foco al botón del error', async () => {
    o.explicar.mockResolvedValue({ texto: null, sinRust: false, curso: [] });
    const origen = document.createElement('button');
    document.body.append(origen);
    await p.mostrar('E9999', origen);
    expect(p.nodo.textContent).toContain('practica.errorDesconocido');
    p.nodo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(p.visible()).toBe(false);
    expect(document.activeElement).toBe(origen);
  });
});
