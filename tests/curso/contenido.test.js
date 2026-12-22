// =============================================================================
// dbv-rust-course — Tests del contenido real del curso (diálogos y comparaciones)
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Lee las fuentes Typst de `curso/`: no necesita Typst. Que el código de las comparaciones dice la verdad lo comprueba
// `npm run verificar -- --comparaciones` (y el CI).
//
// @spec REQ-38, REQ-40

import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const capitulos = (idioma) => readdirSync(resolve(ROOT, 'curso', idioma, 'capitulos')).sort();
const fuente = (idioma, dir) => readFileSync(resolve(ROOT, 'curso', idioma, 'capitulos', dir, 'capitulo.typ'), 'utf8');
const comparaciones = (texto) => [...texto.matchAll(/#comparacion\("([^"]+)"/g)].map((m) => m[1]);

describe('diálogos (REQ-40)', () => {
  it('cada capítulo tiene al menos un diálogo, en español y en inglés', () => {
    const sin = ['es', 'en'].flatMap((idioma) => capitulos(idioma).filter((d) => !/#dialogo\(/.test(fuente(idioma, d))).map((d) => `${idioma}/${d}`));
    expect(sin).toEqual([]);
  });

  it('los dos idiomas tienen los mismos capítulos y el mismo número de turnos en cada diálogo', () => {
    expect(capitulos('en')).toEqual(capitulos('es'));
    const turnos = (texto) => [...texto.matchAll(/#dialogo\(\n([\s\S]*?)\n\)/g)].map((m) => m[1].split('\n').filter((l) => /^\s+\("(rust|baby)"/.test(l)).length);
    for (const d of capitulos('es')) expect(turnos(fuente('en', d)), d).toEqual(turnos(fuente('es', d)));
  });

  it('en los dos idiomas habla el mismo personaje, con el mismo gesto, en cada turno', () => {
    const quienes = (texto) => [...texto.matchAll(/^\s+\("(rust|baby)", (?:"(\w+)", )?\[/gm)].map((m) => `${m[1]}:${m[2] ?? 'normal'}`);
    for (const d of capitulos('es')) expect(quienes(fuente('en', d)), d).toEqual(quienes(fuente('es', d)));
  });
});

describe('comparaciones (REQ-38)', () => {
  it('todos los capítulos de lenguaje (0 a 22) tienen al menos una, con los mismos identificadores en los dos idiomas', () => {
    for (const d of capitulos('es').filter((x) => Number(x.slice(0, 2)) <= 22)) {
      const ids = comparaciones(fuente('es', d));
      expect(ids.length, d).toBeGreaterThan(0);
      expect(comparaciones(fuente('en', d)), d).toEqual(ids);
    }
  });

  it('cada comparación compara con al menos dos lenguajes y explica la trampa', () => {
    for (const idioma of ['es', 'en']) {
      for (const d of capitulos(idioma)) {
        for (const bloque of fuente(idioma, d).split('#comparacion(').slice(1)) {
          const cuerpo = bloque.slice(0, bloque.indexOf('\n  trampa:') + 2000);
          const lenguajes = ['python', 'javascript', 'csharp', 'java', 'cpp'].filter((l) => new RegExp(`\\n  ${l}: \\(`).test(cuerpo));
          expect(lenguajes.length, `${idioma}/${d}`).toBeGreaterThanOrEqual(2);
          expect(cuerpo, `${idioma}/${d}`).toMatch(/\n  trampa: "[^"]{40,}/);
        }
      }
    }
  });
});
