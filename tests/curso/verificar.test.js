// =============================================================================
// dbv-rust-course — Tests de la verificación contra rustc
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Se omiten si no hay `rustc` en el equipo (el CI sí lo instala).
//
// @spec REQ-12, REQ-13, REQ-38

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hayRustc, primeraLineaConError, verificar, verificarBloque, verificarCodigo, verificarComparacion, verificarConCrates } from '../../scripts/curso/verificar.mjs';
import { EJECUTORES, ejecutarEjemplo, normalizar, programaDe } from '../../scripts/curso/lenguajes.mjs';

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
      expect(r.value).toEqual({ problemas: [], comprobados: 1, sinComprobar: 0, omitidos: [] });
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

describe('comparaciones (REQ-38)', () => {
  const k = (rust, lenguajes = []) => ({ tipo: 'comparacion', id: 'k1', rust, lenguajes });
  const mueve = 'fn main() {\n    let v = vec![1];\n    let w = v;\n    println!("{:?} {:?}", v, w);\n}\n';

  conRustc('el Rust tiene que compilar o no como dice el bloque, e imprimir su salida', () => {
    expect(verificarComparacion('rustc', k({ codigo: mueve, compila: false })).problemas).toEqual([]);
    expect(verificarComparacion('rustc', k({ codigo: 'fn main() { println!("1"); }', compila: false })).problemas[0]).toMatch(/dice que no compila y compila/);
    expect(verificarComparacion('rustc', k({ codigo: mueve, compila: true })).problemas[0]).toMatch(/no compila/);
    expect(verificarComparacion('rustc', k({ codigo: 'fn main() { println!("1"); }', compila: true, salida: '1\n' })).problemas).toEqual([]);
    expect(verificarComparacion('rustc', k({ codigo: 'fn main() { println!("1"); }', compila: true, salida: '2' })).problemas[0]).toMatch(/imprime «1»/);
  }, 60_000);

  conRustc('los otros lenguajes solo con --comparaciones; lo que no se puede ejecutar queda omitido, no es un problema', () => {
    const lenguajes = [{ lenguaje: 'python', codigo: 'a', salida: '1' }, { lenguaje: 'cpp', codigo: 'b', salida: '2' }, { lenguaje: 'java', codigo: 'c', salida: '3' }];
    const ejecutar = ({ lenguaje }) => ({ python: { estado: 'ok' }, cpp: { estado: 'omitido', motivo: 'no está instalado' }, java: { estado: 'fallo', motivo: 'imprime «4»' } })[lenguaje];
    const bloque = k({ codigo: mueve, compila: false }, lenguajes);
    expect(verificarComparacion('rustc', bloque, { ejecutar })).toEqual({ problemas: [], omitidos: [], comprobados: 1 });
    const con = verificarComparacion('rustc', bloque, { otros: true, ejecutar });
    expect(con.comprobados).toBe(3);
    expect(con.omitidos).toEqual(['k1 (cpp): no está instalado']);
    expect(con.problemas).toEqual(['k1 (java): imprime «4»']);
  }, 60_000);
});

describe('ejecutores de los otros lenguajes (REQ-38)', () => {
  it('hay uno por lenguaje de las pestañas', () => {
    expect(Object.keys(EJECUTORES)).toEqual(['python', 'javascript', 'csharp', 'java', 'cpp']);
    expect(normalizar('a  \r\nb\n\n')).toBe('a\nb');
  });

  it('un lenguaje desconocido es un fallo, no se omite', () => {
    expect(ejecutarEjemplo({ lenguaje: 'cobol', codigo: '', salida: '' }).estado).toBe('fallo');
  });

  it('JavaScript (node siempre está, es el de los tests): compara la salida', () => {
    expect(programaDe('javascript')).toBe('node');
    expect(ejecutarEjemplo({ lenguaje: 'javascript', codigo: 'console.log([1, 2]);', salida: '[ 1, 2 ]\n' })).toEqual({ estado: 'ok' });
    expect(ejecutarEjemplo({ lenguaje: 'javascript', codigo: 'console.log(1);', salida: '2' }).motivo).toMatch(/imprime «1»/);
    expect(ejecutarEjemplo({ lenguaje: 'javascript', codigo: 'throw new Error("x")', salida: '' }).motivo).toMatch(/termina con error/);
  }, 30_000);
});
