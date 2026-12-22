// =============================================================================
// dbv-rust-course — Tests de comparar con la solución
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// @spec REQ-34

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { diffRegions } from '../../src/ai/diff.js';

new Function('window', 'document', readFileSync(resolve(process.cwd(), 'src/practica/comparar.js'), 'utf8'))(window, document);
const { filas, pintar, hayCambios } = window.DBVComparar;
const t = (clave) => clave;

const TUYO = 'fn suma(v: &[i32]) -> i32 {\n    let mut s = 0;\n    for i in 0..v.len() { s += v[i]; }\n    s\n}';
const SOLUCION = 'fn suma(v: &[i32]) -> i32 {\n    v.iter().sum()\n}';

describe('comparar con la solución (REQ-34)', () => {
  it('pone en paralelo lo igual y, en lo cambiado, cada lado con lo suyo', () => {
    const f = filas(diffRegions(TUYO, SOLUCION));
    expect(f[0]).toEqual({ izq: 'fn suma(v: &[i32]) -> i32 {', der: 'fn suma(v: &[i32]) -> i32 {', tipo: 'igual' });
    expect(f.filter((x) => x.tipo === 'cambio').map((x) => x.der).filter(Boolean)).toEqual(['    v.iter().sum()']);
    expect(f.at(-1)).toEqual({ izq: '}', der: '}', tipo: 'igual' });
  });

  it('las diferencias se distinguen sin color: símbolo − / + y texto para el lector', () => {
    const tabla = pintar(diffRegions(TUYO, SOLUCION), t);
    expect([...tabla.querySelectorAll('th')].map((th) => th.textContent)).toEqual(['practica.compararTuyo', 'practica.compararSolucion']);
    const quitada = tabla.querySelector('.comparar__quitada');
    const puesta = tabla.querySelector('.comparar__puesta');
    expect(quitada.querySelector('.comparar__marca').textContent).toBe('−');
    expect(quitada.querySelector('.sr-only').textContent).toBe('practica.soloTuyo: ');
    expect(puesta.querySelector('.comparar__marca').textContent).toBe('+');
    expect(puesta.textContent).toContain('v.iter().sum()');
  });

  it('dice si hay o no cambios', () => {
    expect(hayCambios(diffRegions(TUYO, SOLUCION))).toBe(true);
    expect(hayCambios(diffRegions(TUYO, TUYO))).toBe(false);
  });
});
