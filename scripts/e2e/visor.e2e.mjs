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
  await h.abrirCapitulo();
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
  ok('teoría y elementos salen en orden', JSON.stringify(base.tipos) === JSON.stringify(['bloque-teoria', 'bloque-reto', 'bloque-teoria', 'bloque-ejercicio', 'bloque-teoria', 'bloque-diagrama', 'bloque-teoria', 'bloque-comparacion', 'bloque-teoria']), JSON.stringify(base.tipos));
  ok('cada bloque de teoría pinta su SVG y lo oculta a los lectores', base.svgs === 5 && base.ocultos);
  ok('la alternativa textual está en la página', base.alt);
  ok('se anuncia el capítulo abierto', base.anuncio.includes('Ownership de prueba'), base.anuncio);
  ok('el SVG tiene altura real (los glifos compartidos se resuelven)', base.alto > 20, String(base.alto));
  const pintados = await h.eval(`const svg = document.querySelector('.bloque-teoria .bloque-svg svg'); const usos = [...svg.querySelectorAll('use')]; return { usos: usos.length, sinGlifo: usos.filter((u) => !document.getElementById((u.getAttribute('xlink:href') || u.getAttribute('href')).slice(1))).length }`);
  ok('todos los glifos que usa una página existen en el documento', pintados.usos > 0 && pintados.sinGlifo === 0, JSON.stringify(pintados));

  await h.eval(`DBVThemes.setTheme('light')`);
  await h.sleep(600);
  const claro = await h.eval(`return document.querySelector('.bloque-svg svg').innerHTML.includes('#1f2328')`);
  await h.eval(`DBVThemes.setTheme('dark')`);
  await h.sleep(600);
  const oscuro = await h.eval(`return document.querySelector('.bloque-svg svg').innerHTML.includes('#e6edf3')`);
  // Las páginas no llevan fondo propio (se ve el del tema), así que la variante se reconoce por el color del texto.
  ok('con un tema oscuro el visor pide la variante oscura', claro && oscuro, JSON.stringify({ claro, oscuro }));

  // Tamaño real de la letra: la variante «ampliada» (página de 255 pt) usa 16 pt y la normal, 11 pt.
  const letra = () => h.eval(`const svg = document.querySelector('.bloque-teoria .bloque-svg svg'); const pagina = svg.viewBox.baseVal.width; const normal = pagina > 400; return { normal, px: Math.round(svg.getBoundingClientRect().width / pagina * (normal ? 11 : 16) * 10) / 10 }`);
  const zoomContenido = (texto, veces) => h.eval(`const b = [...document.querySelectorAll('.panel[data-panel=contenido] .zoom__btn')].find((x) => x.textContent === '${texto}'); for (let i = 0; i < ${veces}; i += 1) b.click();`);
  const al100 = await letra();
  await zoomContenido('−', 3);
  await h.sleep(500);
  const al70 = await letra();
  ok('reducir el zoom al 70 % reduce la letra y no cambia a la de texto grande', al100.normal && al70.normal && al70.px < al100.px * 0.75, JSON.stringify({ al100, al70 }));
  await zoomContenido('↔', 1);
  const porAncho = [];
  for (const ancho of [1200, 1100, 1000, 900, 800, 700, 600, 480, 360]) {
    await h.viewport(ancho, 800);
    await h.sleep(350);
    porAncho.push({ ancho, ...(await letra()) });
  }
  ok('al estrechar el panel la letra nunca se dispara (12 a 21 px) y acaba en texto grande', porAncho.every((l) => l.px >= 12 && l.px <= 21) && !porAncho.at(-1).normal, JSON.stringify(porAncho));

  await h.viewport(360, 640);
  await h.sleep(700);
  const estrecho = await h.eval(`const svg = document.querySelector('.bloque-svg svg'); return { ancho: Math.round(svg.getBoundingClientRect().width), dentro: svg.getBoundingClientRect().right <= innerWidth + 1, desborda: document.documentElement.scrollWidth > innerWidth + 1 }`);
  ok('a 360 px la teoría cabe sin desplazamiento horizontal de la página (variante ampliada)', estrecho.dentro && !estrecho.desborda, JSON.stringify(estrecho));
  const d1 = await h.eval(`const d = document.querySelector('.bloque-diagrama'); return { leyenda: d.querySelector('.diagrama-leyenda').textContent, svg: d.querySelectorAll('.bloque-svg svg').length, oculto: d.querySelector('.bloque-svg').getAttribute('aria-hidden'), cuenta: d.querySelector('.diagrama-cuenta').textContent, anterior: [...d.querySelectorAll('button')][0].disabled, alto: d.querySelector('.bloque-svg svg').getBoundingClientRect().height }`);
  ok('el diagrama enseña el primer paso con su leyenda y un solo SVG', /s1 en la pila/.test(d1.leyenda) && d1.svg === 1 && d1.oculto === 'true' && d1.anterior === true && d1.alto > 20, JSON.stringify(d1));
  await h.eval(`[...document.querySelectorAll('.bloque-diagrama button')].find((b) => /siguiente|next/i.test(b.textContent)).click()`);
  const d2 = await h.eval(`const d = document.querySelector('.bloque-diagrama'); return { leyenda: d.querySelector('.diagrama-leyenda').textContent, cuenta: d.querySelector('.diagrama-cuenta').textContent, siguiente: [...d.querySelectorAll('button')][1].disabled }`);
  ok('«Paso siguiente» cambia la leyenda y se desactiva en el último', /s2 apunta/.test(d2.leyenda) && /2/.test(d2.cuenta) && d2.siguiente === true, JSON.stringify(d2));
  // Comparación con pestañas (REQ-38): sin «Vengo de…», la primera; con flechas reales, la siguiente; al elegir JavaScript en
  // Preferencias, cambia la pestaña abierta y se recuerda.
  const k1 = await h.eval(`const k = document.querySelector('.bloque-comparacion'); return { tabs: [...k.querySelectorAll('[role=tab]')].map((b) => b.textContent + ':' + b.getAttribute('aria-selected')), visibles: [...k.querySelectorAll('[role=tabpanel]')].filter((p) => !p.hidden).length, trampa: k.querySelector('.comparacion__trampa').textContent, rust: k.querySelector('.comparacion__rust').textContent }`);
  ok('la comparación enseña Rust, una pestaña por lenguaje (abierta la primera) y la trampa', k1.tabs.join() === 'Python:true,JavaScript / TypeScript:false' && k1.visibles === 1 && /la misma lista/.test(k1.trampa) && /let w = v/.test(k1.rust), JSON.stringify(k1));
  await h.eval(`document.querySelector('.bloque-comparacion [role=tab]').focus()`);
  await h.key('ArrowRight', 'ArrowRight', 39);
  const k2 = await h.eval(`const b = document.activeElement; return { foco: b.textContent, sel: b.getAttribute('aria-selected') }`);
  ok('la flecha derecha selecciona y enfoca la pestaña siguiente', k2.foco === 'JavaScript / TypeScript' && k2.sel === 'true', JSON.stringify(k2));
  await h.eval(`document.querySelector('[role=tab]').click(); document.querySelector('[data-vengo-de="javascript"]').click()`);
  const k3 = await h.eval(`return { sel: document.querySelector('.bloque-comparacion [aria-selected=true]').dataset.lenguaje, guardado: localStorage.getItem('dbv-rust-course.vengo-de'), tick: document.querySelector('[data-vengo-de="javascript"]').getAttribute('aria-checked') }`);
  ok('«Vengo de… JavaScript» en Preferencias abre esa pestaña, se guarda y marca el tick', k3.sel === 'javascript' && k3.guardado === 'javascript' && k3.tick === 'true', JSON.stringify(k3));
  // Diálogo (REQ-40): en la alternativa textual, con el nombre de quien habla.
  const dlg = await h.eval(`return [...document.querySelectorAll('.capitulo .solo-lectores')].map((n) => n.textContent).join(' ')`);
  ok('el diálogo se lee con el nombre de quien habla', /Baby Rust:\s*En Python yo hacía/.test(dlg) && /Profesor Rust:/.test(dlg), dlg.slice(0, 200));
  // Cambio de idioma: el capítulo de prueba en inglés se carga sin tocar código y el progreso se conserva.
  await h.eval(`const r = document.querySelector('.bloque-reto'); r.querySelector('input[value="no-compila"]').click(); [...r.querySelectorAll('button')].find((b) => /comprobar|check/i.test(b.textContent)).click()`);
  await h.eval(`const s = document.getElementById('lang-select'); s.value = 'en'; s.dispatchEvent(new Event('change', { bubbles: true }))`);
  await h.sleep(1500);
  const en = await h.eval(`return { titulo: document.querySelector('.capitulo .solo-lectores h1, .capitulo .solo-lectores h2')?.textContent ?? document.querySelector('.capitulo .solo-lectores')?.textContent.slice(0, 40), indice: document.querySelector('#indice button')?.textContent, estado: document.querySelector('.bloque-reto .reto-estado')?.textContent, enunciado: document.querySelector('.bloque-reto legend')?.textContent }`);
  ok('al cambiar a inglés se abre el mismo capítulo traducido', /Ownership \(test chapter\)/.test(en.indice) && /Does the program/.test(en.enunciado), JSON.stringify(en));
  ok('y el reto resuelto sigue resuelto (el progreso es por identificador)', /Solved/.test(en.estado), JSON.stringify(en));
  const errs = h.errors();
  ok('sin excepciones ni console.error', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
} finally {
  await h.close();
}

console.log(failed ? `\n${failed} fallos` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
