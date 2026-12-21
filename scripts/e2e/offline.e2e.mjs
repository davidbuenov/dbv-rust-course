// =============================================================================
// dbv-rust-course — Banco e2e: el curso funciona sin conexión
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// RNF-02: teoría, diagramas, retos de respuesta cerrada y progreso funcionan sin red; la ejecución, con Rust local.
// Se mide mirando TODAS las direcciones que pide la página (ninguna fuera de la propia app) y simulando que el
// Playground no responde.
//
// @spec RNF-02, RNF-04

import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { appConContenido, findEdge, launch } from './harness.mjs';

if (!findEdge()) {
  console.log('Sin Edge/Chromium: se omite este banco (define EDGE_PATH para indicarlo).');
  process.exit(0);
}
const root = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const appDir = appConContenido(root);
if (!appDir) {
  console.log('Sin Typst 0.15: se omite este banco (necesita construir el capítulo de prueba).');
  process.exit(0);
}

let failed = 0;
const ok = (name, cond, detail = '') => { console.log(`${cond ? '  ok ' : '  FALLA'} ${name}${cond || !detail ? '' : ' — ' + detail}`); if (!cond) failed++; };

const h = await launch({ appDir, docPath: 'C:/demo/x.md', docContent: '', extraInvoke: JSON.stringify({ exercise_workspace: 'C:/ejercicios' }), width: 1280, height: 800 });
try {
  await h.sleep(1200);
  await h.abrirCapitulo();
  // Cualquier intento de salir a la red falla, como sin conexión.
  await h.eval(`window.__fuera = []; const real = window.fetch.bind(window); window.fetch = async (url, init) => { if (!String(url).startsWith(location.origin) && !String(url).startsWith('curso/') && !String(url).startsWith('/')) { window.__fuera.push(String(url)); throw new TypeError('Failed to fetch'); } return real(url, init); }`);

  const lectura = await h.eval(`return { teoria: document.querySelectorAll('.bloque-teoria .bloque-svg svg').length, diagrama: Boolean(document.querySelector('.bloque-diagrama .bloque-svg svg')), retos: document.querySelectorAll('.bloque-reto, .bloque-ejercicio').length }`);
  ok('sin red se lee la teoría, el diagrama y están los retos', lectura.teoria >= 3 && lectura.diagrama && lectura.retos === 2, JSON.stringify(lectura));

  await h.eval(`const r = document.querySelector('.bloque-reto'); r.querySelector('input[value="no-compila"]').click(); [...r.querySelectorAll('button')].find((b) => /comprobar|check/i.test(b.textContent)).click(); [...document.querySelectorAll('.bloque-diagrama button')].find((b) => /siguiente|next/i.test(b.textContent)).click()`);
  await h.sleep(300);
  const respondido = await h.eval(`return { resultado: document.querySelector('.reto-resultado').textContent, paso: document.querySelector('.diagrama-cuenta').textContent }`);
  ok('un reto de respuesta cerrada y el diagrama por pasos funcionan', /Correcto/.test(respondido.resultado) && /2/.test(respondido.paso), JSON.stringify(respondido));

  await h.reload();

  await h.abrirCapitulo();
  ok('el progreso sigue ahí tras reabrir', (await h.eval(`return /Resuelto/.test(document.querySelector('.bloque-reto .reto-estado').textContent)`)) === true);

  // Ejecutar sin Rust y sin red: se explica qué hacer, y el curso sigue usable.
  await h.eval(`window.__fuera = []; const real = window.fetch.bind(window); window.fetch = async (url, init) => { if (String(url).startsWith('https://')) { window.__fuera.push(String(url)); throw new TypeError('Failed to fetch'); } return real(url, init); }; localStorage.setItem('dbv-aviso-playground', '1')`);
  await h.eval(`[...document.querySelectorAll('.bloque-codigos button')].find((b) => b.dataset.codigo && /editor/i.test(b.textContent)).click()`);
  await h.sleep(1200);
  await h.eval(`document.querySelector('.practica-ejecutar').click()`);
  await h.sleep(600);
  const sinRed = await h.eval(`return { consola: document.querySelector('#practica [role="log"]').textContent, estado: document.querySelector('.practica-estado').textContent, fuera: window.__fuera }`);
  ok('sin Rust ni red, Ejecutar explica el problema y cómo resolverlo (instalar Rust)', /rustup\.rs/.test(sinRed.consola) && sinRed.fuera.length === 1, JSON.stringify(sinRed));
  ok('y el resto del curso sigue funcionando', (await h.eval(`document.querySelector('#practica .practica-cabecera button').click(); return document.querySelectorAll('.bloque').length > 3`)) === true);

  const externas = h.peticiones().filter((u) => !/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(u));
  ok('la app no pidió ninguna dirección externa por su cuenta', externas.length === 0, JSON.stringify(externas));
  const errs = h.errors();
  ok('sin excepciones ni console.error', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
} finally {
  await h.close();
}

console.log(failed ? `\n${failed} fallos` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
