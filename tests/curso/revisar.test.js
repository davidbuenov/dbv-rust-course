// =============================================================================
// dbv-rust-course — Tests de la revisión de capítulos
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// @spec REQ-19

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { referencias, revisar } from '../../scripts/curso/revisar.mjs';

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
