#!/usr/bin/env node
// =============================================================================
// dbv-rust-course — Fotos de los personajes: poses fijas, caras para la teoría y el logo
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Uso: npm run personajes:fotos (después de `npm run personajes` y `npm run vendor:personajes`).
//
// Renderiza con el Chromium del banco e2e la misma escena de three.js que usa la app (`src/vendor/personajes.js`):
//   · src/personajes/poses/<quien>-<evento>.webp   una por reacción (modo «quietos» y sin WebGL, REQ-39)
//   · curso/comun/personajes/<quien>-<gesto>.webp  caras para los diálogos de la teoría (REQ-40)
//   · src-tauri/icons/fuente/baby-{cuerpo,cara}.png  1024 px para `npm run tauri icon` (REQ-41)
//   · src/assets/logo-baby.webp y portada-baby.webp   cabecera y portada de la app (REQ-41)
//
// @spec REQ-39, REQ-40, REQ-41

import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { findEdge, launch } from '../e2e/harness.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
// Caras de los diálogos: gesto → clip y momento.
export const CARAS = {
  normal: { clip: 'idle', fraccion: 0.1 },
  contento: { clip: 'cheer', fraccion: 0.35 },
  duda: { clip: 'scratch', fraccion: 0.45 },
  serio: { clip: 'fold_arms', fraccion: 0.5 },
  susto: { clip: 'afraid', fraccion: 0.4 },
};

if (!findEdge()) {
  console.error('personajes:fotos necesita Edge o Chromium (define EDGE_PATH).');
  process.exit(1);
}

const h = await launch({ appDir: path.join(raiz, 'src').replace(/\\/g, '/'), docPath: 'C:/x.md', docContent: '', extraInvoke: JSON.stringify({ exercise_workspace: 'C:/e' }), width: 900, height: 700 });
const guardar = async (dataUrl, fichero, { webp = true, lado } = {}) => {
  mkdirSync(path.dirname(fichero), { recursive: true });
  let img = sharp(Buffer.from(dataUrl.split(',')[1], 'base64')).trim({ threshold: 1 });
  if (lado) img = img.resize(lado, lado, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } });
  writeFileSync(fichero, webp ? await img.webp({ quality: 88, alphaQuality: 100 }).toBuffer() : await img.png().toBuffer());
};
try {
  await h.sleep(800);
  const fotos = await h.eval(`
    const s = document.createElement('script'); s.src = 'vendor/personajes.js'; document.head.append(s);
    await new Promise((r) => { s.onload = r; });
    const lienzo = document.createElement('canvas'); lienzo.style.cssText = 'position:fixed;left:0;top:0;width:512px;height:512px'; document.body.append(lienzo);
    const m = await window.DBVPersonajes3D.crear(lienzo, { urls: { rust: 'personajes/rust.glb', baby: 'personajes/baby.glb' } });
    const out = { poses: {}, caras: {}, logo: {} };
    for (const [evento, r] of Object.entries(window.DBVPersonajes.REACCIONES))
      for (const quien of ['rust', 'baby']) out.poses[quien + '-' + evento] = m.foto(quien, r[quien], { ancho: 384, alto: 512 });
    for (const quien of ['rust', 'baby']) out.poses[quien + '-bienvenida'] = m.foto(quien, window.DBVPersonajes.REACCIONES.bienvenida[quien], { fraccion: 0.3, ancho: 384, alto: 512 });
    const caras = ${JSON.stringify(CARAS)};
    for (const [gesto, c] of Object.entries(caras))
      for (const quien of ['rust', 'baby']) out.caras[quien + '-' + gesto] = m.foto(quien, c.clip, { fraccion: c.fraccion, ancho: 512, alto: 512, encuadre: 'cara' });
    out.logo.cuerpo = m.foto('baby', 'idle', { fraccion: 0, ancho: 1024, alto: 1024 });
    out.logo.cara = m.foto('baby', 'idle', { fraccion: 0, ancho: 1024, alto: 1024, encuadre: 'cara' });
    m.destruir();
    return out;
  `);
  for (const [n, url] of Object.entries(fotos.poses)) await guardar(url, path.join(raiz, 'src/personajes/poses', `${n}.webp`));
  for (const [n, url] of Object.entries(fotos.caras)) await guardar(url, path.join(raiz, 'curso/comun/personajes', `${n}.webp`), { lado: 160 });
  await guardar(fotos.logo.cuerpo, path.join(raiz, 'src-tauri/icons/fuente/baby-cuerpo.png'), { webp: false, lado: 1024 });
  await guardar(fotos.logo.cara, path.join(raiz, 'src-tauri/icons/fuente/baby-cara.png'), { webp: false, lado: 1024 });
  await guardar(fotos.logo.cara, path.join(raiz, 'src/assets/logo-baby.webp'), { lado: 64 });
  await guardar(fotos.logo.cuerpo, path.join(raiz, 'src/assets/portada-baby.webp'), { lado: 360 });
  console.log(`personajes:fotos: ${Object.keys(fotos.poses).length} poses, ${Object.keys(fotos.caras).length} caras y el logo`);
  const errores = h.errors();
  if (errores.length) console.error(errores.slice(0, 3).join('\n'));
} finally {
  await h.close();
}
