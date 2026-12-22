// =============================================================================
// dbv-rust-course — Tests de las tarjetas de retos y ejercicios
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// @spec REQ-12, REQ-13

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

new Function('window', 'document', readFileSync(resolve(process.cwd(), 'src/retos/retos.js'), 'utf8'))(window, document);
const { create, comprobar } = window.DBVRetos;

const t = (clave, vars = {}) => `${clave}${Object.keys(vars).length ? JSON.stringify(vars) : ''}`;
let o; let retos; let eleccion;
const montar = (bloque) => { const tarjeta = retos.tarjeta(bloque); document.body.replaceChildren(tarjeta); return tarjeta; };
const clic = (tarjeta, texto) => [...tarjeta.querySelectorAll('button')].find((b) => b.textContent.startsWith(texto)).click();
const esperar = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => {
  eleccion = 'ok';
  o = { t, abrirEjercicio: vi.fn(), confirmar: vi.fn(async () => eleccion), progreso: { resuelto: vi.fn(() => false), marcar: vi.fn(), dato: vi.fn(() => null) } };
  retos = create(o);
});

describe('comprobar', () => {
  it('compila, imprime y línea', () => {
    expect(comprobar({ compila: false }, 'no-compila')).toBe(true);
    expect(comprobar({ compila: false }, 'compila')).toBe(false);
    expect(comprobar({ compila: true }, '')).toBe(false);
    expect(comprobar({ imprime: 'hola\n42' }, 'hola  \r\n42\n')).toBe(true);
    expect(comprobar({ imprime: 'hola' }, 'adiós')).toBe(false);
    expect(comprobar({ linea: 4 }, '4')).toBe(true);
    expect(comprobar({ linea: 4 }, '5')).toBe(false);
    expect(comprobar(undefined, 'x')).toBe(false);
  });
});

describe('predecir ¿compila?', () => {
  const bloque = { tipo: 'reto', modalidad: 'predecir', id: 'r1', enunciado: '¿Compila?', codigo: 'fn main() {\n}\n', respuesta: { compila: false }, explicacion: 'Porque sí.', pistas: ['Piensa en el dueño.'] };

  it('muestra el código con los números de línea como texto y las opciones como radios', () => {
    const tarjeta = montar(bloque);
    expect(tarjeta.querySelectorAll('.reto-codigo .num').length).toBe(2);
    expect(tarjeta.querySelector('legend').textContent).toBe('¿Compila?');
    expect(tarjeta.querySelectorAll('input[type=radio]').length).toBe(2);
  });

  it('fallar mete el reto en el repaso con su capítulo y acertar lo hace avanzar (REQ-36)', () => {
    Object.assign(o.progreso, { fallar: vi.fn(), acertar: vi.fn(), tocaRepasar: vi.fn(() => false) });
    o.capitulo = () => 'ownership';
    const tarjeta = montar(bloque);
    tarjeta.querySelector('input[value=compila]').checked = true;
    clic(tarjeta, 'retos.comprobar');
    expect(o.progreso.fallar).toHaveBeenCalledWith('r1', 'ownership');
    expect(o.progreso.acertar).not.toHaveBeenCalled();
    tarjeta.querySelector('input[value=no-compila]').checked = true;
    clic(tarjeta, 'retos.comprobar');
    expect(o.progreso.acertar).toHaveBeenCalledWith('r1');
  });

  it('un reto que toca repasar lo dice en su estado (REQ-36)', () => {
    Object.assign(o.progreso, { resuelto: vi.fn(() => true), tocaRepasar: vi.fn(() => true) });
    const tarjeta = montar(bloque);
    expect(tarjeta.querySelector('.reto-estado').textContent).toBe('retos.repasar');
    expect(tarjeta.classList.contains('repasar')).toBe(true);
    expect(tarjeta.classList.contains('resuelto')).toBe(false);
  });

  it('una respuesta incorrecta no revela la explicación; la correcta sí y se guarda', () => {
    const tarjeta = montar(bloque);
    tarjeta.querySelector('input[value=compila]').checked = true;
    clic(tarjeta, 'retos.comprobar');
    expect(tarjeta.querySelector('.reto-resultado').textContent).toBe('retos.incorrecto');
    expect(tarjeta.querySelector('.reto-explicacion').textContent).toBe('');
    tarjeta.querySelector('input[value=no-compila]').checked = true;
    clic(tarjeta, 'retos.comprobar');
    expect(tarjeta.querySelector('.reto-resultado').textContent).toBe('retos.correcto');
    expect(tarjeta.querySelector('.reto-explicacion').textContent).toBe('Porque sí.');
    expect(o.progreso.marcar).toHaveBeenCalledWith('r1');
    expect(tarjeta.querySelector('.reto-estado').textContent).toBe('retos.resuelto');
  });

  it('se puede ver la respuesta sin acertar (no bloquea)', () => {
    const tarjeta = montar(bloque);
    clic(tarjeta, 'retos.verRespuesta');
    expect(tarjeta.querySelector('.reto-resultado').textContent).toContain('retos.respuesta.noCompila');
    expect(tarjeta.querySelector('.reto-explicacion').textContent).toBe('Porque sí.');
    expect(o.progreso.marcar).not.toHaveBeenCalled();
  });

  it('las pistas salen de una en una y el botón se apaga al acabar', () => {
    const tarjeta = montar({ ...bloque, pistas: ['Uno', 'Dos'] });
    clic(tarjeta, 'retos.pista');
    expect([...tarjeta.querySelectorAll('.reto-pistas li')].map((l) => l.textContent)).toEqual(['Uno']);
    clic(tarjeta, 'retos.pista');
    expect(tarjeta.querySelectorAll('.reto-pistas li').length).toBe(2);
    expect([...tarjeta.querySelectorAll('button')].find((b) => b.textContent.startsWith('retos.pista')).disabled).toBe(true);
  });
});

