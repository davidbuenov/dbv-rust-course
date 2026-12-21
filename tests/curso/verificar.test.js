// =============================================================================
// dbv-rust-course — Tests de la verificación contra rustc
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Se omiten si no hay `rustc` en el equipo (el CI sí lo instala).
//
// @spec REQ-12, REQ-13

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hayRustc, primeraLineaConError, verificar, verificarBloque, verificarCodigo, verificarConCrates } from '../../scripts/curso/verificar.mjs';

const conRustc = hayRustc() ? it : it.skip;
const tests = '#[cfg(test)]\nmod t {\n    use super::*;\n    #[test]\n    fn a() { assert_eq!(doble(2), 4); }\n}\n';
const ejercicio = (extra) => ({ tipo: 'ejercicio', id: 'e1', inicial: 'fn doble(x: i32) -> i32 { x }', solucion: 'fn doble(x: i32) -> i32 { x * 2 }', tests, ...extra });

describe('primeraLineaConError', () => {
  it('lee la línea del primer error de rustc', () => {
    expect(primeraLineaConError('error[E0382]: borrow of moved value\n --> main.rs:4:15\n  |')).toBe(4);
    expect(primeraLineaConError('todo bien')).toBeNull();
  });
});

describe('verificarBloque con rustc', () => {
  conRustc('un ejercicio bien hecho no da problemas', () => {
    expect(verificarBloque('rustc', ejercicio({}))).toEqual([]);
  }, 120_000);

  conRustc('detecta una solución que no pasa y un inicial que ya pasa', () => {
    expect(verificarBloque('rustc', ejercicio({ solucion: 'fn doble(x: i32) -> i32 { x }' })).join('\n')).toContain('la solución no pasa los tests');
    expect(verificarBloque('rustc', ejercicio({ inicial: 'fn doble(x: i32) -> i32 { x * 2 }' })).join('\n')).toContain('ya pasa los tests');
  }, 120_000);

  conRustc('predecir: compila y lo que imprime', () => {
    const base = { tipo: 'reto', modalidad: 'predecir', id: 'p1' };
    const malo = 'fn main() { let a = String::new(); let b = a; println!("{a}"); }';
    expect(verificarBloque('rustc', { ...base, codigo: malo, respuesta: { compila: false } })).toEqual([]);
    expect(verificarBloque('rustc', { ...base, codigo: malo, respuesta: { compila: true } }).join('')).toContain('contrario');
    expect(verificarBloque('rustc', { ...base, codigo: 'fn main() { println!("{}", 6 * 7); }', respuesta: { imprime: '42' } })).toEqual([]);
    expect(verificarBloque('rustc', { ...base, codigo: 'fn main() { println!("{}", 6 * 7); }', respuesta: { imprime: '41' } }).join('')).toContain('imprime «42»');
  }, 120_000);

  conRustc('señalar: la línea tiene que ser la del error', () => {
    const base = { tipo: 'reto', modalidad: 'senalar', id: 's1', codigo: 'fn main() {\n    let a = String::new();\n    let b = a;\n    println!("{a}");\n}\n' };
    expect(verificarBloque('rustc', { ...base, respuesta: { linea: 4 } })).toEqual([]);
    expect(verificarBloque('rustc', { ...base, respuesta: { linea: 3 } }).join('')).toContain('señala la línea 4');
    expect(verificarBloque('rustc', { ...base, codigo: 'fn main() {}', respuesta: { linea: 1 } }).join('')).toContain('compila');
  }, 120_000);
});

describe('verificarCodigo con rustc', () => {
  conRustc('un código ejecutable tiene que compilar y terminar bien; los demás no se comprueban', () => {
    expect(verificarCodigo('rustc', { id: 'c1', ejecutable: true, codigo: 'fn main() { println!("hola"); }' })).toEqual([]);
    expect(verificarCodigo('rustc', { id: 'c2', ejecutable: true, codigo: 'fn main() { let x: i32 = "a"; }' }).join('')).toContain('no compila');
    expect(verificarCodigo('rustc', { id: 'c3', ejecutable: true, codigo: 'fn main() { panic!("x"); }' }).join('')).toContain('termina con error');
    expect(verificarCodigo('rustc', { id: 'c4', ejecutable: false, codigo: 'esto no es Rust' })).toEqual([]);
  }, 120_000);
});

describe('verificar', () => {
  it('sin manifiestos explica que hay que construir antes', () => {
    const r = verificar({ salida: join(tmpdir(), 'no-existe-curso') });
    expect(r.ok).toBe(false);
  });

  conRustc('recorre los idiomas y capítulos del índice', () => {
    const salida = mkdtempSync(join(tmpdir(), 'curso-salida-'));
    try {
      writeFileSync(join(salida, 'indice.json'), JSON.stringify({ idiomas: { es: [{ id: 'c1', titulo: 'C' }] } }));
      mkdirSync(join(salida, 'es/c1'), { recursive: true });
      writeFileSync(join(salida, 'es/c1/manifest.json'), JSON.stringify({ bloques: [{ tipo: 'teoria' }, ejercicio({}), { tipo: 'reto', modalidad: 'explicar', id: 'x' }] }));
      const r = verificar({ salida });
      expect(r.ok).toBe(true);
      expect(r.value).toEqual({ problemas: [], comprobados: 1, sinComprobar: 0 });
      writeFileSync(join(salida, 'es/c1/manifest.json'), JSON.stringify({ bloques: [ejercicio({ solucion: 'fn doble(x: i32) -> i32 { 0 }' })] }));
      expect(verificar({ salida }).value.problemas[0]).toContain('[es/c1] e1');
    } finally {
      rmSync(salida, { recursive: true, force: true });
    }
  }, 120_000);
});

describe('bloques con crates (REQ-23)', () => {
  it('sin --crates se omiten (no se descarga nada)', () => {
    const codigo = { id: 'x-c1', ejecutable: true, codigo: 'esto no compila', dependencias: { rand: '0.10' } };
    expect(verificarCodigo('rustc', codigo)).toEqual([]);
  });

  it('verificarConCrates falla con un mensaje si no hay cargo', () => {
    const p = verificarConCrates({ id: 'x', codigo: 'fn main() {}', dependencias: {} }, { cargo: 'cargo-que-no-existe' });
    expect(p[0]).toContain('no se pudo lanzar cargo');
  });
});
