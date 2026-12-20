// =============================================================================
// dbv-rust-course — Tests de la comprobación de iconos
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// @spec RNF-01

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { deflateSync } from 'node:zlib';
import { afterAll, describe, expect, it } from 'vitest';
import { coloresDelPng, comprobarCarpeta } from '../../scripts/publicar/comprobar-iconos.mjs';

const carpeta = mkdtempSync(join(tmpdir(), 'iconos-'));
afterAll(() => rmSync(carpeta, { recursive: true, force: true }));

/** PNG RGBA de 8 bits, sin filtro, con los píxeles que dé `pixel(x, y)`. */
function png(ancho, alto, pixel) {
  const filas = [];
  for (let y = 0; y < alto; y += 1) {
    const fila = Buffer.alloc(1 + ancho * 4);
    for (let x = 0; x < ancho; x += 1) Buffer.from(pixel(x, y)).copy(fila, 1 + x * 4);
    filas.push(fila);
  }
  const trozo = (tipo, datos) => {
    const cabecera = Buffer.alloc(8);
    cabecera.writeUInt32BE(datos.length, 0);
    cabecera.write(tipo, 4, 'latin1');
    return Buffer.concat([cabecera, datos, Buffer.alloc(4)]); // el CRC no lo mira el comprobador
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(ancho, 0);
  ihdr.writeUInt32BE(alto, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), trozo('IHDR', ihdr), trozo('IDAT', deflateSync(Buffer.concat(filas))), trozo('IEND', Buffer.alloc(0))]);
}

describe('coloresDelPng', () => {
  it('cuenta los colores distintos', () => {
    expect(coloresDelPng(png(4, 4, () => [10, 20, 30, 255])).value.colores).toBe(1);
    expect(coloresDelPng(png(4, 4, (x) => (x < 2 ? [0, 0, 0, 255] : [255, 255, 255, 255]))).value).toEqual({ ancho: 4, alto: 4, colores: 2 });
  });

  it('no se traga lo que no es un PNG', () => {
    expect(coloresDelPng(Buffer.from('hola')).ok).toBe(false);
  });
});

describe('comprobarCarpeta', () => {
  it('señala el icono de un solo color y acepta el que tiene dibujo', () => {
    writeFileSync(join(carpeta, 'bueno.png'), png(8, 8, (x, y) => [x * 30, y * 30, 0, 255]));
    writeFileSync(join(carpeta, 'repuesto.png'), png(8, 8, () => [0, 120, 215, 255]));
    const { problemas, revisados } = comprobarCarpeta(carpeta);
    expect(revisados.length).toBe(1);
    expect(problemas).toEqual([expect.stringContaining('repuesto.png')]);
  });

  it('los iconos reales del proyecto no son de repuesto', () => {
    expect(comprobarCarpeta(resolve(process.cwd(), 'src-tauri/icons')).problemas).toEqual([]);
  });
});