describe('predecir ¿qué imprime? y señalar', () => {
  it('compara lo escrito con la salida esperada', () => {
    const tarjeta = montar({ tipo: 'reto', modalidad: 'predecir', id: 'r2', enunciado: 'x', codigo: 'a', respuesta: { imprime: '42' } });
    tarjeta.querySelector('input[type=text]').value = ' 42 ';
    clic(tarjeta, 'retos.comprobar');
    expect(tarjeta.querySelector('.reto-resultado').textContent).toBe('retos.correcto');
  });

  it('señalar pide un número de línea dentro del código', () => {
    const tarjeta = montar({ tipo: 'reto', modalidad: 'senalar', id: 'r3', enunciado: 'x', codigo: 'a\nb\nc\n', respuesta: { linea: 2 } });
    const entrada = tarjeta.querySelector('input[type=number]');
    expect(entrada.max).toBe('3');
    entrada.value = '3';
    clic(tarjeta, 'retos.comprobar');
    expect(tarjeta.querySelector('.reto-resultado').textContent).toBe('retos.incorrecto');
    entrada.value = '2';
    clic(tarjeta, 'retos.comprobar');
    expect(tarjeta.querySelector('.reto-resultado').textContent).toBe('retos.correcto');
  });

  it('los campos tienen etiqueta asociada', () => {
    const tarjeta = montar({ tipo: 'reto', modalidad: 'senalar', id: 'r3', enunciado: 'x', codigo: 'a', respuesta: { linea: 1 } });
    const entrada = tarjeta.querySelector('input');
    expect(tarjeta.querySelector(`label[for="${entrada.id}"]`)).not.toBeNull();
  });
});

describe('ejercicio y reto de arreglar', () => {
  const ejercicio = { tipo: 'ejercicio', id: 'e1', titulo: 'Arregla', enunciado: 'Hazlo.', inicial: 'fn f() {}', solucion: 'fn f() { 1 }', tests: 'mod t {}', pistas: ['Pista'] };

  it('«Abrir en el editor» manda el código inicial con sus tests y la solución', () => {
    clic(montar(ejercicio), 'retos.abrirEjercicio');
    expect(o.abrirEjercicio).toHaveBeenCalledWith({ id: 'e1', titulo: 'Arregla', codigo: 'fn f() {}', tests: 'mod t {}', solucion: 'fn f() { 1 }' }); // la solución, para comparar al resolver (REQ-34)
  });

  it('la solución no se enseña sin confirmar y, si se cancela, tampoco', async () => {
    const tarjeta = montar(ejercicio);
    expect(tarjeta.textContent).not.toContain('fn f() { 1 }');
    eleccion = 'cancel';
    clic(tarjeta, 'retos.verSolucion');
    await esperar();
    expect(tarjeta.textContent).not.toContain('fn f() { 1 }');
    eleccion = 'ok';
    clic(tarjeta, 'retos.verSolucion');
    await esperar();
    expect(tarjeta.querySelector('.reto-solucion').textContent).toContain('fn f() { 1 }');
  });

  it('resuelto(id) marca la tarjeta y lo guarda', () => {
    const tarjeta = montar(ejercicio);
    retos.resuelto('e1');
    expect(tarjeta.classList.contains('resuelto')).toBe(true);
    expect(tarjeta.querySelector('.reto-estado').textContent).toBe('retos.resuelto');
    expect(o.progreso.marcar).toHaveBeenCalledWith('e1');
  });

  it('un reto de arreglar con tests se comporta como un ejercicio', () => {
    const tarjeta = montar({ ...ejercicio, tipo: 'reto', modalidad: 'arreglar' });
    expect([...tarjeta.querySelectorAll('button')].some((b) => b.textContent === 'retos.abrirEjercicio')).toBe(true);
  });
});

describe('explicar', () => {
  it('guarda el texto, y solo ofrece el tutor si la app lo da', () => {
    const bloque = { tipo: 'reto', modalidad: 'explicar', id: 'x1', enunciado: 'Explica el movimiento.' };
    let tarjeta = montar(bloque);
    expect([...tarjeta.querySelectorAll('button')].some((b) => b.textContent === 'retos.pedirTutor')).toBe(false);
    tarjeta.querySelector('textarea').value = 'porque sí';
    clic(tarjeta, 'retos.guardar');
    expect(o.progreso.marcar).toHaveBeenCalledWith('x1', { texto: 'porque sí' });
    const pedirTutor = vi.fn();
    retos = create({ ...o, pedirTutor });
    tarjeta = montar(bloque);
    tarjeta.querySelector('textarea').value = 'mi idea';
    clic(tarjeta, 'retos.pedirTutor');
    expect(pedirTutor).toHaveBeenCalledWith(bloque, 'mi idea');
  });

  it('recupera lo guardado', () => {
    o.progreso.dato = vi.fn(() => ({ texto: 'antes' }));
    expect(montar({ tipo: 'reto', modalidad: 'explicar', id: 'x1', enunciado: 'e' }).querySelector('textarea').value).toBe('antes');
  });
});
