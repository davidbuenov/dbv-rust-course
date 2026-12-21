// =============================================================================
// dbv-rust-course — Tests del progreso local
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// @spec REQ-14

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

new Function('window', readFileSync(resolve(process.cwd(), 'src/progreso/progreso.js'), 'utf8'))(window);
const { create, CLAVE } = window.DBVProgreso;

let almacen; let cambios; let p;
const memoria = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

beforeEach(() => {
  almacen = memoria();
  cambios = vi.fn();
  p = create({ almacen, alCambiar: cambios, ahora: () => 1000 });
});

describe('progreso', () => {
  it('da una foto de solo lectura de lo visitado y lo resuelto (REQ-29)', () => {
    expect(p.instantanea()).toEqual({ visitados: [], resueltos: [] });
    p.visitar('c1');
    p.marcar('r1');
    p.guardarCodigo('e1', 'secreto del alumno');
    const foto = p.instantanea();
    expect(foto).toEqual({ visitados: ['c1'], resueltos: ['r1'] });
    expect(JSON.stringify(foto)).not.toContain('secreto');
    foto.visitados.push('c2');
    expect(p.instantanea().visitados).toEqual(['c1']);
  });

  it('recuerda capítulos visitados, retos resueltos y su dato', () => {
    expect(p.visitado('c1')).toBe(false);
    p.visitar('c1');
    p.marcar('r1');
    p.marcar('x1', { texto: 'mi explicación' });
    expect(p.visitado('c1')).toBe(true);
    expect(p.resuelto('r1')).toBe(true);
    expect(p.resuelto('r2')).toBe(false);
    expect(p.dato('x1')).toEqual({ texto: 'mi explicación', fecha: 1000 });
  });

  it('sobrevive a cerrar la app: otra instancia con el mismo almacén lo ve', () => {
    p.marcar('r1');
    p.guardarCodigo('e1', 'fn main() {}');
    const otra = create({ almacen });
    expect(otra.resuelto('r1')).toBe(true);
    expect(otra.codigo('e1')).toBe('fn main() {}');
  });

  it('visitar dos veces no cambia nada ni avisa de nuevo', () => {
    p.visitar('c1');
    p.visitar('c1');
    expect(cambios).toHaveBeenCalledTimes(1);
  });

  it('guarda y olvida el último código de un ejercicio, sin avisar a cada tecla', () => {
    p.guardarCodigo('e1', 'a');
    expect(cambios).not.toHaveBeenCalled();
    p.olvidarCodigo('e1');
    expect(p.codigo('e1')).toBeNull();
  });

  it('cuenta lo resuelto solo entre retos y ejercicios', () => {
    p.marcar('r1');
    expect(p.resumen([{ tipo: 'teoria' }, { tipo: 'reto', id: 'r1' }, { tipo: 'ejercicio', id: 'e1' }])).toEqual({ hechos: 1, total: 2 });
  });

  it('borrar lo deja todo vacío y avisa', () => {
    p.marcar('r1');
    p.visitar('c1');
    cambios.mockClear();
    expect(p.borrar()).toBe(true);
    expect(p.resuelto('r1')).toBe(false);
    expect(p.visitado('c1')).toBe(false);
    expect(cambios).toHaveBeenCalledTimes(1);
  });

  it('un almacén dañado o de otra versión se ignora sin romper', () => {
    almacen.setItem(CLAVE, '{no es json');
    expect(p.resuelto('r1')).toBe(false);
    almacen.setItem(CLAVE, JSON.stringify({ version: 99, hechos: { r1: {} } }));
    expect(p.resuelto('r1')).toBe(false);
    expect(p.marcar('r1')).toBe(true);
  });

  it('si el almacenamiento falla, devuelve false y no lanza', () => {
    const roto = { getItem: () => null, setItem: () => { throw new Error('lleno'); }, removeItem: () => { throw new Error('x'); } };
    const q = create({ almacen: roto, alCambiar: cambios });
    expect(q.marcar('r1')).toBe(false);
    expect(q.borrar()).toBe(false);
    expect(cambios).not.toHaveBeenCalled();
  });
});
