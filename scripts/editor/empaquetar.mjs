#!/usr/bin/env node
// =============================================================================
// dbv-rust-course — Empaqueta el editor de código en src/vendor/editor.js
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Uso: npm run vendor:editor. El resultado se versiona (la app no usa bundler); hay que repetirlo solo al cambiar
// `scripts/editor/entrada.js` o las versiones de CodeMirror.
//
// @spec REQ-09

import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const aviso = `/*! dbv-rust-course · editor de código. Contiene CodeMirror 6 y Lezer (Marijn Haverbeke y colaboradores), licencia MIT:
 *  https://github.com/codemirror/dev/blob/main/LICENSE — Generado por scripts/editor/empaquetar.mjs; no se edita a mano. */`;

const resultado = await build({
  entryPoints: [path.join(raiz, 'scripts/editor/entrada.js')],
  outfile: path.join(raiz, 'src/vendor/editor.js'),
  bundle: true,
  format: 'iife',
  target: 'es2020',
  minify: true,
  legalComments: 'none',
  banner: { js: aviso },
  logLevel: 'info',
});
process.exitCode = resultado.errors.length ? 1 : 0;
