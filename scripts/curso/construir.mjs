#!/usr/bin/env node
// =============================================================================
// dbv-rust-course — Construcción del contenido del curso (Typst → SVG + manifiesto)
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Uso: node scripts/curso/construir.mjs [--raiz curso] [--salida src/curso] [--typst typst]
//
// Entrada:  <raiz>/comun/*.typ y <raiz>/<idioma>/capitulos/<capitulo>/capitulo.typ
// Salida:   <salida>/indice.json                            (capítulos de cada idioma, en orden)
//           <salida>/<idioma>/<capitulo>/manifest.json
//           <salida>/<idioma>/<capitulo>/<tema>-<escala>/b<N>.svg  (sin glifos)
//           <salida>/<idioma>/<capitulo>/glifos-<escala>.svg       (glifos compartidos)
//
// Cada reto o ejercicio corta la página: con N elementos salen N+1 bloques de teoría. La alternativa
// textual (los SVG solo tienen trazados) sale de exportar la misma fuente a HTML con una marca por elemento.
// Typst se fija en 0.15.x: la exportación HTML todavía es experimental.
//
// @spec REQ-02, REQ-03, REQ-04, REQ-07, RNF-03

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const TEMAS = ['claro', 'oscuro'];
export const ESCALAS = ['normal', 'ampliada'];
export const VERSION_TYPST = /^typst 0\.15\./;

const ok = (value) => ({ ok: true, value });
const err = (error) => ({ ok: false, error });

/** Ejecuta Typst sin shell y devuelve su salida estándar. */
export function typst(bin, args) {
  const run = spawnSync(bin, args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  let result = ok(run.stdout);
  if (run.error) result = err(`no se pudo ejecutar «${bin}»: ${run.error.message}`);
  else if (run.status !== 0) result = err(`typst ${args[0]} falló:\n${run.stderr}`);
  return result;
}

/** Comprueba que la versión de Typst es la fijada para el curso. */
export function comprobarVersion(bin) {
  const version = typst(bin, ['--version']);
  let result = version;
  if (version.ok && !VERSION_TYPST.test(version.value)) {
    result = err(`se necesita Typst 0.15.x y hay «${version.value.trim()}»`);
  }
  return result;
}

/** Elementos del capítulo (`#capitulo`, `#reto`, `#ejercicio`) con la página en que quedan. */
export function leerElementos(bin, raiz, entrada) {
  const consulta = 'query(<bloque>).map(it => (valor: it.value, pagina: it.location().page()))';
  const salida = typst(bin, ['eval', consulta, '--in', entrada, '--root', raiz]);
  let result = salida;
  if (salida.ok) result = ok(JSON.parse(salida.value));
  return result;
}

/** Compila una variante a SVG (una página por bloque) y devuelve los textos. */
export function compilarSvg(bin, raiz, entrada, tema, escala) {
  const carpeta = mkdtempSync(join(tmpdir(), 'curso-svg-'));
  const salida = typst(bin, [
    'compile', entrada, join(carpeta, 'p{p}.svg'), '--root', raiz, '--ignore-system-fonts',
    '--input', `tema=${tema}`, '--input', `escala=${escala}`,
  ]);
  let result = salida;
  if (salida.ok) {
    const ficheros = readdirSync(carpeta).sort((a, b) => Number(a.slice(1, -4)) - Number(b.slice(1, -4)));
    result = ok(ficheros.map((nombre) => readFileSync(join(carpeta, nombre), 'utf8')));
  }
  rmSync(carpeta, { recursive: true, force: true });
  return result;
}

const SIMBOLO = /<symbol\b[^>]*\bid="([^"]+)"[\s\S]*?<\/symbol>/g;

/** Saca los glifos de cada página a un conjunto común (los identificadores son hashes del glifo). */
export function separarGlifos(paginas) {
  const glifos = new Map();
  const sinGlifos = paginas.map((svg) => {
    for (const m of svg.matchAll(SIMBOLO)) glifos.set(m[1], m[0]);
    return svg.replace(/<defs>\s*<\/defs>|<defs>(?:\s*<symbol\b[\s\S]*?<\/symbol>)*\s*<\/defs>/g, '');
  });
  return { paginas: sinGlifos, glifos };
}

