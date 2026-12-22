#!/usr/bin/env node
// =============================================================================
// dbv-rust-course — Empaqueta la escena de los personajes en src/vendor/personajes.js
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Uso: npm run vendor:personajes. El resultado se versiona (la app no usa bundler); hay que repetirlo solo al
// cambiar `scripts/personajes/entrada.js` o la versión de three.js.
//
// @spec REQ-39

import { build } from 'esbuild';
import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const salida = path.join(raiz, 'src/vendor/personajes.js');
const aviso = `/*! dbv-rust-course · escena de los personajes. Contiene three.js (three.js authors), licencia MIT:
 *  https://github.com/mrdoob/three.js/blob/dev/LICENSE — Generado por scripts/personajes/empaquetar.mjs; no se edita a mano. */`;

const resultado = await build({
  entryPoints: [path.join(raiz, 'scripts/personajes/entrada.js')],
  outfile: salida,
  bundle: true,
  format: 'iife',
  target: 'es2020',
  minify: true,
  legalComments: 'none',
  banner: { js: aviso },
  logLevel: 'warning',
});
if (!resultado.errors.length) console.log(`personajes: src/vendor/personajes.js ${Math.round(statSync(salida).size / 1024)} KB`);
process.exitCode = resultado.errors.length ? 1 : 0;
