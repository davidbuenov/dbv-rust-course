// =============================================================================
// dbv-rust-course — Curso interactivo de Rust en español
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Portada, menús de la cabecera, paneles (mostrar, separadores con ratón y zoom independiente) y «Programa completo»
// del editor, en el motor real (Edge/Chromium headless).
//
// @spec REQ-04, REQ-09, RNF-03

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
const extra = JSON.stringify({ exercise_workspace: 'C:/ejercicios', runner_detect: { path: '/x/rustc', version: 'rustc 1.100.0' } });

const h = await launch({ appDir, docPath: 'C:/demo/x.md', docContent: '', extraInvoke: extra, width: 1280, height: 800 });
try {
  await h.sleep(1200);

  // ── Portada ────────────────────────────────────────────────────────────────────────────────────
  const portada = await h.eval(`return { titulo: document.querySelector('.portada__titulo')?.textContent, capitulos: document.querySelectorAll('.portada__capitulo').length, bloques: document.querySelectorAll('#capitulo .bloque').length, cta: document.querySelector('.portada__cta .btn-primario')?.textContent }`);
  ok('la app arranca en una portada con el título, una acción y los capítulos', portada.titulo === 'Rust desde Cero' && portada.capitulos === 1 && portada.bloques === 0 && /Empezar/.test(portada.cta), JSON.stringify(portada));
  await h.eval(`document.querySelector('.portada__cta .btn-primario').click()`);
  await h.sleep(900);
  ok('«Empezar» abre el primer capítulo, y 🏠 vuelve a la portada', await h.eval(`const a = document.querySelectorAll('#capitulo .bloque').length > 0; document.getElementById('btn-inicio').click(); return a && Boolean(document.querySelector('.portada'))`));
  await h.abrirCapitulo();

  // ── Menús ──────────────────────────────────────────────────────────────────────────────────────
  await h.eval(`document.getElementById('btn-tools-menu').click()`);
  const herramientas = await h.eval(`const m = document.getElementById('tools-menu'); return { abierto: !m.classList.contains('hidden'), opciones: [...m.querySelectorAll('[role^=menuitem]')].map((b) => b.textContent.trim().slice(0, 18)), visible: m.getBoundingClientRect().width > 150 }`);
  ok('«Herramientas» se abre con sus opciones', herramientas.abierto && herramientas.visible && herramientas.opciones.length === 9, JSON.stringify(herramientas));
  await h.key('Escape', 'Escape', 27);
  ok('Esc lo cierra y devuelve el foco al botón', await h.eval(`return document.getElementById('tools-menu').classList.contains('hidden') && document.activeElement.id === 'btn-tools-menu'`));

  await h.eval(`document.getElementById('btn-prefs-menu').click()`);
  const prefs = await h.eval(`const r = [...document.querySelectorAll('[data-ejecutor]')]; return r.map((b) => b.dataset.ejecutor + ':' + b.getAttribute('aria-checked'))`);
  ok('«Preferencias» marca dónde se ejecuta (con rustc disponible, en el equipo)', JSON.stringify(prefs) === JSON.stringify(['local:true', 'playground:false']), JSON.stringify(prefs));
  await h.eval(`document.getElementById('pref-ejecutar-playground').click()`);
  const eleccion = await h.eval(`return { guardado: localStorage.getItem('dbv-ejecutor'), abierto: !document.getElementById('prefs-menu').classList.contains('hidden'), marca: document.getElementById('pref-ejecutar-playground').getAttribute('aria-checked') }`);
  ok('elegir otro sitio lo guarda y deja el menú abierto', eleccion.guardado === 'playground' && eleccion.abierto && eleccion.marca === 'true', JSON.stringify(eleccion));
  await h.eval(`document.getElementById('pref-ejecutar-local').click(); document.getElementById('btn-prefs-menu').click()`);

  // ── Paneles: ocultar, ancho y zoom ─────────────────────────────────────────────────────────────
  const anchoInicial = await h.eval(`return Math.round(document.querySelector('.panel[data-panel=indice]').getBoundingClientRect().width)`);
  await h.eval(`document.querySelector('[data-panel=practica].mode-switcher__button').click()`);
  await h.sleep(200);
  ok('«Editor» muestra el panel (con su ayuda si no hay código)', await h.eval(`return document.querySelector('.panel[data-panel=practica]').getBoundingClientRect().width > 250 && Boolean(document.querySelector('.practica-vacio') && !document.querySelector('.practica-vacio').classList.contains('hidden'))`));

  // Arrastrar el separador del índice con el ratón.
  const sep = await h.eval(`const r = document.querySelector('.panel[data-panel=indice] .splitter').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 200 }`);
  await h.mouse('mouseMoved', sep.x, sep.y);
  await h.mouse('mousePressed', sep.x, sep.y);
  await h.mouse('mouseMoved', sep.x + 60, sep.y);
  await h.mouse('mouseMoved', sep.x + 90, sep.y);
  await h.mouse('mouseReleased', sep.x + 90, sep.y);
  await h.sleep(150);
  const tras = await h.eval(`return { ancho: Math.round(document.querySelector('.panel[data-panel=indice]').getBoundingClientRect().width), guardado: localStorage.getItem('dbv-panel-ancho-indice') }`);
  ok('arrastrar el separador ensancha el índice y lo recuerda', tras.ancho >= anchoInicial + 80 && Number(tras.guardado) === tras.ancho, JSON.stringify({ anchoInicial, ...tras }));
  await h.reload();
  ok('y tras reabrir la app sigue con ese ancho', await h.eval(`return Math.round(document.querySelector('.panel[data-panel=indice]').getBoundingClientRect().width) === Number(localStorage.getItem('dbv-panel-ancho-indice'))`));
  await h.abrirCapitulo();

  const zoom = await h.eval(`const pulsar = (panel, texto) => [...document.querySelectorAll('.panel[data-panel=' + panel + '] .zoom__btn')].find((b) => b.textContent === texto).click();
    const cuerpo = document.querySelector('.capitulo'); const antes = cuerpo.getBoundingClientRect().width; const letraIndice = getComputedStyle(document.getElementById('indice')).fontSize;
    pulsar('contenido', '+'); pulsar('contenido', '+'); pulsar('contenido', '+');
    return { antes, despues: cuerpo.getBoundingClientRect().width, letraIndice, letraIndiceDespues: getComputedStyle(document.getElementById('indice')).fontSize, pct: document.querySelector('.panel[data-panel=contenido] .zoom__valor').textContent, pctIndice: document.querySelector('.panel[data-panel=indice] .zoom__valor').textContent }`);
  ok('el zoom del contenido agranda la página y no toca al índice', zoom.despues > zoom.antes * 1.4 && zoom.letraIndice === zoom.letraIndiceDespues && zoom.pct === '150%' && zoom.pctIndice === '100%', JSON.stringify(zoom));
  const zoomIndice = await h.eval(`[...document.querySelectorAll('.panel[data-panel=indice] .zoom__btn')].find((b) => b.textContent === '+').click(); return { letra: getComputedStyle(document.getElementById('indice')).fontSize, contenido: document.querySelector('.panel[data-panel=contenido] .zoom__valor').textContent }`);
  ok('el del índice cambia su letra y no el zoom del contenido', parseFloat(zoomIndice.letra) > 13.5 && zoomIndice.contenido === '150%', JSON.stringify(zoomIndice));

  await h.eval(`document.querySelector('[data-panel=indice].mode-switcher__button').click()`);
  await h.sleep(150);
  ok('«Índice» oculta el panel y deja el contenido con todo el ancho', await h.eval(`return document.querySelector('.panel[data-panel=indice]').getBoundingClientRect().width === 0 && document.querySelector('[data-panel=indice].mode-switcher__button').getAttribute('aria-pressed') === 'false'`));
  await h.eval(`document.getElementById('pref-restablecer').click()`);
  ok('«Restablecer paneles y zoom» lo deja todo como al principio', await h.eval(`return document.querySelector('.panel[data-panel=indice]').getBoundingClientRect().width > 200 && document.querySelector('.panel[data-panel=contenido] .zoom__valor').textContent === '100%'`));

  // ── Programa completo ──────────────────────────────────────────────────────────────────────────
  await h.eval(`[...document.querySelectorAll('.bloque-ejercicio button')].find((b) => /editor/i.test(b.textContent)).click()`);
  await h.sleep(1200);
  await h.eval(`document.getElementById('btn-tools-menu').click(); document.getElementById('mi-contexto').click()`);
  const contexto = await h.eval(`return { partes: [...document.querySelectorAll('.practica-programa__parte')].map((p) => p.className.replace('practica-programa__parte ', '')), curso: document.querySelector('.es-curso code')?.textContent ?? '', abierto: document.querySelector('.practica-contexto-btn').getAttribute('aria-expanded') }`);
  ok('«Ver el contexto completo» enseña tu código y lo que añade el curso (los tests)', JSON.stringify(contexto.partes) === JSON.stringify(['es-tuyo', 'es-curso']) && /#\[test\]/.test(contexto.curso) && contexto.abierto === 'true', JSON.stringify(contexto));

  const errores = h.errors();
  ok('sin excepciones ni console.error', errores.length === 0, JSON.stringify(errores));
} finally {
  await h.close();
}
console.log(failed ? `\n${failed} fallo(s).` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
