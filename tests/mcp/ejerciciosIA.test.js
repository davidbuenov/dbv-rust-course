// =============================================================================
// dbv-rust-course — Tests de la lista de ejercicios de la IA
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// @spec REQ-37

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

new Function('window', readFileSync(resolve(process.cwd(), 'src/progreso/progreso.js'), 'utf8'))(window);
new Function('window', readFileSync(resolve(process.cwd(), 'src/mcp/ejerciciosIA.js'), 'utf8'))(window);
const { create, esDeIA, CLAVE, MAXIMO } = window.DBVEjerciciosIA;
const memoria = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

describe('ejercicios de la IA (REQ-37)', () => {
  it('se guardan en su propia lista, aparte del progreso del curso, y se pueden borrar', () => {
    const almacen = memoria();
    const lista = create({ almacen, ahora: () => 1000 });
    const progreso = window.DBVProgreso.create({ almacen, ahora: () => 1000 });
    const id = lista.guardar({ titulo: 'Doble', enunciado: 'e', inicial: 'i', solucion: 's', tests: 't' });
    expect(esDeIA(id)).toBe(true);
    lista.marcar(id, 'resuelto');
    expect(lista.lista()).toEqual([{ id, titulo: 'Doble', enunciado: 'e', inicial: 'i', solucion: 's', tests: 't', fecha: 1000, estado: 'resuelto' }]);
    expect(progreso.instantanea().resueltos).toEqual([]);
    expect(almacen.getItem(CLAVE)).toContain('Doble');
    expect(lista.borrar()).toBe(true);
    expect(lista.lista()).toEqual([]);
  });

  it('guarda como mucho los últimos 20 y tolera un almacén dañado', () => {
    const almacen = memoria();
    const lista = create({ almacen });
    for (let i = 0; i < MAXIMO + 3; i += 1) lista.guardar({ titulo: `E${i}`, enunciado: 'e', inicial: 'i', solucion: 's', tests: 't' });
    expect(lista.lista()).toHaveLength(MAXIMO);
    expect(lista.lista()[0].titulo).toBe('E3');
    almacen.setItem(CLAVE, '{roto');
    expect(lista.lista()).toEqual([]);
    expect(esDeIA('ow-e1')).toBe(false);
  });
});
