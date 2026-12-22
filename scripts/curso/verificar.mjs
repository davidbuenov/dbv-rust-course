#!/usr/bin/env node
// =============================================================================
// dbv-rust-course — Verificación del contenido del curso contra el compilador
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Uso: node scripts/curso/verificar.mjs [--salida src/curso] [--rustc rustc] [--crates] [--comparaciones [--sin-omitir]]
//
// Lee los manifiestos que deja `npm run curso` y comprueba, con `rustc`, que lo que el curso afirma es verdad:
//   - ejercicio y reto «arreglar»: la solución pasa los tests y el código inicial no (REQ-12).
//   - predecir: ¿compila? / ¿qué imprime? coinciden con el compilador (REQ-13).
//   - señalar: el código no compila y el primer error cae en la línea indicada (REQ-13).
//   - bloques de código `ejecutable` de la teoría: compilan y terminan bien (si se ofrece «Ejecutar», tiene que funcionar).
//   - comparaciones (REQ-38): el Rust compila o no, como dice el bloque, e imprime su salida; con `--comparaciones`, además
//     cada ejemplo de Python, JavaScript, C#, Java o C++ se ejecuta con su programa y se compara con su salida esperada.
// Solo usa `std` (los ejercicios no necesitan `cargo`). Cada idioma se verifica por separado.
//
// @spec REQ-12, REQ-13, REQ-38

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ejecutarEjemplo, normalizar } from './lenguajes.mjs';

const ok = (value) => ({ ok: true, value });
const err = (error) => ({ ok: false, error });

/** ¿Hay un `rustc` utilizable? */
export function hayRustc(bin = 'rustc') {
  return spawnSync(bin, ['--version'], { encoding: 'utf8' }).status === 0;
}

/**
 * Compila `codigo` (y lo ejecuta si compila). `tests` usa `rustc --test`.
 * @returns {{compila: boolean, exito: boolean, stdout: string, stderr: string}}
 * @spec REQ-12
 */
