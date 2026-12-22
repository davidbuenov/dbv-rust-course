// =============================================================================
// dbv-rust-course — Curso interactivo de Rust en español
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Personajes (REQ-39) en Chromium con Tauri simulado: la escena 3D carga los dos GLB y dibuja, reaccionan a un
// reto acertado, el bocadillo se anuncia, «ocultos» no carga three.js y sin WebGL salen las imágenes fijas.
// Con E2E_FOTOS=<carpeta> guarda capturas para revisarlas a ojo.
//
// @spec REQ-39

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
const fotos = process.env.E2E_FOTOS;
const extraInvoke = JSON.stringify({ exercise_workspace: 'C:/ejercicios' });

let h = await launch({ appDir, docPath: 'C:/demo/x.md', docContent: '', extraInvoke, width: 1280, height: 800 });
try {
  await h.eval(`localStorage.removeItem('dbv-rust-course.personajes'); location.reload(); return true`);
  await h.sleep(1500);
  const espera = await h.eval(`for (let i = 0; i < 100 && !window.DBVPersonajes3D; i++) await new Promise((r) => setTimeout(r, 100)); return { motor: Boolean(window.DBVPersonajes3D), modo: document.querySelector('#personajes').dataset.modo }`);
  ok('empiezan animados y se carga three.js', espera.motor && espera.modo === 'animados', JSON.stringify(espera));
  const bienvenida = await h.eval(`const b = document.querySelector('.personajes-bocadillo--rust'); return { texto: b.textContent, live: b.getAttribute('aria-live'), visible: !b.hidden }`);
  ok('dan la bienvenida en un bocadillo que se anuncia', bienvenida.visible && /Profesor Rust:/.test(bienvenida.texto) && bienvenida.live === 'polite', JSON.stringify(bienvenida));
  await h.eval(`const p = window.__personajes; for (let i = 0; i < 150 && !p?.motor(); i++) await new Promise((r) => setTimeout(r, 100)); return Boolean(p?.motor())`);
  const pinta = await h.eval(`window.__personajes.motor().pose('rust', 'idle', 0); const c = document.querySelector('.personajes-lienzo'); const g = c.getContext('webgl2') || c.getContext('webgl'); const px = new Uint8Array(4 * 64 * 64); g.readPixels(Math.floor(c.width / 2) - 32, Math.floor(c.height / 3), 64, 64, g.RGBA, g.UNSIGNED_BYTE, px); let opacos = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 0) opacos++; return { w: c.width, h: c.height, opacos, oculto: document.querySelector('.personajes-escena').getAttribute('aria-hidden') }`);
  ok('la escena dibuja a los personajes (píxeles opacos en el centro del lienzo)', pinta.w > 0 && pinta.opacos > 50, JSON.stringify(pinta));
  ok('la escena es decoración (aria-hidden)', pinta.oculto === 'true');
  const sitio = await h.eval(`const caja = document.getElementById('personajes').getBoundingClientRect(); const indice = document.querySelector('.panel[data-panel=indice]').getBoundingClientRect(); const contenido = document.querySelector('.panel[data-panel=contenido]').getBoundingClientRect(); return { caja: Math.round(caja.left), indiceDer: Math.round(indice.right), indiceAncho: Math.round(indice.width), contenido: Math.round(contenido.left) }`);
  ok('con el índice abierto no lo tapan: abajo a la izquierda del panel de contenido', sitio.indiceAncho > 0 && sitio.caja >= sitio.indiceDer && sitio.caja - sitio.contenido >= 0 && sitio.caja - sitio.contenido <= 24, JSON.stringify(sitio));
  if (fotos) await h.screenshot(path.join(fotos, 'personajes-bienvenida.png'));
  // El hueco va primero a la izquierda hasta que caben los personajes; luego crece la derecha.
  const reparto = [];
  for (const ancho of [1100, 1280, 1500, 1900]) {
    await h.viewport(ancho, 800);
    await h.sleep(300);
    reparto.push(await h.eval(`const c = document.querySelector('.capitulo, .portada')?.closest('.capitulo') ?? document.querySelector('.capitulo'); const r = c.getBoundingClientRect(); const p = document.querySelector('.panel[data-panel=contenido] .panel-cuerpo').getBoundingClientRect(); const caja = document.getElementById('personajes').getBoundingClientRect(); return { ancho: innerWidth, izq: Math.round(r.left - p.left), der: Math.round(p.right - r.right), libre: Math.round(r.left - caja.right) }`));
  }
  const crece = reparto.every((r, i) => i === 0 || (r.izq >= reparto[i - 1].izq && r.der >= reparto[i - 1].der));
  const primeroIzq = reparto.every((r) => r.der <= reparto[0].der + 2 || r.libre >= 0);
  ok('al ensanchar, el texto deja sitio a los personajes antes de crecer por la derecha', crece && primeroIzq, JSON.stringify(reparto));
  ok('a ningún ancho el texto queda debajo de los personajes', reparto.every((r) => r.libre >= 0), JSON.stringify(reparto));
  // Con el índice y el editor abiertos el panel de contenido baja de 760 px: se apartan y el texto recupera ese hueco.
  await h.viewport(1400, 900);
  await h.eval(`for (const p of ['practica']) document.querySelector('.mode-switcher__button[data-panel=' + p + ']').click()`);
  await h.sleep(400);
  const estrecho = await h.eval(`const caja = document.getElementById('personajes'); const c = document.querySelector('.capitulo').getBoundingClientRect(); const p = document.querySelector('.panel[data-panel=contenido] .panel-cuerpo').getBoundingClientRect(); return { panel: Math.round(p.width), sinSitio: caja.classList.contains('personajes--sin-sitio'), display: getComputedStyle(caja).display, izq: Math.round(c.left - p.left) }`);
  ok('con el panel de contenido estrecho se apartan y el capítulo ocupa su hueco', estrecho.panel < 760 && estrecho.sinSitio && estrecho.display === 'none' && estrecho.izq < 60, JSON.stringify(estrecho));
  await h.eval(`for (const p of ['practica']) document.querySelector('.mode-switcher__button[data-panel=' + p + ']').click()`);
  await h.sleep(400);
  const vuelven = await h.eval(`const caja = document.getElementById('personajes'); return { sinSitio: caja.classList.contains('personajes--sin-sitio'), display: getComputedStyle(caja).display }`);
  ok('al cerrar los paneles vuelven', !vuelven.sinSitio && vuelven.display !== 'none', JSON.stringify(vuelven));
  await h.viewport(1280, 800);

  await h.abrirCapitulo();
  const bocadillos = `const caja = (b) => { const r = b.getBoundingClientRect(); return { texto: b.textContent, visible: !b.hidden, l: r.left, r: r.right, t: r.top, b: r.bottom }; }; return { rust: caja(document.querySelector('.personajes-bocadillo--rust')), baby: caja(document.querySelector('.personajes-bocadillo--baby')) }`;
  await h.eval(`const r = document.querySelector('.bloque-reto'); [...r.querySelectorAll('input[type=radio]')].find((i) => i.value !== 'no-compila').click(); [...r.querySelectorAll('button')].find((b) => /comprobar|check/i.test(b.textContent)).click(); return true`);
  await h.sleep(2000);
  const fallo = await h.eval(bocadillos);
  const seCruzan = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
  ok('al fallar un reto hablan los dos, cada uno en su bocadillo', fallo.rust.visible && fallo.baby.visible && /^Profesor Rust:/.test(fallo.rust.texto) && /^Baby Rust:/.test(fallo.baby.texto), JSON.stringify(fallo));
  ok('los dos bocadillos no se solapan', !seCruzan(fallo.rust, fallo.baby), JSON.stringify(fallo));
  if (fotos) await h.screenshot(path.join(fotos, 'personajes-fallo.png'));
  await h.eval(`const r = document.querySelector('.bloque-reto'); r.querySelector('input[value="no-compila"]').click(); [...r.querySelectorAll('button')].find((b) => /comprobar|check/i.test(b.textContent)).click(); return true`);
  await h.sleep(2000);
  const reaccion = await h.eval(bocadillos);
  ok('al acertar un reto reaccionan (habla Baby Rust)', reaccion.baby.visible && /^Baby Rust:/.test(reaccion.baby.texto) && reaccion.baby.texto !== fallo.baby.texto, JSON.stringify(reaccion));
  if (fotos) await h.screenshot(path.join(fotos, 'personajes-acierto.png'));

  await h.eval(`document.querySelector('.personajes-cerrar').click(); return true`);
  const oculto = await h.eval(`return { hidden: document.querySelector('#personajes').hidden, guardado: localStorage.getItem('dbv-rust-course.personajes') }`);
  ok('el botón de la esquina los oculta y se recuerda', oculto.hidden && oculto.guardado === 'ocultos', JSON.stringify(oculto));
  await h.eval(`location.reload(); return true`);
  await h.sleep(2500);
  const sinMotor = await h.eval(`return { motor: Boolean(window.DBVPersonajes3D), hidden: document.querySelector('#personajes').hidden, script: Boolean(document.querySelector('script[src="vendor/personajes.js"]')) }`);
  ok('ocultos: no se carga three.js', !sinMotor.motor && !sinMotor.script && sinMotor.hidden, JSON.stringify(sinMotor));

  await h.eval(`[...document.querySelectorAll('[data-personajes]')].find((b) => b.dataset.personajes === 'fijos').click(); return true`);
  await h.sleep(800);
  const fijos = await h.eval(`const imgs = [...document.querySelectorAll('.personajes-fija')]; return { modo: document.querySelector('#personajes').dataset.modo, srcs: imgs.map((i) => i.getAttribute('src')), lienzo: document.querySelector('.personajes-lienzo').hidden, motor: Boolean(window.DBVPersonajes3D) }`);
  const tick = await h.eval(`return [...document.querySelectorAll('[data-personajes]')].map((b) => b.dataset.personajes + ':' + b.getAttribute('aria-checked')).join(' ')`);
  ok('el tick del menú sigue al modo sin volver a abrirlo', tick.includes('fijos:true') && !tick.includes('ocultos:true'), tick);
  ok('«Quietos» desde Preferencias: imágenes fijas, sin lienzo ni three.js', fijos.modo === 'fijos' && fijos.lienzo && !fijos.motor && fijos.srcs.every((s) => /poses\/(rust|baby)-bienvenida\.webp$/.test(s)), JSON.stringify(fijos));
  const errs = h.errors().filter((e) => !/poses\//.test(e));
  ok('sin excepciones ni console.error', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
} finally {
  await h.close();
}

// Sin WebGL y sin preferencia guardada: imágenes fijas.
h = await launch({ appDir, docPath: 'C:/demo/x.md', docContent: '', extraInvoke, width: 1280, height: 800 });
try {
  await h.eval(`localStorage.removeItem('dbv-rust-course.personajes'); HTMLCanvasElement.prototype.getContext = () => null; return true`);
  await h.eval(`document.querySelector('#personajes').replaceChildren(); window.__p = window.DBVPersonajes.create({ contenedor: document.querySelector('#personajes'), t: (k) => k, cargarMotor: () => Promise.reject(new Error('no')) }); return true`);
  const modo = await h.eval(`return window.__p.modo()`);
  ok('sin WebGL empiezan quietos', modo === 'fijos', modo);
} finally {
  await h.close();
}

if (failed) {
  console.log(`\n${failed} comprobación(es) fallida(s)`);
  process.exit(1);
}
console.log('\npersonajes: todo bien');
