// =============================================================================
// dbv-rust-course — Tests de la construcción del contenido del curso
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Compila de verdad un capítulo de prueba con Typst; sin Typst 0.15 instalado se omiten (el CI lo instala).
//
// @spec REQ-02, REQ-03, REQ-05, REQ-07, RNF-03

import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { adjuntarFicheros, construir, documentoGlifos, paginaVacia, separarGlifos, trocearAlternativa } from '../../scripts/curso/construir.mjs';

const ROOT = process.cwd();
const hayTypst = /^typst 0\.15\./.test(spawnSync('typst', ['--version'], { encoding: 'utf8' }).stdout ?? '');
let carpeta;

const nuevaRaiz = (nombre) => {
  const raiz = join(carpeta, nombre);
  mkdirSync(raiz, { recursive: true });
  cpSync(resolve(ROOT, 'curso/comun'), join(raiz, 'comun'), { recursive: true });
  return raiz;
};
const leer = (...partes) => readFileSync(join(...partes), 'utf8');

beforeAll(() => { carpeta = mkdtempSync(join(tmpdir(), 'curso-test-')); });
afterAll(() => { rmSync(carpeta, { recursive: true, force: true }); });

describe('piezas sin Typst', () => {
  it('separa los glifos repetidos y deja las páginas sin ellos (REQ-03)', () => {
    const glifo = (id) => `<symbol id="${id}" overflow="visible"><path d="M 0 0"/></symbol>`;
    const pagina = (ids) => `<svg><defs>${ids.map(glifo).join('')}</defs>${ids.map((i) => `<use xlink:href="#${i}"/>`).join('')}</svg>`;
    const { paginas, glifos } = separarGlifos([pagina(['ga', 'gb']), pagina(['gb', 'gc'])]);
    expect([...glifos.keys()]).toEqual(['ga', 'gb', 'gc']);
    expect(paginas.join('')).not.toContain('<symbol');
    expect(paginas[1]).toContain('href="#gc"');
    expect(documentoGlifos(glifos)).toContain('aria-hidden="true"');
  });

  it('trocea la alternativa textual por las marcas de cada elemento (RNF-03)', () => {
    const html = '<html><body><p>uno</p><hr data-bloque="r1"><p>dos</p><hr data-bloque="e1"><p>tres</p></body></html>';
    expect(trocearAlternativa(html)).toEqual(['<p>uno</p>', '<p>dos</p>', '<p>tres</p>']);
  });

  it('una página sin glifos es un bloque vacío', () => {
    expect(paginaVacia('<svg><path d="M 0 0"/></svg>')).toBe(true);
    expect(paginaVacia('<svg><use xlink:href="#g"/></svg>')).toBe(false);
  });

  it('informa si la carpeta del curso no existe o Typst no está', () => {
    expect(construir({ raiz: join(carpeta, 'no-existe'), salida: carpeta, bin: 'typst-que-no-existe' }).ok).toBe(false);
  });
});