export function probar(bin, codigo, { tests = false, esperaMs = 20_000 } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'curso-verificar-'));
  let resultado;
  try {
    writeFileSync(join(dir, 'main.rs'), codigo);
    const exe = join(dir, process.platform === 'win32' ? 'programa.exe' : 'programa');
    const args = ['--edition', '2024', '--color', 'never', '-A', 'warnings', ...(tests ? ['--test'] : []), '-o', exe, join(dir, 'main.rs')];
    const compilado = spawnSync(bin, args, { encoding: 'utf8', timeout: 120_000 });
    if (compilado.status !== 0) resultado = { compila: false, exito: false, stdout: '', stderr: compilado.stderr ?? '' };
    else {
      const corrido = spawnSync(exe, [], { encoding: 'utf8', timeout: esperaMs, input: '' });
      resultado = { compila: true, exito: corrido.status === 0, stdout: corrido.stdout ?? '', stderr: corrido.stderr ?? '' };
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  return resultado;
}

/** Línea del primer error de rustc (`--> main.rs:LINEA:COL`), o `null`. */
export function primeraLineaConError(stderr) {
  const m = /error[^\n]*\n\s*--> [^\n]*?main\.rs:(\d+):\d+/.exec(stderr);
  return m ? Number(m[1]) : null;
}


/**
 * Problemas de un bloque del manifiesto (lista vacía si todo cuadra).
 * @spec REQ-12, REQ-13
 */
export function verificarBloque(bin, bloque) {
  const problemas = [];
  const con = (m) => problemas.push(`${bloque.id}: ${m}`);
  const esArreglo = bloque.tipo === 'ejercicio' || (bloque.tipo === 'reto' && bloque.modalidad === 'arreglar');
  if (esArreglo) {
    const solucion = probar(bin, `${bloque.solucion}\n\n${bloque.tests}`, { tests: true });
    if (!solucion.exito) con(`la solución no pasa los tests\n${(solucion.stderr || solucion.stdout).slice(0, 600)}`);
    const inicial = probar(bin, `${bloque.inicial}\n\n${bloque.tests}`, { tests: true });
    if (inicial.exito) con('el código inicial ya pasa los tests: no hay nada que resolver');
  } else if (bloque.tipo === 'reto' && bloque.modalidad === 'predecir' && bloque.respuesta) {
    const r = probar(bin, bloque.codigo);
    if ('compila' in bloque.respuesta && r.compila !== bloque.respuesta.compila) con(`dice que ${bloque.respuesta.compila ? 'compila' : 'no compila'} y el compilador dice lo contrario`);
    if ('imprime' in bloque.respuesta) {
      if (!r.exito) con(`el programa no termina bien\n${r.stderr.slice(0, 400)}`);
      else if (normalizar(r.stdout) !== normalizar(bloque.respuesta.imprime)) con(`imprime «${normalizar(r.stdout)}» y el curso dice «${normalizar(bloque.respuesta.imprime)}»`);
    }
  } else if (bloque.tipo === 'reto' && bloque.modalidad === 'senalar' && bloque.respuesta) {
    const r = probar(bin, bloque.codigo);
    if (r.compila) con('el código compila: no hay línea que señalar');
    else if (primeraLineaConError(r.stderr) !== bloque.respuesta.linea) con(`el compilador señala la línea ${primeraLineaConError(r.stderr)} y el curso dice ${bloque.respuesta.linea}`);
  }
  return problemas;
}

/**
 * Problemas de un bloque de código de la teoría marcado como ejecutable (lista vacía si compila y termina bien).
 * @spec REQ-04
 */
export function verificarCodigo(bin, codigo, { crates = false } = {}) {
  const problemas = [];
  if (codigo.ejecutable && codigo.dependencias) {
    if (crates) problemas.push(...verificarConCrates(codigo));
  } else if (codigo.ejecutable) {
    const r = probar(bin, codigo.codigo);
    if (!r.compila) problemas.push(`${codigo.id}: el código ejecutable no compila\n${r.stderr.slice(0, 500)}`);
    else if (!r.exito) problemas.push(`${codigo.id}: el código ejecutable termina con error\n${r.stderr.slice(0, 400)}`);
  }
  return problemas;
}

/**
 * Un bloque con crates se comprueba con `cargo run` (descarga los crates: necesita red). Sin `--crates` se omite y el
 * resumen dice cuántos quedaron sin comprobar.
 * @spec REQ-23
 */
export function verificarConCrates(codigo, { cargo = 'cargo' } = {}) {
  const problemas = [];
  const dir = mkdtempSync(join(tmpdir(), 'curso-crates-'));
  try {
    mkdirSync(join(dir, 'src'));
    const deps = Object.entries(codigo.dependencias).map(([n, v]) => `${n} = "${v}"`).join('\n');
    writeFileSync(join(dir, 'Cargo.toml'), `[package]\nname = "programa"\nversion = "0.0.0"\nedition = "2024"\n\n[dependencies]\n${deps}\n`);
    writeFileSync(join(dir, 'src', 'main.rs'), codigo.codigo);
    const r = spawnSync(cargo, ['run', '--quiet', '--color', 'never'], { cwd: dir, encoding: 'utf8', timeout: 300_000, input: '' });
    if (r.error) problemas.push(`${codigo.id}: no se pudo lanzar cargo (${r.error.message})`);
    else if (r.status !== 0) problemas.push(`${codigo.id}: el código con crates falla con cargo\n${(r.stderr ?? '').slice(0, 600)}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  return problemas;
}

/**
 * Problemas de una comparación. El Rust se comprueba siempre; los otros lenguajes, solo con `otros` (`--comparaciones`):
 * los que no se pueden ejecutar porque falta su programa van a `omitidos`, no a `problemas`.
 * @returns {{problemas: string[], omitidos: string[], comprobados: number}}
 * @spec REQ-38
 */
export function verificarComparacion(bin, bloque, { otros = false, ejecutar = ejecutarEjemplo } = {}) {
  const problemas = [];
  const omitidos = [];
  let comprobados = 1;
  const rust = bloque.rust ?? {};
  const r = probar(bin, rust.codigo ?? '');
  if (rust.compila === false && r.compila) problemas.push(`${bloque.id}: el Rust dice que no compila y compila`);
  else if (rust.compila !== false && !r.compila) problemas.push(`${bloque.id}: el Rust no compila\n${r.stderr.slice(0, 500)}`);
  else if (rust.compila !== false && rust.salida != null && normalizar(r.stdout) !== normalizar(rust.salida)) problemas.push(`${bloque.id}: el Rust imprime «${normalizar(r.stdout)}» y el curso dice «${normalizar(rust.salida)}»`);
  for (const ejemplo of otros ? bloque.lenguajes ?? [] : []) {
    const hecho = ejecutar(ejemplo);
    if (hecho.estado === 'omitido') omitidos.push(`${bloque.id} (${ejemplo.lenguaje}): ${hecho.motivo}`);
    else comprobados += 1;
    if (hecho.estado === 'fallo') problemas.push(`${bloque.id} (${ejemplo.lenguaje}): ${hecho.motivo}`);
  }
  return { problemas, omitidos, comprobados };
}

/** Verifica todos los manifiestos de `salida`. Devuelve los problemas y cuántos bloques se comprobaron. */
export function verificar({ salida, bin = 'rustc', crates = false, comparaciones = false }) {
  let result = err(`no existe ${join(salida, 'indice.json')}: ejecuta antes «npm run curso»`);
  if (hayRustc(bin) && existsSync(join(salida, 'indice.json'))) {
    const indice = JSON.parse(readFileSync(join(salida, 'indice.json'), 'utf8'));
    const problemas = [];
    let comprobados = 0;
    let sinComprobar = 0;
    const omitidos = [];
    for (const [idioma, capitulos] of Object.entries(indice.idiomas)) {
      for (const c of capitulos) {
        const manifiesto = JSON.parse(readFileSync(join(salida, idioma, c.id, 'manifest.json'), 'utf8'));
        for (const bloque of manifiesto.bloques.filter((b) => b.tipo === 'ejercicio' || b.tipo === 'reto')) {
          const suyos = verificarBloque(bin, bloque);
          if (!['explicar'].includes(bloque.modalidad)) comprobados += 1;
          problemas.push(...suyos.map((p) => `[${idioma}/${c.id}] ${p}`));
        }
        for (const bloque of manifiesto.bloques.filter((b) => b.tipo === 'comparacion')) {
          const hecho = verificarComparacion(bin, bloque, { otros: comparaciones });
          comprobados += hecho.comprobados;
          problemas.push(...hecho.problemas.map((p) => `[${idioma}/${c.id}] ${p}`));
          omitidos.push(...hecho.omitidos.map((p) => `[${idioma}/${c.id}] ${p}`));
        }
        for (const bloque of manifiesto.bloques.filter((b) => b.tipo === 'teoria')) {
          for (const codigo of bloque.codigos ?? []) {
            const suyos = verificarCodigo(bin, codigo, { crates });
            if (codigo.ejecutable && codigo.dependencias && !crates) sinComprobar += 1;
            else if (codigo.ejecutable) comprobados += 1;
            problemas.push(...suyos.map((p) => `[${idioma}/${c.id}] ${p}`));
          }
        }
      }
    }
    result = ok({ problemas, comprobados, sinComprobar, omitidos });
  } else if (!hayRustc(bin)) result = err(`no se encuentra «${bin}»: instala Rust (rustup.rs)`);
  return result;
}

function principal(argv) {
  const opcion = (nombre, defecto) => (argv.includes(nombre) ? argv[argv.indexOf(nombre) + 1] : defecto);
  const hecho = verificar({ salida: resolve(opcion('--salida', 'src/curso')), bin: opcion('--rustc', 'rustc'), crates: argv.includes('--crates'), comparaciones: argv.includes('--comparaciones') });
  let codigo = 1;
  if (!hecho.ok) console.error(`verificar: ${hecho.error}`);
  else if (argv.includes('--sin-omitir') && hecho.value.omitidos.length) console.error(`verificar: ${hecho.value.omitidos.length} ejemplo(s) sin comprobar y se pidió --sin-omitir:\n  ${hecho.value.omitidos.join('\n  ')}`);
  else if (hecho.value.problemas.length) console.error(`verificar: ${hecho.value.problemas.length} problema(s) en ${hecho.value.comprobados} bloque(s)\n\n${hecho.value.problemas.join('\n\n')}`);
  else {
    console.log(`verificar: ${hecho.value.comprobados} bloque(s) comprobados con rustc, todo correcto`);
    if (hecho.value.omitidos.length) console.log(`verificar: ${hecho.value.omitidos.length} ejemplo(s) de otros lenguajes SIN comprobar:\n  ${hecho.value.omitidos.join('\n  ')}`);
    if (hecho.value.sinComprobar) console.log(`verificar: ${hecho.value.sinComprobar} bloque(s) con crates SIN comprobar (necesitan red): usa «npm run verificar -- --crates»`);
    codigo = 0;
  }
  return codigo;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = principal(process.argv.slice(2));
