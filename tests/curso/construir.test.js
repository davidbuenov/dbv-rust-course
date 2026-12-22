// =============================================================================
// dbv-rust-course — Tests de la construcción del contenido del curso
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Compila de verdad un capítulo de prueba con Typst; sin Typst 0.15 instalado se omiten (el CI lo instala).
//
// @spec REQ-02, REQ-03, REQ-05, REQ-07, REQ-38, REQ-40, RNF-03

import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { comprobarTerminos, escribirGlosarios, escribirIndicesErrores, indiceErrores, escribirIndice, leerEstados, leerTraducciones, adjuntarFicheros, agruparDiagramas, comprobarIdsComunes, ensamblar, construir, resolverBinario, documentoGlifos, paginaVacia, separarGlifos, trocearAlternativa } from '../../scripts/curso/construir.mjs';

const ROOT = process.cwd();
const hayTypst = /^typst 0\.15\./.test(spawnSync(resolverBinario('typst'), ['--version'], { encoding: 'utf8' }).stdout ?? '');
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
    expect(manifiesto.bloques.map((b) => b.tipo)).toEqual(['teoria', 'reto', 'teoria', 'ejercicio', 'teoria', 'diagrama', 'teoria', 'comparacion', 'teoria']);
    expect(manifiesto.bloques[1]).toMatchObject({ id: 'ejemplo-r1', modalidad: 'predecir' });
    expect(manifiesto.bloques[3]).toMatchObject({ id: 'ejemplo-e1', titulo: 'Arregla el movimiento' });
  });

  it('genera las cuatro variantes con el mismo número de bloques (REQ-03)', () => {
    expect(manifiesto.variantes.sort()).toEqual(['claro-ampliada', 'claro-normal', 'oscuro-ampliada', 'oscuro-normal']);
    for (const v of manifiesto.variantes) for (const n of [1, 2, 3, 4, 5, 6]) expect(existsSync(join(salida, 'es/ejemplo', v, `b${n}.svg`))).toBe(true);
  });

  it('escribe el índice de capítulos del idioma (REQ-15)', () => {
    expect(JSON.parse(leer(salida, 'indice.json'))).toEqual({ idiomas: { es: [{ id: 'ejemplo', titulo: 'Ownership de prueba', estado: 'borrador', retos: 2 }] } });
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

  it('el tema oscuro cambia los colores del texto y la página no lleva fondo propio (REQ-03)', () => {
    expect(leer(salida, 'es/ejemplo/oscuro-normal/b1.svg')).toContain('#e6edf3');
    expect(leer(salida, 'es/ejemplo/claro-normal/b1.svg')).not.toContain('#e6edf3');
    expect(leer(salida, 'es/ejemplo/oscuro-normal/b1.svg')).not.toContain('#0d1117');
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

  it('la comparación lleva Rust, los lenguajes en el orden de las pestañas y la trampa (REQ-38)', () => {
    const k = manifiesto.bloques.find((b) => b.tipo === 'comparacion');
    expect(k).toMatchObject({ id: 'ejemplo-k1', titulo: 'Asignar una colección', rust: { compila: false } });
    expect(k.rust.codigo).toContain('let w = v;');
    expect(k.lenguajes.map((l) => l.lenguaje)).toEqual(['python', 'javascript']);
    expect(k.lenguajes[0]).toEqual({ lenguaje: 'python', codigo: 'v = [1, 2, 3]\nw = v\nw.append(4)\nprint(v)', salida: '[1, 2, 3, 4]\n' });
    expect(k.trampa).toMatch(/en Rust, `v` ya no vale/);
  });

  it('el diálogo se lee en la alternativa textual con el nombre de quien habla (REQ-40)', () => {
    const teoria = manifiesto.bloques.filter((b) => b.tipo === 'teoria').map((b) => b.alternativa).join('\n');
    expect(teoria).toMatch(/Baby Rust:[\s\S]*En Python yo hacía/);
    expect(teoria).toMatch(/Profesor Rust:[\s\S]*dos nombres para la misma lista/);
    expect(teoria).not.toMatch(/<img/);
  });

  it('una comparación sin salida esperada o sin trampa no se construye y dice qué falta (REQ-38)', () => {
    for (const [nombre, llamada, falta] of [
      ['sin-salida', '#comparacion("s-k1", "T", ```rust\nfn main() {}\n```, trampa: "x", python: (```python\nprint(1)\n```,))', 'salida esperada'],
      ['sin-trampa', '#comparacion("s-k1", "T", ```rust\nfn main() {}\n```, python: (```python\nprint(1)\n```, "1\\n"))', 'trampa'],
      ['gesto', '#dialogo(("baby", "bostezo", [Hola]))', 'bostezo'],
    ]) {
      const raiz = nuevaRaiz(`raiz-${nombre}`);
      const dir = join(raiz, 'es/capitulos/s');
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'capitulo.typ'), `#import "/comun/bloques.typ": *\n#show: base\n#capitulo("s", "S")\nTexto.\n${llamada}\n`);
      const hecho = construir({ raiz, salida: join(carpeta, `salida-${nombre}`) });
      expect(hecho.ok, nombre).toBe(false);
      expect(hecho.error, nombre).toContain(falta);
    }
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

describe('atribución (REQ-06)', () => {
  it.runIf(hayTypst)('citar una fuente que no está en la lista rompe la compilación', () => {
    const raiz = nuevaRaiz('raiz-fuente');
    const dir = join(raiz, 'es/capitulos/f');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'capitulo.typ'), '#import "/comun/bloques.typ": *\n#show: base\n#capitulo("f", "F")\n#atribucion("inventada", "algo")\n');
    expect(construir({ raiz, salida: join(carpeta, 'salida-f') }).ok).toBe(false);
  }, 120_000);
});

describe('idiomas (REQ-07)', () => {
  const cap = (idioma, ids) => ({ idioma, id: 'c', bloques: [{ tipo: 'teoria' }, ...ids.map((id) => ({ tipo: 'reto', id }))] });

  it('acepta los mismos identificadores aunque cambie el orden y rechaza los que faltan o sobran', () => {
    expect(comprobarIdsComunes([cap('es', ['a', 'b']), cap('en', ['b', 'a'])]).ok).toBe(true);
    const mal = comprobarIdsComunes([cap('es', ['a', 'b']), cap('en', ['a', 'z'])]);
    expect(mal.ok).toBe(false);
    expect(mal.error).toContain('faltan en en: b');
    expect(mal.error).toContain('sobran en en: z');
  });

  it('un capítulo que solo está en un idioma no se compara con nada', () => {
    expect(comprobarIdsComunes([cap('es', ['a']), { ...cap('en', ['x']), id: 'otro' }]).ok).toBe(true);
  });

  it.runIf(hayTypst)('el capítulo de prueba en inglés se construye sin tocar código y comparte los identificadores', () => {
    const salida = join(carpeta, 'salida-idiomas');
    const raiz = nuevaRaiz('raiz-idiomas');
    cpSync(resolve(ROOT, 'tests/curso/fixtures/es'), join(raiz, 'es'), { recursive: true });
    cpSync(resolve(ROOT, 'tests/curso/fixtures/en'), join(raiz, 'en'), { recursive: true });
    const hecho = construir({ raiz, salida });
    expect(hecho.ok, hecho.error).toBe(true);
    const indice = JSON.parse(leer(salida, 'indice.json'));
    expect(indice.idiomas.en).toEqual([{ id: 'ejemplo', titulo: 'Ownership (test chapter)', estado: 'borrador', retos: 2 }]);
    const ids = (idioma) => JSON.parse(leer(salida, idioma, 'ejemplo/manifest.json')).bloques.map((b) => b.id).filter(Boolean);
    expect(ids('en')).toEqual(ids('es'));
  }, 180_000);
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

describe('diagramas y orden de bloques (REQ-08)', () => {
  it('agrupa los pasos consecutivos de un mismo diagrama', () => {
    const r = agruparDiagramas([
      { tipo: 'teoria', pagina: 1 },
      { tipo: 'paso', pagina: 2, id: 'd1', titulo: 'T', leyenda: 'uno' },
      { tipo: 'paso', pagina: 3, id: 'd1', titulo: 'T', leyenda: 'dos' },
      { tipo: 'paso', pagina: 4, id: 'd2', titulo: 'U', leyenda: 'otro' },
    ]);
    expect(r.map((b) => b.tipo)).toEqual(['teoria', 'diagrama', 'diagrama']);
    expect(r[1].pasos).toEqual([{ pagina: 2, leyenda: 'uno' }, { pagina: 3, leyenda: 'dos' }]);
  });

  it('un widget va delante de la página en que queda y los pasos no son teoría', () => {
    const SVG_CON_TEXTO = '<svg><use xlink:href="#g"/></svg>';
    const elementos = [
      { valor: { clase: 'capitulo', id: 'c', titulo: 'C' }, pagina: 1 },
      { valor: { clase: 'reto', id: 'r1', tipo: 'explicar', enunciado: 'x', pistas: [] }, pagina: 2 },
      { valor: { clase: 'paso', id: 'd', titulo: 'D', n: 1, total: 1, leyenda: 'uno' }, pagina: 3 },
    ];
    const r = ensamblar(elementos, [SVG_CON_TEXTO, SVG_CON_TEXTO, SVG_CON_TEXTO], ['a', 'b', 'c']);
    expect(r.value.bloques.map((b) => b.tipo)).toEqual(['teoria', 'reto', 'teoria', 'diagrama']);
  });

  it.runIf(hayTypst)('compila un diagrama con un SVG por paso y su leyenda en el manifiesto', () => {
    const raiz = nuevaRaiz('raiz-diagrama');
    const dir = join(raiz, 'es/capitulos/dia');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'capitulo.typ'), '#import "/comun/bloques.typ": *\n#show: base\n#capitulo("dia", "Dia")\nAntes.\n#diagrama("dia-d1", "Mover", ((leyenda: "uno", stack: (("s1", "ptr"),), heap: (("0x1", "hola"),)), (leyenda: "dos", stack: (("s2", "ptr", "nuevo"),))))\nDespués.\n');
    const hecho = construir({ raiz, salida: join(carpeta, 'salida-dia') });
    expect(hecho.ok).toBe(true);
    const bloques = hecho.value[0].bloques;
    expect(bloques.map((b) => b.tipo)).toEqual(['teoria', 'diagrama', 'teoria']);
    expect(bloques[1].pasos.map((p) => p.leyenda)).toEqual(['uno', 'dos']);
    for (const paso of bloques[1].pasos) expect(leer(carpeta, 'salida-dia/es/dia/claro-normal', `b${paso.pagina}.svg`)).toContain('<use');
  }, 120_000);
});

describe('estado de los capítulos (REQ-19)', () => {
  const caps = [{ idioma: 'es', id: 'a', titulo: 'A' }, { idioma: 'es', id: 'b', titulo: 'B' }, { idioma: 'es', id: 'c', titulo: 'C' }];
  const indice = (opciones) => {
    const salida = mkdtempSync(join(tmpdir(), 'idx-'));
    escribirIndice(salida, caps, opciones);
    const datos = JSON.parse(readFileSync(join(salida, 'indice.json'), 'utf8'));
    rmSync(salida, { recursive: true, force: true });
    return datos.idiomas.es;
  };

  it('sin estado declarado todo es borrador y la versión de desarrollo lo muestra', () => {
    expect(indice({}).map((c) => c.estado)).toEqual(['borrador', 'borrador', 'borrador']);
  });

  it('la versión de publicación no incluye los borradores', () => {
    const estados = { a: 'publicado', b: 'borrador', c: 'revisado' };
    expect(indice({ estados, publicacion: true }).map((c) => c.id)).toEqual(['a', 'c']);
    expect(indice({ estados }).map((c) => c.id)).toEqual(['a', 'b', 'c']);
  });

  it('el índice lleva la marca de traducción solo de los idiomas traducidos (REQ-21)', () => {
    const salida = mkdtempSync(join(tmpdir(), 'idx-'));
    escribirIndice(salida, [{ idioma: 'es', id: 'a', titulo: 'A' }, { idioma: 'en', id: 'a', titulo: 'A' }], { traducciones: { en: { a: 'traducido-por-ia' } } });
    const datos = JSON.parse(readFileSync(join(salida, 'indice.json'), 'utf8'));
    rmSync(salida, { recursive: true, force: true });
    expect(datos.idiomas.es[0].traduccion).toBeUndefined();
    expect(datos.idiomas.en[0].traduccion).toBe('traducido-por-ia');
  });

  it('leerTraducciones lee traduccion.json y rechaza una marca inventada (REQ-21)', () => {
    const raiz = mkdtempSync(join(tmpdir(), 'tra-'));
    mkdirSync(join(raiz, 'en'));
    mkdirSync(join(raiz, 'es'));
    writeFileSync(join(raiz, 'en', 'traduccion.json'), JSON.stringify({ a: 'traducido-por-ia' }));
    expect(leerTraducciones(raiz)).toEqual({ ok: true, value: { en: { a: 'traducido-por-ia' } } });
    writeFileSync(join(raiz, 'en', 'traduccion.json'), JSON.stringify({ a: 'perfecto' }));
    expect(leerTraducciones(raiz).ok).toBe(false);
    rmSync(raiz, { recursive: true, force: true });
  });

  it('leerEstados rechaza un estado inventado y un JSON roto', () => {
    const raiz = mkdtempSync(join(tmpdir(), 'est-'));
    writeFileSync(join(raiz, 'estado.json'), '{"a":"terminado"}');
    expect(leerEstados(raiz).ok).toBe(false);
    writeFileSync(join(raiz, 'estado.json'), '{');
    expect(leerEstados(raiz).ok).toBe(false);
    writeFileSync(join(raiz, 'estado.json'), '{"a":"revisado"}');
    expect(leerEstados(raiz)).toEqual({ ok: true, value: { a: 'revisado' } });
    rmSync(raiz, { recursive: true, force: true });
  });
});

describe('glosario (REQ-20)', () => {
  const t = (id, nombre, capitulo) => ({ id, nombre, definicion: 'd', capitulo, alias: [] });
  const caps = [
    { idioma: 'es', id: 'glosario', titulo: 'Glosario', bloques: [], terminos: [t('b', 'Zeta', 'uno'), t('a', 'Ántes', 'uno')] },
    { idioma: 'es', id: 'uno', titulo: 'Uno', bloques: [] },
  ];

  it('escribe un glosario por idioma, ordenado por nombre y con el título del capítulo enlazado', () => {
    const salida = mkdtempSync(join(tmpdir(), 'glo-'));
    escribirGlosarios(salida, caps);
    const { terminos } = JSON.parse(readFileSync(join(salida, 'es', 'glosario.json'), 'utf8'));
    rmSync(salida, { recursive: true, force: true });
    expect(terminos.map((x) => x.nombre)).toEqual(['Ántes', 'Zeta']);
    expect(terminos[0].capituloTitulo).toBe('Uno');
  });

  it('rechaza un término que enlaza a un capítulo inexistente', () => {
    expect(comprobarTerminos(caps).ok).toBe(true);
    const malo = [{ ...caps[0], terminos: [t('x', 'X', 'no-existe')] }, caps[1]];
    const r = comprobarTerminos(malo);
    expect(r.ok).toBe(false);
    expect(r.error).toContain('no-existe');
  });

  it('los identificadores de términos cuentan para la comprobación entre idiomas', () => {
    const en = { ...caps[0], idioma: 'en', terminos: [t('b', 'Zeta', 'uno')] };
    expect(comprobarIdsComunes([caps[0], en]).ok).toBe(false);
  });
});

describe('resolverBinario', () => {
  const conPrograma = () => {
    const dir = mkdtempSync(join(carpeta, 'bin-'));
    writeFileSync(join(dir, 'typst.exe'), '');
    return dir;
  };

  it('fuera de Windows, o con una ruta, devuelve el nombre tal cual', () => {
    expect(resolverBinario('typst', { plataforma: 'linux', entorno: { PATH: conPrograma() } })).toBe('typst');
    expect(resolverBinario('C:\\bin\\typst', { plataforma: 'win32', entorno: {} })).toBe('C:\\bin\\typst');
  });

  it('en Windows busca en el PATH con PATHEXT, sin distinguir mayúsculas en las claves', () => {
    const dir = conPrograma();
    const entorno = { Path: `${join(carpeta, 'no-existe')};${dir}`, PathExt: '.COM;.EXE' };
    expect(resolverBinario('typst', { plataforma: 'win32', entorno }).toLowerCase()).toBe(realpathSync(join(dir, 'typst.exe')).toLowerCase());
    expect(resolverBinario('otro', { plataforma: 'win32', entorno })).toBe('otro');
  });

  it('sigue el enlace simbólico hasta el ejecutable real (winget lo instala así)', ({ skip }) => {
    const real = conPrograma();
    const enlaces = mkdtempSync(join(carpeta, 'links-'));
    try { symlinkSync(join(real, 'typst.exe'), join(enlaces, 'typst.exe'), 'file'); } catch { skip(); }
    const resuelto = resolverBinario('typst', { plataforma: 'win32', entorno: { PATH: enlaces } });
    expect(resuelto).toBe(realpathSync(join(real, 'typst.exe')));
  });
});

describe('índice de errores (REQ-32)', () => {
  const caps = [
    { idioma: 'es', id: 'ownership', titulo: 'Ownership', bloques: [
      { tipo: 'teoria', alternativa: '<p>El error E0382 aparece al usar un valor movido.</p>' },
      { tipo: 'reto', id: 'ow-r1', enunciado: '¿Qué error da? (E0382 o E0499)', codigo: 'fn main() {}' },
      { tipo: 'reto', id: 'ow-r2', enunciado: 'Sin códigos', codigo: 'let e = 10;' },
    ] },
    { idioma: 'es', id: 'refs', titulo: 'Referencias', bloques: [{ tipo: 'ejercicio', id: 're-e1', titulo: 'Arregla el E0499' }] },
    { idioma: 'en', id: 'ownership', titulo: 'Ownership', bloques: [{ tipo: 'teoria', alternativa: '<p>E0382</p>' }] },
  ];

  it('lista por código los capítulos que lo citan, si lo cita la teoría y qué retos', () => {
    expect(indiceErrores(caps.filter((c) => c.idioma === 'es'))).toEqual({
      E0382: [{ capitulo: 'ownership', titulo: 'Ownership', teoria: true, retos: ['ow-r1'] }],
      E0499: [
        { capitulo: 'ownership', titulo: 'Ownership', teoria: false, retos: ['ow-r1'] },
        { capitulo: 'refs', titulo: 'Referencias', teoria: false, retos: ['re-e1'] },
      ],
    });
  });

  it('escribe un índice por idioma', () => {
    const salida = mkdtempSync(join(tmpdir(), 'err-'));
    escribirIndicesErrores(salida, caps);
    const es = JSON.parse(readFileSync(join(salida, 'es', 'indice-errores.json'), 'utf8'));
    const en = JSON.parse(readFileSync(join(salida, 'en', 'indice-errores.json'), 'utf8'));
    rmSync(salida, { recursive: true, force: true });
    expect(Object.keys(es.errores)).toEqual(['E0382', 'E0499']);
    expect(Object.keys(en.errores)).toEqual(['E0382']);
  });
});