/** Documento SVG con los glifos de un capítulo, para incrustarlo una sola vez en la página. */
export function documentoGlifos(glifos) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" style="position:absolute"><defs>${[...glifos.values()].join('')}</defs></svg>`;
}

/** Una página sin glifos ni formas es un bloque vacío (pasa si un reto es lo último del capítulo). */
export const paginaVacia = (svg) => !/<use\b/.test(svg);

/** Parte el HTML de la exportación por las marcas `<hr data-bloque>` y devuelve un texto por tramo. */
export function trocearAlternativa(html) {
  const cuerpo = /<body>([\s\S]*)<\/body>/.exec(html);
  const texto = cuerpo ? cuerpo[1] : html;
  return texto.split(/<hr data-bloque="[^"]*">/).map((tramo) => tramo.trim());
}

/** Ordena el capítulo en bloques: teoría, elemento, teoría, elemento… */
export function ensamblar(elementos, paginas, alternativas) {
  const datos = elementos.filter((e) => !['capitulo', 'codigo'].includes(e.valor.clase));
  const codigos = elementos.filter((e) => e.valor.clase === 'codigo');
  const cabecera = elementos.find((e) => e.valor.clase === 'capitulo');
  let result = err('el capítulo no declara #capitulo(id, titulo)');
  if (cabecera) {
    const bloques = [];
    paginas.forEach((pagina, indice) => {
      if (!paginaVacia(pagina)) {
        const suyos = codigos.filter((c) => c.pagina === indice + 1).map((c) => ({ id: c.valor.id, ejecutable: c.valor.ejecutable, codigo: c.valor.codigo }));
        bloques.push({ tipo: 'teoria', pagina: indice + 1, alternativa: alternativas[indice] ?? '', ...(suyos.length ? { codigos: suyos } : {}) });
      }
      const elemento = datos[indice];
      if (elemento) {
        const { clase, tipo, ...resto } = elemento.valor;
        const sinNulos = Object.fromEntries(Object.entries(resto).filter(([, v]) => v !== null && !(Array.isArray(v) && v.length === 0)));
        bloques.push({ tipo: clase, ...(tipo ? { modalidad: tipo } : {}), ...sinNulos });
      }
    });
    result = ok({ id: cabecera.valor.id, titulo: cabecera.valor.titulo, bloques });
  }
  return result;
}

/** Los ejercicios y los retos de «arreglar» llevan sus ficheros `.rs` en `ejercicios/<id>/` (REQ-12). */
export const FICHEROS_EJERCICIO = ['inicial', 'solucion', 'tests'];

/**
 * Añade `inicial`, `solucion` y `tests` a cada ejercicio (y reto «arreglar») leyéndolos de la carpeta del capítulo.
 * @spec REQ-12
 */
export function adjuntarFicheros(bloques, carpetaCapitulo) {
  let result = null;
  const conFicheros = bloques.map((bloque) => {
    let salida = bloque;
    if (!result && (bloque.tipo === 'ejercicio' || (bloque.tipo === 'reto' && bloque.modalidad === 'arreglar'))) {
      const carpeta = join(carpetaCapitulo, 'ejercicios', bloque.id);
      const ficheros = {};
      for (const nombre of FICHEROS_EJERCICIO) {
        const ruta = join(carpeta, `${nombre}.rs`);
        if (existsSync(ruta)) ficheros[nombre] = readFileSync(ruta, 'utf8');
        else result = result ?? err(`«${bloque.id}»: falta ${ruta}`);
      }
      salida = { ...bloque, ...ficheros };
    }
    return salida;
  });
  return result ?? ok(conFicheros);
}

