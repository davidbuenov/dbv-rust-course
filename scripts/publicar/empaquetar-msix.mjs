#!/usr/bin/env node
// =============================================================================
// dbv-rust-course — Genera en local el paquete de la Microsoft Store (.msix y .msixbundle)
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Uso: npm run tauri:windows:build   (solo Windows, con el SDK de Windows instalado)
//
// Mismo comando, carpeta y nombres que las aplicaciones hermanas (dbv-unreal-ai, dbv-typst-editor):
//   src-tauri/target/msix/dbv-rust-course_<X.Y.Z.0>_x64.msix
//   src-tauri/target/msix/dbv-rust-course_<X.Y.Z.0>.msixbundle   ← el que se sube a Partner Center
// La versión sale de tauri.conf.json, así que los paquetes de versiones anteriores se conservan.
// Los paquetes no se firman: la Store los firma tras la certificación.
//
// @spec REQ-28

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerIdentidad, prepararMsix, versionMsix } from './msix.mjs';

const APP = 'dbv-rust-course';

/** Nombres de los paquetes de una versión: `0.1.0` → `dbv-rust-course_0.1.0.0…`. */
export function nombresPaquete(version) {
  const v = versionMsix(version);
  return v.ok ? { ok: true, value: { msix: `${APP}_${v.value}_x64.msix`, bundle: `${APP}_${v.value}.msixbundle` } } : v;
}

/** Ruta del `makeappx.exe` más reciente del SDK, o `undefined`. */
export function buscarMakeappx(raiz = join(process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'Windows Kits', '10', 'bin')) {
  const versiones = existsSync(raiz) ? readdirSync(raiz).filter((n) => /^10(\.\d+){3}$/.test(n)) : [];
  versiones.sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
  return versiones.map((v) => join(raiz, v, 'x64', 'makeappx.exe')).find((r) => existsSync(r));
}

function principal() {
  const conf = JSON.parse(readFileSync(resolve('src-tauri/tauri.conf.json'), 'utf8'));
  const nombres = nombresPaquete(conf.version);
  if (!nombres.ok) throw new Error(nombres.error);
  const makeappx = buscarMakeappx();
  if (!makeappx) throw new Error('no se encontró makeappx.exe: instala el SDK de Windows');
  const ejecutar = (bin, args) => execFileSync(bin, args, { stdio: 'inherit' });

  ejecutar(process.execPath, ['scripts/curso/construir.mjs', '--publicacion']);
  ejecutar(process.execPath, ['node_modules/@tauri-apps/cli/tauri.js', 'build', '--no-bundle']);

  const contenido = resolve('src-tauri/target/appx/x64');
  rmSync(contenido, { recursive: true, force: true });
  const carpeta = prepararMsix({
    exe: resolve(`src-tauri/target/release/${APP}.exe`),
    salida: contenido,
    iconos: resolve('src-tauri/icons'),
    plantilla: resolve('packaging/msix/AppxManifest.template.xml'),
    identidad: leerIdentidad(),
    version: conf.version,
    nombre: conf.productName,
  });
  if (!carpeta.ok) throw new Error(carpeta.error);

  const destino = resolve('src-tauri/target/msix');
  const msix = join(destino, nombres.value.msix);
  const bundle = join(destino, nombres.value.bundle);
  const etapa = join(destino, 'bundle-staging');
  mkdirSync(destino, { recursive: true });
  ejecutar(makeappx, ['pack', '/d', contenido, '/p', msix, '/o']);
  rmSync(etapa, { recursive: true, force: true });
  mkdirSync(etapa);
  copyFileSync(msix, join(etapa, nombres.value.msix));
  // Sin `/bv`, makeappx pone la fecha (2026.…) como versión del bundle: mayor que cualquier X.Y.Z.0 posterior.
  ejecutar(makeappx, ['bundle', '/d', etapa, '/p', bundle, '/bv', versionMsix(conf.version).value, '/o']);
  rmSync(etapa, { recursive: true, force: true });
  for (const f of [msix, bundle]) console.log(`msix: ${f} (${(statSync(f).size / 1048576).toFixed(1)} MB)`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { principal(); } catch (e) { console.error(`msix: ${e.message}`); process.exitCode = 1; }
}