describe.skipIf(!hayTypst)('capítulo de prueba con Typst 0.15', () => {
  let salida;
  let manifiesto;

  beforeAll(() => {
    const raiz = nuevaRaiz('raiz-ok');
    cpSync(resolve(ROOT, 'tests/curso/fixtures/es'), join(raiz, 'es'), { recursive: true });
    salida = join(carpeta, 'salida-ok');
    const hecho = construir({ raiz, salida });
    expect(hecho.error).toBeUndefined();
    manifiesto = JSON.parse(leer(salida, 'es/ejemplo/manifest.json'));
  }, 120_000);

  it('intercala teoría y elementos en orden (REQ-02, REQ-03)', () => {
    expect(manifiesto.bloques.map((b) => b.tipo)).toEqual(['teoria', 'reto', 'teoria', 'ejercicio', 'teoria']);
    expect(manifiesto.bloques[1]).toMatchObject({ id: 'ejemplo-r1', modalidad: 'predecir' });
    expect(manifiesto.bloques[3]).toMatchObject({ id: 'ejemplo-e1', titulo: 'Arregla el movimiento' });
  });

  it('genera las cuatro variantes con el mismo número de bloques (REQ-03)', () => {
    expect(manifiesto.variantes.sort()).toEqual(['claro-ampliada', 'claro-normal', 'oscuro-ampliada', 'oscuro-normal']);
    for (const v of manifiesto.variantes) for (const n of [1, 2, 3]) expect(existsSync(join(salida, 'es/ejemplo', v, `b${n}.svg`))).toBe(true);
  });

  it('escribe el índice de capítulos del idioma (REQ-15)', () => {
    expect(JSON.parse(leer(salida, 'indice.json'))).toEqual({ idiomas: { es: [{ id: 'ejemplo', titulo: 'Ownership de prueba' }] } });
  });

  it('todos los glifos que usa una página existen en el conjunto compartido (REQ-03)', () => {
    for (const escala of ['normal', 'ampliada']) {
      const ids = new Set([...leer(salida, 'es/ejemplo', `glifos-${escala}.svg`).matchAll(/<symbol\b[^>]*\bid="([^"]+)"/g)].map((m) => m[1]));
      for (const tema of ['claro', 'oscuro']) {
        const usados = [...leer(salida, 'es/ejemplo', `${tema}-${escala}`, 'b1.svg').matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
        expect(usados.length).toBeGreaterThan(0);
        expect(usados.filter((id) => !ids.has(id))).toEqual([]);
      }
    }
  });

  it('cada bloque de teoría lleva su alternativa textual (RNF-03)', () => {
    const teoria = manifiesto.bloques.filter((b) => b.tipo === 'teoria');
    expect(teoria[0].alternativa).toContain('un único dueño');
    expect(teoria[1].alternativa).toContain('Préstamos');
    expect(teoria.every((b) => !b.alternativa.includes('data-bloque'))).toBe(true);
  });

  it('el código de la teoría cuelga de su bloque con su texto, para copiarlo y abrirlo (REQ-04)', () => {
    const [primero, , segundo] = manifiesto.bloques;
    expect(primero.codigos).toEqual([{ id: 'ejemplo-c1', ejecutable: true, codigo: expect.stringContaining('let s2 = s1;') }]);
    expect(segundo.codigos).toBeUndefined();
    expect(primero.codigos[0].codigo).toMatch(/^fn main\(\) \{/);
  });

  it('la nota del profe se queda dentro de la teoría (REQ-05)', () => {
    expect(manifiesto.bloques[0].alternativa).toContain('Nota del profe');
  });

  it('el tema oscuro cambia el fondo y el claro no (REQ-03)', () => {
    expect(leer(salida, 'es/ejemplo/oscuro-normal/b1.svg')).toContain('#0d1117');
    expect(leer(salida, 'es/ejemplo/claro-normal/b1.svg')).not.toContain('#0d1117');
  });

  it('rechaza identificadores repetidos entre capítulos del mismo idioma (REQ-07)', () => {
    const raiz = nuevaRaiz('raiz-repetida');
    for (const nombre of ['a', 'b']) {
      cpSync(resolve(ROOT, 'tests/curso/fixtures/es/capitulos/ejemplo'), join(raiz, 'es/capitulos', nombre), { recursive: true });
    }
    const hecho = construir({ raiz, salida: join(carpeta, 'salida-repetida') });
    expect(hecho.ok).toBe(false);
  }, 120_000);

  it('no deja un bloque vacío si un reto es lo último del capítulo (REQ-02)', () => {
    const raiz = nuevaRaiz('raiz-final');
    const dir = join(raiz, 'es/capitulos/final');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'capitulo.typ'), '#import "/comun/bloques.typ": *\n#show: base\n#capitulo("final", "Final")\nTexto.\n#reto("final-r1", "explicar", "¿Y ahora?")\n');
    const hecho = construir({ raiz, salida: join(carpeta, 'salida-final') });
    expect(hecho.ok).toBe(true);
    expect(hecho.value[0].bloques.map((b) => b.tipo)).toEqual(['teoria', 'reto']);
  }, 120_000);

  it('un ejercicio sin sus ficheros .rs es un error que dice cuál falta (REQ-12)', () => {
    const raiz = nuevaRaiz('raiz-sin-ficheros');
    const dir = join(raiz, 'es/capitulos/sin');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'capitulo.typ'), '#import "/comun/bloques.typ": *\n#show: base\n#capitulo("sin", "Sin")\nTexto.\n#ejercicio("sin-e1", "Falta todo")\n');
    const hecho = construir({ raiz, salida: join(carpeta, 'salida-sin') });
    expect(hecho.ok).toBe(false);
    expect(hecho.error).toContain('sin-e1');
    expect(hecho.error).toContain('inicial.rs');
  }, 120_000);
});

describe('adjuntarFicheros', () => {
  it('lee inicial, solución y tests del ejercicio, y los retos de arreglar también', () => {
    const cap = resolve(ROOT, 'tests/curso/fixtures/es/capitulos/ejemplo');
    const hecho = adjuntarFicheros([{ tipo: 'ejercicio', id: 'ejemplo-e1' }, { tipo: 'teoria' }, { tipo: 'reto', modalidad: 'predecir', id: 'x' }], cap);
    expect(hecho.ok).toBe(true);
    expect(hecho.value[0].inicial).toContain('fn longitud');
    expect(hecho.value[0].solucion).toContain('&str');
    expect(hecho.value[0].tests).toContain('#[test]');
    expect(hecho.value[2]).toEqual({ tipo: 'reto', modalidad: 'predecir', id: 'x' });
  });
});
