// =============================================================================
// dbv-rust-course — Tests del logo (Baby Rust) y de los créditos de los personajes
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// @spec REQ-41, RNF-06

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const leer = (ruta) => readFileSync(resolve(ROOT, ruta), 'utf8');
/** Ancho y alto de un PNG (cabecera IHDR). */
const tamano = (ruta) => {
  const b = readFileSync(resolve(ROOT, ruta));
  expect(b.subarray(1, 4).toString('latin1'), ruta).toBe('PNG');
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};

describe('Baby Rust como logo (REQ-41)', () => {
  it('los iconos salen de los renders de Baby Rust a 1024 px', () => {
    expect(tamano('src-tauri/icons/fuente/baby-cara.png')).toEqual([1024, 1024]);
    expect(tamano('src-tauri/icons/fuente/baby-cuerpo.png')).toEqual([1024, 1024]);
  });

  it('cada icono tiene el tamaño que dice su nombre (también los mosaicos de la Microsoft Store)', () => {
    for (const nombre of readdirSync(resolve(ROOT, 'src-tauri/icons')).filter((n) => n.endsWith('.png'))) {
      const m = /^(?:Square)?(\d+)x(\d+)(@2x)?(?:Logo)?\.png$/.exec(nombre);
      if (m) {
        const lado = Number(m[1]) * (m[3] ? 2 : 1);
        expect(tamano(`src-tauri/icons/${nombre}`), nombre).toEqual([lado, lado]);
      }
    }
    expect(tamano('src-tauri/icons/StoreLogo.png')).toEqual([50, 50]);
  });

  it('la cabecera y la portada usan a Baby Rust, como decoración', () => {
    const html = leer('src/index.html');
    expect(html).toMatch(/<img class="logo logo--baby" src="assets\/logo-baby\.webp" alt=""/);
    expect(existsSync(resolve(ROOT, 'src/assets/logo-baby.webp'))).toBe(true);
    expect(leer('src/visor/visor.js')).toContain("mascota.src = 'assets/portada-baby.webp'");
    expect(existsSync(resolve(ROOT, 'src/assets/portada-baby.webp'))).toBe(true);
  });
});

describe('créditos de los personajes (RNF-06)', () => {
  it('README, THIRD-PARTY-NOTICES y «Fuentes» de la app citan Tripo, three.js y la licencia MIT', () => {
    const readme = leer('README.md');
    expect(readme).toMatch(/Profesor Rust y Baby Rust[^\n]*Tripo AI[^\n]*Pro[^\n]*\| MIT \|/);
    expect(readme).toMatch(/three\.js[^\n]*\| MIT \|/);
    const avisos = leer('THIRD-PARTY-NOTICES.md');
    expect(avisos).toMatch(/three\.js/);
    expect(avisos).toMatch(/Tripo AI[^\n]*licencia Pro[^\n]*MIT/);
    const fuentes = leer('src/fuentes/fuentes.js');
    expect(fuentes).toMatch(/id: 'tripo'[^\n]*licencia: 'MIT'/);
    expect(fuentes).toMatch(/id: 'threejs'[^\n]*licencia: 'MIT'/);
  });

  it('las referencias del curso, en los dos idiomas, citan a los personajes y las fuentes de las comparaciones', () => {
    for (const [idioma, tripo, mit] of [['es', /Tripo AI \(licencia Pro/, /licencia MIT/], ['en', /Tripo AI \(Pro license/, /MIT license/]]) {
      const apendices = leer(`curso/${idioma}/capitulos/26-apendices/capitulo.typ`);
      expect(apendices, idioma).toMatch(tripo);
      expect(apendices, idioma).toMatch(mit);
      for (const fuente of ['docs.python.org', 'MDN Web Docs', 'ECMAScript', 'Microsoft Learn', 'Java Language Specification', 'cppreference.com']) expect(apendices, `${idioma}: ${fuente}`).toContain(fuente);
    }
  });
});
