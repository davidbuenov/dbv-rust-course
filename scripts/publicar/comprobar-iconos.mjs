// =============================================================================
// dbv-rust-course — Comprobación de los iconos de la tienda
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Uso: node scripts/publicar/comprobar-iconos.mjs [carpeta]   (por defecto src-tauri/icons)
//
// MARKETPLACE_PUBLISHING.md §3: una herramienta de empaquetado puede dejar un icono de repuesto (un rectángulo de un
// solo color) sin avisar, y la tienda lo rechaza semanas después. Esta red de seguridad barata falla si algún PNG tiene
// un solo color. No sustituye a mirar cada icono con los ojos.
//
// Sin dependencias: decodifica PNG de 8 bits con `zlib`.
//
// @spec RNF-01

import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';

const FIRMA = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const CANALES = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

const ok = (value) => ({ ok: true, value });
const err = (error) => ({ ok: false, error });

/** Colores distintos de un PNG de 8 bits sin entrelazar: `ok({ancho, alto, colores})`. */
export function coloresDelPng(buffer) {
  let result = err('no es un PNG');
  if (buffer.length > 33 && buffer.subarray(0, 8).equals(FIRMA)) {
    const ancho = buffer.readUInt32BE(16);
    const alto = buffer.readUInt32BE(20);
    const profundidad = buffer[24];
    const tipo = buffer[25];
    const entrelazado = buffer[28];
    const canales = CANALES[tipo];
    if (profundidad !== 8 || !canales || entrelazado !== 0) result = err(`PNG no soportado (profundidad ${profundidad}, tipo ${tipo}, entrelazado ${entrelazado})`);
    else {
      const trozos = [];
      for (let i = 8; i < buffer.length; ) {
        const largo = buffer.readUInt32BE(i);
        if (buffer.toString('latin1', i + 4, i + 8) === 'IDAT') trozos.push(buffer.subarray(i + 8, i + 8 + largo));
        i += 12 + largo;
      }
      const datos = inflateSync(Buffer.concat(trozos));
      const fila = ancho * canales;
      const actual = Buffer.alloc(fila);
      const previa = Buffer.alloc(fila);
      const colores = new Set();
      for (let y = 0; y < alto; y += 1) {
        const filtro = datos[y * (fila + 1)];
        const crudo = datos.subarray(y * (fila + 1) + 1, (y + 1) * (fila + 1));
        for (let x = 0; x < fila; x += 1) {
          const a = x >= canales ? actual[x - canales] : 0;
          const b = previa[x];
          const c = x >= canales ? previa[x - canales] : 0;
          let pred = 0;
          if (filtro === 1) pred = a;
          else if (filtro === 2) pred = b;
          else if (filtro === 3) pred = (a + b) >> 1;
          else if (filtro === 4) {
            const p = a + b - c;
            const pa = Math.abs(p - a);
            const pb = Math.abs(p - b);
            const pc = Math.abs(p - c);
            pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
          }
          actual[x] = (crudo[x] + pred) & 0xff;
        }
        for (let x = 0; x < ancho; x += 1) colores.add(actual.subarray(x * canales, (x + 1) * canales).toString('hex'));
        actual.copy(previa);
      }
      result = ok({ ancho, alto, colores: colores.size });
    }
  }
  return result;
}

/** Revisa todos los PNG de una carpeta: devuelve los que son de un solo color o no se pueden leer. */
export function comprobarCarpeta(carpeta) {
  const problemas = [];
  const revisados = [];
  for (const nombre of readdirSync(carpeta).filter((n) => n.toLowerCase().endsWith('.png')).sort()) {
    const r = coloresDelPng(readFileSync(join(carpeta, nombre)));
    if (!r.ok) problemas.push(`${nombre}: ${r.error}`);
    else if (r.value.colores < 2) problemas.push(`${nombre}: ${r.value.ancho}×${r.value.alto} de un solo color (¿icono de repuesto?)`);
    else revisados.push(`${nombre} ${r.value.ancho}×${r.value.alto}, ${r.value.colores} colores`);
  }
  return { problemas, revisados };
}

function principal(argv) {
  const carpeta = resolve(argv[0] ?? 'src-tauri/icons');
  const { problemas, revisados } = comprobarCarpeta(carpeta);
  revisados.forEach((l) => console.log(`  ok  ${l}`));
  problemas.forEach((l) => console.error(`  FALLA ${l}`));
  console.log(problemas.length ? `\n${problemas.length} problema(s): abre cada icono antes de enviar a la tienda` : `\n${revisados.length} iconos con más de un color. Mira cada uno con los ojos antes de enviar.`);
  return problemas.length ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = principal(process.argv.slice(2));