/** Construye un capítulo en todas sus variantes. */
export function construirCapitulo({ bin, raiz, idioma, carpetaCapitulo, salida }) {
  const entrada = join(carpetaCapitulo, 'capitulo.typ');
  const elementos = leerElementos(bin, raiz, entrada);
  let result = elementos;
  if (elementos.ok) {
    const html = typst(bin, ['compile', entrada, '-', '--root', raiz, '--features', 'html', '--format', 'html']);
    if (!html.ok) result = html;
    else {
      const variantes = {};
      let fallo = null;
      let manifiesto = null;
      const destino = join(salida, idioma, elementos.value.find((e) => e.valor.clase === 'capitulo')?.valor.id ?? 'sin-id');
      for (const escala of ESCALAS) {
        const glifosEscala = new Map();
        for (const tema of TEMAS) {
          const svg = compilarSvg(bin, raiz, entrada, tema, escala);
          if (!svg.ok) { fallo = svg; break; }
          const { paginas, glifos } = separarGlifos(svg.value);
          glifos.forEach((v, k) => glifosEscala.set(k, v));
          const carpeta = join(destino, `${tema}-${escala}`);
          mkdirSync(carpeta, { recursive: true });
          paginas.forEach((p, i) => writeFileSync(join(carpeta, `b${i + 1}.svg`), p));
          variantes[`${tema}-${escala}`] = paginas.length;
          if (!manifiesto) manifiesto = paginas;
        }
        if (fallo) break;
        writeFileSync(join(destino, `glifos-${escala}.svg`), documentoGlifos(glifosEscala));
      }
      const alternativas = trocearAlternativa(html.value);
      let ensamblado = fallo ?? ensamblar(elementos.value, manifiesto, alternativas);
      if (ensamblado.ok) {
        const conFicheros = adjuntarFicheros(ensamblado.value.bloques, carpetaCapitulo);
        ensamblado = conFicheros.ok ? ok({ ...ensamblado.value, bloques: conFicheros.value }) : conFicheros;
      }
      result = ensamblado;
      if (ensamblado.ok) {
        const completo = { idioma, ...ensamblado.value, variantes: Object.keys(variantes) };
        writeFileSync(join(destino, 'manifest.json'), `${JSON.stringify(completo, null, 2)}\n`);
        result = ok(completo);
      }
    }
  }
  return result;
}

/** Construye todos los capítulos de todos los idiomas y comprueba que los identificadores no se repiten. */
export function construir({ raiz, salida, bin = 'typst' }) {
  const version = comprobarVersion(bin);
  let result = version;
  if (version.ok && !existsSync(raiz)) result = err(`no existe la carpeta del curso: ${raiz}`);
  else if (version.ok) {
    const idiomas = readdirSync(raiz, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== 'comun');
    const capitulos = [];
    const vistos = new Set();
    let fallo = null;
    for (const idioma of idiomas) {
      const base = join(raiz, idioma.name, 'capitulos');
      const nombres = existsSync(base) ? readdirSync(base).sort() : [];
      for (const nombre of nombres) {
        const hecho = construirCapitulo({ bin, raiz, idioma: idioma.name, carpetaCapitulo: join(base, nombre), salida });
        if (!hecho.ok) { fallo = err(`${idioma.name}/${nombre}: ${hecho.error}`); break; }
        const ids = hecho.value.bloques.flatMap((b) => [b.id, ...(b.codigos ?? []).map((c) => c.id)]).filter(Boolean).map((id) => `${idioma.name}/${id}`);
        const repetidos = ids.filter((k, i) => vistos.has(k) || ids.indexOf(k) !== i);
        if (repetidos.length) { fallo = err(`identificadores repetidos: ${repetidos.join(', ')}`); break; }
        ids.forEach((k) => vistos.add(k));
        capitulos.push(hecho.value);
      }
      if (fallo) break;
    }
    result = fallo ?? ok(capitulos);
    if (result.ok) escribirIndice(salida, capitulos);
  }
  return result;
}

/** `indice.json`: los capítulos de cada idioma, en orden, para el menú de la app. */
export function escribirIndice(salida, capitulos) {
  const idiomas = {};
  for (const c of capitulos) (idiomas[c.idioma] ??= []).push({ id: c.id, titulo: c.titulo });
  mkdirSync(salida, { recursive: true });
  writeFileSync(join(salida, 'indice.json'), `${JSON.stringify({ idiomas }, null, 2)}\n`);
}

function principal(argv) {
  const opcion = (nombre, defecto) => (argv.includes(nombre) ? argv[argv.indexOf(nombre) + 1] : defecto);
  const raiz = resolve(opcion('--raiz', 'curso'));
  const salida = resolve(opcion('--salida', 'src/curso'));
  const hecho = construir({ raiz, salida, bin: opcion('--typst', 'typst') });
  if (hecho.ok) console.log(`curso: ${hecho.value.length} capítulo(s) construidos en ${salida}`);
  else console.error(`curso: ${hecho.error}`);
  return hecho.ok ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = principal(process.argv.slice(2));
