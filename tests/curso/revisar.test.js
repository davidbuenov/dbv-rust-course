// =============================================================================
// dbv-rust-course — Tests de la revisión de capítulos
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// @spec REQ-19 @spec REQ-21

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { cifras, diferenciasCifras, referencias, revisar } from '../../scripts/curso/revisar.mjs';

let raiz;
afterEach(() => { if (raiz) rmSync(raiz, { recursive: true, force: true }); raiz = undefined; });

function curso(capitulos, estados, fuentes = '') {
  raiz = mkdtempSync(join(tmpdir(), 'rev-'));
  mkdirSync(join(raiz, 'comun'));
  for (const [dir, id, numero, cuerpo] of capitulos) {
    mkdirSync(join(raiz, 'es', 'capitulos', dir), { recursive: true });
    writeFileSync(join(raiz, 'es', 'capitulos', dir, 'capitulo.typ'), `#capitulo("${id}", "T", numero: ${numero})\n${cuerpo}`);
  }
  if (estados) writeFileSync(join(raiz, 'estado.json'), JSON.stringify(estados));
  writeFileSync(join(raiz, 'fuentes.md'), fuentes);
  return { raiz, fuentes: join(raiz, 'fuentes.md') };
}

describe('referencias', () => {
  it('extrae números simples y pares «5 y 15»', () => {
    expect(referencias('Mira el capítulo 4 y los capítulos 5 y 15; Capítulo 7.')).toEqual([4, 5, 15, 7]);
  });
});

describe('revisar', () => {
  it('detecta una referencia a un capítulo que no existe', () => {
    const r = revisar(curso([['01-a', 'a', 1, 'Ver el capítulo 9.']]));
    expect(r.ok).toBe(false);
    expect(r.error).toContain('capítulo 9');
  });

  it('acepta referencias a capítulos existentes', () => {
    expect(revisar(curso([['01-a', 'a', 1, 'Ver el capítulo 2.'], ['02-b', 'b', 2, '']])).ok).toBe(true);
  });

  it('un capítulo revisado sin #nota-profe no pasa; con ella sí', () => {
    expect(revisar(curso([['01-a', 'a', 1, 'x']], { a: 'revisado' })).ok).toBe(false);
    expect(revisar(curso([['01-a', 'a', 1, '#nota-profe[ok]']], { a: 'revisado' })).ok).toBe(true);
  });

  it('el capítulo de las fuentes no pasa de borrador con filas por verificar', () => {
    const c = curso([['05-r', 'revisar-codigo-ia', 5, '#nota-profe[ok]']], { 'revisar-codigo-ia': 'publicado' }, '| [1] | dato | §1 | por verificar |\n');
    expect(revisar(c).ok).toBe(false);
  });

  it('un estado desconocido en estado.json es un error', () => {
    expect(revisar(curso([['01-a', 'a', 1, '']], { a: 'listo' })).ok).toBe(false);
  });
});

describe('cifras de las traducciones (REQ-21)', () => {
  it('ignora separadores: «23,3» y «23.3» son la misma cifra', () => {
    expect(cifras('23,3 % y 23,416')).toEqual(cifras('23.3% and 23.416'));
  });

  it('diferenciasCifras señala lo que falta y lo que sobra', () => {
    expect(diferenciasCifras('hay 22 y 7', 'there are 22 and 8')).toEqual({ faltan: ['7'], sobran: ['8'] });
  });

  const conIngles = (cuerpoEn) => {
    const c = curso([['01-a', 'a', 1, 'Un 22 % y 3 casos.']]);
    mkdirSync(join(c.raiz, 'en', 'capitulos', '01-a'), { recursive: true });
    writeFileSync(join(c.raiz, 'en', 'capitulos', '01-a', 'capitulo.typ'), `#capitulo("a", "T", numero: 1)\n${cuerpoEn}`);
    return c;
  };

  it('acepta una traducción que conserva las cifras', () => {
    expect(revisar(conIngles('A 22% and 3 cases.')).ok).toBe(true);
  });

  it('rechaza una traducción que cambia una cifra', () => {
    const r = revisar(conIngles('A 23% and 3 cases.'));
    expect(r.ok).toBe(false);
    expect(r.error).toContain('las cifras no coinciden');
  });
});
