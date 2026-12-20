// =============================================================================
// dbv-rust-course — Curso interactivo de Rust en español
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// El visor de capítulos en el motor de WebView2 (Edge/Chromium headless): índice, bloques de teoría en SVG con su
// alternativa textual, variante según el tema y el ancho, y que el contenido llegue entero a la pantalla.
//
// @spec REQ-03, REQ-15, RNF-03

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
  const base = await h.eval(`return {
    indice: [...document.querySelectorAll('#indice button')].map((b) => b.textContent),
    actual: document.querySelector('#indice [aria-current="page"]')?.textContent,
    tipos: [...document.querySelectorAll('#capitulo > .bloque')].map((b) => b.className.replace('bloque ', '')),
    svgs: document.querySelectorAll('.bloque-teoria .bloque-svg svg').length,
    ocultos: [...document.querySelectorAll('.bloque-svg')].every((d) => d.getAttribute('aria-hidden') === 'true'),
    alt: document.querySelector('.bloque-teoria .solo-lectores').textContent.includes('un único dueño'),
    anuncio: document.getElementById('anuncio').textContent,
    alto: document.querySelector('.bloque-teoria .bloque-svg svg').getBoundingClientRect().height,
  }`);
  ok('el índice lista el capítulo y lo marca como abierto', base.indice.length === 1 && base.actual.startsWith('Ownership de prueba'), JSON.stringify(base.indice));
  ok('teoría y elementos salen en orden', JSON.stringify(base.tipos) === JSON.stringify(['bloque-teoria', 'bloque-reto', 'bloque-teoria', 'bloque-ejercicio', 'bloque-teoria']), JSON.stringify(base.tipos));
  ok('cada bloque de teoría pinta su SVG y lo oculta a los lectores', base.svgs === 3 && base.ocultos);
  ok('la alternativa textual está en la página', base.alt);
  ok('se anuncia el capítulo abierto', base.anuncio.includes('Ownership de prueba'), base.anuncio);
  ok('el SVG tiene altura real (los glifos compartidos se resuelven)', base.alto > 20, String(base.alto));
  const pintados = await h.eval(`const svg = document.querySelector('.bloque-teoria .bloque-svg svg'); const usos = [...svg.querySelectorAll('use')]; return { usos: usos.length, sinGlifo: usos.filter((u) => !document.getElementById((u.getAttribute('xlink:href') || u.getAttribute('href')).slice(1))).length }`);
  ok('todos los glifos que usa una página existen en el documento', pintados.usos > 0 && pintados.sinGlifo === 0, JSON.stringify(pintados));

  await h.eval(`DBVThemes.setTheme('light')`);
  await h.sleep(600);
  const claro = await h.eval(`return document.querySelector('.bloque-svg svg').innerHTML.includes('#ffffff')`);
  await h.eval(`DBVThemes.setTheme('dark')`);
  await h.sleep(600);
  const oscuro = await h.eval(`return document.querySelector('.bloque-svg svg').innerHTML.includes('#0d1117')`);
  ok('con un tema oscuro el visor pide la variante oscura', claro && oscuro, JSON.stringify({ claro, oscuro }));

  await h.viewport(360, 640);
  await h.sleep(700);
  const estrecho = await h.eval(`const svg = document.querySelector('.bloque-svg svg'); return { ancho: Math.round(svg.getBoundingClientRect().width), dentro: svg.getBoundingClientRect().right <= innerWidth + 1, desborda: document.documentElement.scrollWidth > innerWidth + 1 }`);
  ok('a 360 px la teoría cabe sin desplazamiento horizontal de la página (variante ampliada)', estrecho.dentro && !estrecho.desborda, JSON.stringify(estrecho));
  const errs = h.errors();
  ok('sin excepciones ni console.error', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
} finally {
  await h.close();
}

console.log(failed ? `\n${failed} fallos` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
