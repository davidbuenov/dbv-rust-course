// =============================================================================
// dbv-rust-course — Tests del panel de práctica
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Con un editor falso (un objeto con `obtener`/`poner`): lo que se prueba es el flujo, no CodeMirror.
//
// @spec REQ-09, RNF-05

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

new Function('window', 'document', readFileSync(resolve(process.cwd(), 'src/practica/practica.js'), 'utf8'))(window, document);
const { create } = window.DBVPractica;

const traducciones = {
  'practica.termino': 'Terminó correctamente.', 'practica.fallo': 'Terminó con errores.', 'practica.noSePudo': 'No se pudo ejecutar.',
  'practica.detenida': 'Ejecución detenida.', 'practica.ejecutando': 'Ejecutando…', 'practica.sinEjecutor': 'No hay ejecutor.',
  'practica.dondeEjecuta': 'Se ejecuta en: {donde}', 'practica.donde.local': 'tu equipo', 'practica.donde.playground': 'el Playground',
};
const t = (clave, vars = {}) => Object.entries(vars).reduce((texto, [k, v]) => texto.replace(`{${k}}`, v), traducciones[clave] ?? clave);

let panel; let practica; let doc; let ejecutor; let donde; let eleccion; let crearEditor;
const pendientes = [];

/** Un ejecutor que no termina hasta que el test lo decide. */
const ejecutorManual = () => vi.fn(() => new Promise((resolver) => pendientes.push(resolver)));
const esperar = () => new Promise((r) => setTimeout(r, 0));
const boton = (texto) => [...panel.querySelectorAll('button')].find((b) => b.textContent === texto);
const consola = () => panel.querySelector('.practica-consola').textContent;
const estado = () => panel.querySelector('.practica-estado').textContent;

beforeEach(() => {
  document.body.innerHTML = '<aside id="practica" class="hidden"></aside>';
  panel = document.querySelector('#practica');
  pendientes.length = 0;
  doc = '';
  donde = 'local';
  eleccion = 'ok';
  ejecutor = vi.fn(async () => ({ ok: true, value: { exito: true, salida: 'hola\n', error: '', detalle: '' } }));
  crearEditor = vi.fn(async (_host, opciones) => {
    doc = opciones.doc;
    return { obtener: () => doc, poner: (texto) => { doc = texto; }, enfocar: vi.fn(), destruir: vi.fn() };
  });
  practica = create({ panel, crearEditor, ejecutar: (p) => ejecutor(p), detener: vi.fn(async () => {}), donde: () => donde, confirmar: async () => eleccion, t });
});

describe('abrir', () => {
  it('muestra el panel con el código y dónde se ejecuta (REQ-09)', async () => {
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'fn main() {}' });
    expect(panel.classList.contains('hidden')).toBe(false);
    expect(panel.querySelector('h2').textContent).toBe('Uno');
    expect(doc).toBe('fn main() {}');
    expect(panel.querySelector('.practica-donde').textContent).toBe('Se ejecuta en: tu equipo');
  });

  it('al reabrir el mismo código conserva lo escrito y con otro lo sustituye', async () => {
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'A' });
    doc = 'A editado';
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'A' });
    expect(doc).toBe('A editado');
    await practica.abrir({ id: 'b', titulo: 'Dos', codigo: 'B' });
    expect(doc).toBe('B');
    expect(crearEditor).toHaveBeenCalledTimes(1);
  });

  it('sin dónde ejecutar, avisa y deja Ejecutar desactivado', async () => {
    donde = null;
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'A' });
    expect(panel.querySelector('.practica-donde').textContent).toBe('No hay ejecutor.');
    expect(boton('practica.ejecutar').disabled).toBe(true);
  });
});

describe('ejecutar', () => {
  it('manda el código del editor y muestra la salida (REQ-09)', async () => {
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'A' });
    doc = 'código del alumno';
    await practica.ejecutar();
    expect(ejecutor).toHaveBeenCalledWith({ codigo: 'código del alumno' });
    expect(consola()).toBe('hola');
    expect(estado()).toBe('Terminó correctamente.');
  });

  it('un programa que falla enseña el error del compilador', async () => {
    ejecutor = vi.fn(async () => ({ ok: true, value: { exito: false, salida: '', error: 'error[E0382]: borrow of moved value', detalle: '' } }));
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'A' });
    await practica.ejecutar();
    expect(consola()).toContain('E0382');
    expect(estado()).toBe('Terminó con errores.');
  });

  it('si el ejecutor falla o lanza una excepción, lo cuenta sin romper el panel', async () => {
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'A' });
    ejecutor = vi.fn(async () => { throw new Error('sin red'); });
    await practica.ejecutar();
    expect(consola()).toBe('sin red');
    expect(estado()).toBe('No se pudo ejecutar.');
    expect(boton('practica.ejecutar').disabled).toBe(false);
  });

  it('solo hay una ejecución a la vez (RNF-05)', async () => {
    ejecutor = ejecutorManual();
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'A' });
    const primera = practica.ejecutar();
    const segunda = await practica.ejecutar();
    expect(segunda).toBe(false);
    expect(ejecutor).toHaveBeenCalledTimes(1);
    expect(boton('practica.ejecutar').disabled).toBe(true);
    pendientes[0]({ ok: true, value: { exito: true, salida: 'fin' } });
    await primera;
    expect(boton('practica.ejecutar').disabled).toBe(false);
  });

  it('descarta el resultado de una ejecución detenida', async () => {
    ejecutor = ejecutorManual();
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'A' });
    const primera = practica.ejecutar();
    await practica.detener();
    expect(estado()).toBe('Ejecución detenida.');
    pendientes[0]({ ok: true, value: { exito: true, salida: 'tarde' } });
    await primera;
    expect(consola()).toBe('');
    expect(estado()).toBe('Ejecución detenida.');
  });

  it('descarta el resultado si se cierra el panel o se abre otro código', async () => {
    ejecutor = ejecutorManual();
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'A' });
    const primera = practica.ejecutar();
    await practica.abrir({ id: 'b', titulo: 'Dos', codigo: 'B' });
    pendientes[0]({ ok: true, value: { exito: true, salida: 'del código viejo' } });
    await primera;
    expect(consola()).toBe('');
    expect(doc).toBe('B');
  });
});

describe('reiniciar', () => {
  it('pide confirmación y vuelve al código inicial', async () => {
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'inicial' });
    doc = 'mío';
    eleccion = 'cancel';
    await practica.reiniciar();
    expect(doc).toBe('mío');
    eleccion = 'ok';
    await practica.reiniciar();
    expect(doc).toBe('inicial');
  });
});
