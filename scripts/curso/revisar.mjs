#!/usr/bin/env node
// =============================================================================
// dbv-rust-course — Revisión de capítulos: referencias cruzadas y reglas de estado (REQ-19)
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Uso: node scripts/curso/revisar.mjs [--raiz curso] [--fuentes docs/FUENTES-IA-RUST.md]
//
// Comprueba, para cada idioma:
//   1. Toda referencia «capítulo N» apunta a un capítulo que existe (por su `numero:`).
//   2. Un capítulo `revisado` o `publicado` en `curso/estado.json` lleva al menos una `#nota-profe`.
//   3. Mientras `docs/FUENTES-IA-RUST.md` tenga filas «por verificar», el capítulo de las fuentes no puede pasar de borrador.
// Que la revisión la haya hecho una persona no se puede comprobar con un script: el estado lo cambia el autor.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerEstados } from './construir.mjs';

const ok = (value) => ({ ok: true, value });
const err = (error) => ({ ok: false, error });

/** Capítulo cuyas cifras salen de `docs/FUENTES-IA-RUST.md`. */
export const CAPITULO_FUENTES = 'revisar-codigo-ia';

/** Números que aparecen tras «capítulo(s)» («capítulos 5 y 15» da 5 y 15). */
export function referencias(texto) {
  const salida = [];
  for (const m of texto.matchAll(/[Cc]ap[ií]tulos?\s+(\d+)(?:\s+(?:y|and)\s+(\d+))?/g)) {
    salida.push(Number(m[1]));
    if (m[2]) salida.push(Number(m[2]));
  }
  return salida;
}

/**
 * Cifras de un texto como lista ordenada, sin separadores de miles ni decimales («23,3» y «23.3» dan «233»),
 * para comprobar que una traducción conserva todos los números del original.
 */
export function cifras(texto) {
  return (texto.match(/\d[\d.,]*\d|\d/g) ?? []).map((c) => c.replace(/[.,]/g, '')).sort();
}

/** Diferencias entre las cifras de dos textos: `{ faltan, sobran }` (vacíos si coinciden). */
export function diferenciasCifras(origen, traduccion) {
  const cuenta = (lista) => lista.reduce((m, c) => m.set(c, (m.get(c) ?? 0) + 1), new Map());
  const a = cuenta(cifras(origen));
  const b = cuenta(cifras(traduccion));
  const resta = (x, y) => [...x].flatMap(([c, n]) => Array(Math.max(0, n - (y.get(c) ?? 0))).fill(c));
  return { faltan: resta(a, b), sobran: resta(b, a) };
}

/** @spec REQ-19 @spec REQ-21 */
export function revisar({ raiz, fuentes }) {
  const estados = leerEstados(raiz);
  const problemas = [];
  if (!estados.ok) problemas.push(estados.error);
  const idiomas = readdirSync(raiz, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== 'comun');
  const filasPorVerificar = existsSync(fuentes)
    ? readFileSync(fuentes, 'utf8').split('\n').filter((l) => l.startsWith('|') && /por verificar/i.test(l)).length
    : 0;
  const porIdioma = {};
  for (const idioma of idiomas) {
    const base = join(raiz, idioma.name, 'capitulos');
    const dirs = existsSync(base) ? readdirSync(base).sort() : [];
    const datos = dirs.map((dir) => {
      const texto = readFileSync(join(base, dir, 'capitulo.typ'), 'utf8');
      const id = /#capitulo\(\s*"([^"]+)"/.exec(texto)?.[1] ?? dir;
      const numero = /numero:\s*(\d+)/.exec(texto)?.[1];
      return { dir, id, numero: numero === undefined ? null : Number(numero), texto };
    });
    porIdioma[idioma.name] = new Map(datos.map((d) => [d.id, d]));
    const numeros = new Set(datos.map((d) => d.numero).filter((n) => n !== null));
    for (const d of datos) {
      for (const n of new Set(referencias(d.texto))) {
        if (!numeros.has(n)) problemas.push(`${idioma.name}/${d.dir}: referencia a «capítulo ${n}», que no existe`);
      }
      const estado = estados.ok ? (estados.value[d.id] ?? 'borrador') : 'borrador';
      if (estado !== 'borrador' && !d.texto.includes('#nota-profe')) {
        problemas.push(`${idioma.name}/${d.dir}: está «${estado}» pero no tiene ninguna #nota-profe`);
      }
      if (estado !== 'borrador' && d.id === CAPITULO_FUENTES && filasPorVerificar > 0) {
        problemas.push(`${idioma.name}/${d.dir}: está «${estado}» pero ${fuentes} tiene ${filasPorVerificar} fila(s) por verificar`);
      }
    }
  }
  // REQ-21: una traducción conserva todas las cifras del original (se compara con el español, idioma de origen).
  const origen = porIdioma.es;
  for (const [idioma, capitulos] of Object.entries(porIdioma)) {
    if (origen && idioma !== 'es') {
      for (const [id, d] of capitulos) {
        const original = origen.get(id);
        if (!original) problemas.push(`${idioma}/${d.dir}: el capítulo «${id}» no existe en español`);
        else {
          const { faltan, sobran } = diferenciasCifras(original.texto, d.texto);
          if (faltan.length || sobran.length) {
            problemas.push(`${idioma}/${d.dir}: las cifras no coinciden con el español (faltan: ${faltan.join(' ') || '—'}; sobran: ${sobran.join(' ') || '—'})`);
          }
        }
      }
    }
  }
  return problemas.length ? err(problemas.join('\n')) : ok(null);
}

function principal(argv) {
  const opcion = (nombre, defecto) => (argv.includes(nombre) ? argv[argv.indexOf(nombre) + 1] : defecto);
  const hecho = revisar({ raiz: resolve(opcion('--raiz', 'curso')), fuentes: resolve(opcion('--fuentes', 'docs/FUENTES-IA-RUST.md')) });
  console.log(hecho.ok ? 'revisar: referencias y estados correctos' : `revisar: problemas\n${hecho.error}`);
  return hecho.ok ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = principal(process.argv.slice(2));
