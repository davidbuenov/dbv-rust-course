#!/usr/bin/env node
// =============================================================================
// dbv-rust-course — Prepara la carpeta de un paquete MSIX para la Microsoft Store
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Uso: node scripts/publicar/msix.mjs --exe <ruta al .exe> --salida <carpeta>
//      La identidad sale de packaging/msix/identidad.json (copiada de Partner Center). Estas variables de entorno, si
//      existen, mandan sobre el fichero: MSIX_IDENTITY_NAME, MSIX_PUBLISHER, MSIX_PUBLISHER_DISPLAY_NAME
//
// Deja en <carpeta> el .exe, `Assets\` con los iconos y `AppxManifest.xml`. Empaquetarlo (`makeappx pack`) es un paso
// aparte, solo en Windows (lo hace `npm run tauri:windows:build`, en empaquetar-msix.mjs). No usa herramientas de terceros:
// solo `makeappx.exe` del SDK de Windows. SIN COMPROBAR en un Windows real (REQ-28).
//
// @spec REQ-28

import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ok = (value) => ({ ok: true, value });
const err = (error) => ({ ok: false, error });

export const ICONOS = ['Square44x44Logo.png', 'Square150x150Logo.png', 'StoreLogo.png'];

/** Una versión de MSIX tiene cuatro números; la de Tauri tiene tres (`0.1.0` → `0.1.0.0`). */
export function versionMsix(version) {
  const partes = String(version).split('.');
  const validas = partes.length >= 3 && partes.length <= 4 && partes.every((p) => /^\d+$/.test(p));
  return validas ? ok([...partes, '0'].slice(0, 4).join('.')) : err(`versión no válida para MSIX: «${version}» (se esperan números separados por puntos)`);
}

const escapar = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Rellena la plantilla. Falla si falta algún dato de la identidad: no se inventa ninguno. */
export function rellenarManifiesto(plantilla, datos) {
  const obligatorios = ['IDENTITY_NAME', 'PUBLISHER', 'PUBLISHER_DISPLAY_NAME', 'VERSION', 'DISPLAY_NAME', 'EXECUTABLE'];
  const faltan = obligatorios.filter((k) => !datos[k]);
  let result = err(`faltan datos de la identidad: ${faltan.join(', ')}`);
  if (!faltan.length) {
    const texto = obligatorios.reduce((t, k) => t.replaceAll(`{{${k}}}`, escapar(datos[k])), plantilla);
    const sobran = texto.match(/\{\{[A-Z_]+\}\}/g);
    result = sobran ? err(`marcadores sin sustituir: ${[...new Set(sobran)].join(', ')}`) : ok(texto);
  }
  return result;
}

/** Identidad de Partner Center: el fichero versionado, salvo lo que indiquen las variables de entorno. */
export function leerIdentidad(fichero = resolve('packaging/msix/identidad.json'), env = process.env) {
  const base = JSON.parse(readFileSync(fichero, 'utf8'));
  return Object.fromEntries(Object.entries(base).map(([k, v]) => [k, env[`MSIX_${k}`] || v]));
}

/** @spec REQ-28 */
export function prepararMsix({ exe, salida, iconos, plantilla, identidad, version, nombre }) {
  let result = err(`no existe el ejecutable: ${exe}`);
  const faltanIconos = ICONOS.filter((i) => !existsSync(join(iconos, i)));
  if (existsSync(exe) && faltanIconos.length) result = err(`faltan iconos en ${iconos}: ${faltanIconos.join(', ')}`);
  else if (existsSync(exe)) {
    const v = versionMsix(version);
    const manifiesto = v.ok ? rellenarManifiesto(readFileSync(plantilla, 'utf8'), { ...identidad, VERSION: v.value, DISPLAY_NAME: nombre, EXECUTABLE: basename(exe) }) : v;
    if (manifiesto.ok) {
      mkdirSync(join(salida, 'Assets'), { recursive: true });
      copyFileSync(exe, join(salida, basename(exe)));
      for (const i of ICONOS) copyFileSync(join(iconos, i), join(salida, 'Assets', i));
      writeFileSync(join(salida, 'AppxManifest.xml'), manifiesto.value);
      result = ok(salida);
    } else result = manifiesto;
  }
  return result;
}

function principal(argv) {
  const opcion = (n, d) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : d);
  const conf = JSON.parse(readFileSync(resolve('src-tauri/tauri.conf.json'), 'utf8'));
  const hecho = prepararMsix({
    exe: resolve(opcion('--exe', 'src-tauri/target/release/dbv-rust-course.exe')),
    salida: resolve(opcion('--salida', 'msix-paquete')),
    iconos: resolve('src-tauri/icons'),
    plantilla: resolve('packaging/msix/AppxManifest.template.xml'),
    identidad: leerIdentidad(),
    version: conf.version,
    nombre: conf.productName,
  });
  console.log(hecho.ok ? `msix: carpeta lista en ${hecho.value}` : `msix: ${hecho.error}`);
  return hecho.ok ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = principal(process.argv.slice(2));
