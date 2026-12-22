// =============================================================================
// dbv-rust-course — Tests del progreso local
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// @spec REQ-14, REQ-35, REQ-36

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

new Function('window', readFileSync(resolve(process.cwd(), 'src/progreso/progreso.js'), 'utf8'))(window);
const { create, leerPaquete, CLAVE, FORMATO, VERSION } = window.DBVProgreso;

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

describe('repaso de lo fallado (REQ-36)', () => {
  const DIA = 24 * 60 * 60 * 1000;
  let reloj; let q;
  beforeEach(() => {
    reloj = 0;
    q = create({ almacen: memoria(), ahora: () => reloj });
  });

  it('un reto fallado hoy aparece en «Repasar» dentro de un día, con su capítulo', () => {
    q.fallar('ow-r1', 'ownership');
    expect(q.paraRepasar()).toEqual([]);
    reloj = DIA - 1;
    expect(q.tocaRepasar('ow-r1')).toBe(false);
    reloj = DIA;
    expect(q.paraRepasar()).toEqual([{ id: 'ow-r1', capitulo: 'ownership', paso: 0 }]);
    expect(q.tocaRepasar('ow-r1')).toBe(true);
  });

  it('acertar justo después de fallar no cuenta: sigue tocando mañana', () => {
    q.fallar('r1', 'c');
    expect(q.acertar('r1')).toBeNull();
    reloj = DIA;
    expect(q.paraRepasar().map((r) => r.id)).toEqual(['r1']);
  });

  it('cada acierto en el repaso alarga el intervalo (3, 7 y 14 días) y el cuarto lo saca', () => {
    q.fallar('r1', 'c');
    const esperas = [1, 3, 7, 14];
    const efectos = esperas.map((dias) => {
      reloj += dias * DIA - 1;
      expect(q.tocaRepasar('r1')).toBe(false);
      reloj += 1;
      return q.acertar('r1');
    });
    expect(efectos).toEqual(['avanza', 'avanza', 'avanza', 'sale']);
    reloj += 100 * DIA;
    expect(q.paraRepasar()).toEqual([]);
  });

  it('un fallo en el repaso lo reinicia a un día y conserva el capítulo', () => {
    q.fallar('r1', 'c');
    reloj = DIA;
    q.acertar('r1');
    q.fallar('r1');
    reloj += DIA;
    expect(q.paraRepasar()).toEqual([{ id: 'r1', capitulo: 'c', paso: 0 }]);
  });

  it('lista primero lo más atrasado y se puede vaciar sin tocar lo resuelto', () => {
    q.fallar('b', 'c');
    reloj = 10;
    q.fallar('a', 'c');
    q.marcar('x');
    reloj = 2 * DIA;
    expect(q.paraRepasar().map((r) => r.id)).toEqual(['b', 'a']);
    expect(q.vaciarRepaso()).toBe(true);
    expect(q.paraRepasar()).toEqual([]);
    expect(q.resuelto('x')).toBe(true);
  });

  it('lee un progreso de la versión 1 con el repaso vacío y lo guarda como versión 2', () => {
    const a = memoria();
    a.setItem(CLAVE, JSON.stringify({ version: 1, visitados: { c1: 5 }, hechos: { r1: { fecha: 5 } }, codigos: { e1: 'x' } }));
    const v = create({ almacen: a, ahora: () => reloj });
    expect(v.resuelto('r1')).toBe(true);
    expect(v.codigo('e1')).toBe('x');
    expect(v.paraRepasar()).toEqual([]);
    v.fallar('r2', 'c1');
    const guardado = JSON.parse(a.getItem(CLAVE));
    expect(guardado.version).toBe(VERSION);
    expect(guardado.hechos.r1).toEqual({ fecha: 5 });
    expect(Object.keys(guardado.repaso)).toEqual(['r2']);
  });
});

describe('exportar e importar (REQ-35)', () => {
  it('exportar en un equipo e importar en otro deja el mismo estado, con las preferencias', () => {
    const a = create({ almacen: memoria(), ahora: () => 1000 });
    a.visitar('c1');
    a.marcar('r1', { texto: 'explicación' });
    a.guardarCodigo('e1', 'fn main() {}');
    a.fallar('r2', 'c1');
    const texto = a.paquete({ 'dbv-rust-course.personajes': 'fijos' });
    const leido = leerPaquete(texto);
    expect(leido.ok).toBe(true);
    expect(leido.preferencias).toEqual({ 'dbv-rust-course.personajes': 'fijos' });
    const b = create({ almacen: memoria(), ahora: () => 1000 });
    expect(b.importar(leido.progreso, 'sustituir')).toBe(true);
    expect(JSON.parse(b.paquete()).progreso).toEqual(JSON.parse(texto).progreso);
  });

  it('un fichero ajeno, dañado o de una versión más nueva se rechaza con su motivo', () => {
    expect(leerPaquete('{no es json')).toEqual({ ok: false, error: 'json' });
    expect(leerPaquete('[1,2]')).toEqual({ ok: false, error: 'json' });
    expect(leerPaquete(JSON.stringify({ formato: 'otra-app', version: 1, progreso: {} }))).toEqual({ ok: false, error: 'formato' });
    expect(leerPaquete(JSON.stringify({ formato: FORMATO, version: 2 }))).toEqual({ ok: false, error: 'formato' });
    expect(leerPaquete(JSON.stringify({ formato: FORMATO, version: VERSION + 1, progreso: { version: VERSION } }))).toEqual({ ok: false, error: 'version' });
    expect(leerPaquete(JSON.stringify({ formato: FORMATO, version: 2, progreso: { version: 99 } }))).toEqual({ ok: false, error: 'version' });
  });

  it('acepta un progreso de la versión 1 y descarta las entradas con tipos inesperados', () => {
    const texto = JSON.stringify({ formato: FORMATO, version: 1, progreso: { version: 1, visitados: { c1: 5, c2: 'ayer' }, hechos: { r1: {}, r2: true }, codigos: { e1: 'x', e2: 3 } }, preferencias: { a: 'b', c: { mal: 1 } } });
    const leido = leerPaquete(texto);
    expect(leido.ok).toBe(true);
    expect(leido.progreso).toEqual({ version: VERSION, visitados: { c1: 5 }, hechos: { r1: {} }, codigos: { e1: 'x' }, repaso: {} });
    expect(leido.preferencias).toEqual({ a: 'b' });
  });

  it('combinar une los dos progresos y, si chocan, gana lo de este equipo', () => {
    const local = create({ almacen: memoria(), ahora: () => 50 });
    local.visitar('c1');
    local.marcar('r1', { texto: 'mía' });
    local.guardarCodigo('e1', 'local');
    const otro = { version: VERSION, visitados: { c1: 10, c2: 20 }, hechos: { r1: { texto: 'suya' }, r2: {} }, codigos: { e1: 'fuera', e2: 'nuevo' }, repaso: { r3: { paso: 1, proxima: 0, capitulo: 'c2' } } };
    local.importar(otro, 'combinar');
    expect(local.visitado('c2')).toBe(true);
    expect(JSON.parse(local.paquete()).progreso.visitados.c1).toBe(10);
    expect(local.dato('r1').texto).toBe('mía');
    expect(local.resuelto('r2')).toBe(true);
    expect(local.codigo('e1')).toBe('local');
    expect(local.codigo('e2')).toBe('nuevo');
    expect(local.paraRepasar().map((r) => r.id)).toEqual(['r3']);
  });
});
