// =============================================================================
// dbv-rust-course — Curso interactivo de Rust en español
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Copiar el código de la teoría, abrirlo en el editor real (CodeMirror), editarlo, reiniciarlo y moverse con el
// teclado, en el motor de WebView2 (Edge/Chromium headless).
//
// @spec REQ-04, REQ-09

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
  const antes = await h.eval(`return { editorCargado: [...document.scripts].some((s) => s.src.includes('vendor/editor.js')), oculto: document.getElementById('practica').classList.contains('hidden') }`);
  ok('el editor no se descarga hasta que se abre un código', !antes.editorCargado && antes.oculto);

  await h.eval(`window.__copiado = null; navigator.clipboard.writeText = async (t) => { window.__copiado = t; };
    [...document.querySelectorAll('.bloque-codigos button')].find((b) => /copiar|copy/i.test(b.textContent)).click();`);
  await h.sleep(200);
  const copiado = await h.eval(`return window.__copiado`);
  ok('«Copiar» deja el código de la teoría en el portapapeles', typeof copiado === 'string' && copiado.startsWith('fn main()') && copiado.includes('let s2 = s1;'), String(copiado));

  await h.eval(`[...document.querySelectorAll('.bloque-codigos button')].find((b) => /editor/i.test(b.textContent)).click()`);
  await h.sleep(1200);
  const abierto = await h.eval(`const ed = document.querySelector('#practica .cm-editor'); return {
    visible: !document.getElementById('practica').classList.contains('hidden'),
    texto: ed?.querySelector('.cm-content')?.textContent ?? null,
    etiqueta: ed?.querySelector('.cm-content')?.getAttribute('aria-label'),
    resaltado: document.querySelectorAll('#practica .tok-kw').length,
    ejecutarDesactivado: [...document.querySelectorAll('#practica button')].find((b) => b.className.includes('practica-ejecutar'))?.disabled,
    donde: document.querySelector('.practica-donde')?.textContent,
  }`);
  ok('«Abrir en el editor» muestra CodeMirror con el código', abierto.visible && abierto.texto?.includes('let s2 = s1;'), JSON.stringify(abierto));
  ok('el editor tiene nombre accesible y resaltado de sintaxis', abierto.etiqueta === 'Código en Rust' && abierto.resaltado > 0, JSON.stringify(abierto));
  ok('sin ejecutor, Ejecutar está desactivado y se explica por qué', abierto.ejecutarDesactivado === true && /ejecut/i.test(abierto.donde), abierto.donde);

  await h.eval(`document.querySelector('#practica .cm-content').focus(); document.execCommand('insertText', false, '// del alumno\\n')`);
  await h.sleep(300);
  ok('se puede escribir en el editor', (await h.eval(`return document.querySelector('#practica .cm-content').textContent.includes('// del alumno')`)) === true);

  await h.eval(`[...document.querySelectorAll('#practica button')].find((b) => /reiniciar|reset/i.test(b.textContent)).click()`);
  await h.sleep(400);
  const pregunta = await h.eval(`return !document.getElementById('ai-confirm-modal').classList.contains('hidden')`);
  ok('«Reiniciar» pregunta antes de borrar lo escrito', pregunta);
  await h.eval(`document.getElementById('ai-confirm-actions').lastElementChild.click()`);
  await h.sleep(400);
  ok('y al confirmar vuelve al código inicial', (await h.eval(`return !document.querySelector('#practica .cm-content').textContent.includes('// del alumno')`)) === true);

  await h.eval(`document.querySelector('#practica .cm-content').focus()`);
  await h.key('Tab', 'Tab', 9);
  await h.sleep(200);
  ok('Tab saca el foco del editor (no es una trampa de teclado)', (await h.eval(`return !document.querySelector('#practica .cm-editor').contains(document.activeElement)`)) === true);

  await h.eval(`document.querySelector('#practica .practica-cabecera button').click()`);
  await h.sleep(300);
  ok('cerrar oculta el panel', (await h.eval(`return document.getElementById('practica').classList.contains('hidden')`)) === true);

  const errs = h.errors();
  ok('sin excepciones ni console.error', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
} finally {
  await h.close();
}

// Con rustc «detectado» (invoke simulado): Ejecutar queda activo y la consola muestra la salida y los avisos.
const g = await launch({ appDir, docPath: 'C:/demo/x.md', docContent: '', extraInvoke: JSON.stringify({
  exercise_workspace: 'C:/ejercicios',
  runner_detect: { path: '/x/rustc', version: 'rustc 1.100.0' },
  runner_run: { success: false, phase: 'run', stdout: 'hola\n', stderr: "thread 'main' panicked", exitCode: 101, timedOut: false, cancelled: false, truncated: true, limitSecs: 10 },
}), width: 1280, height: 800 });
try {
  await g.sleep(1200);
  await g.eval(`[...document.querySelectorAll('.bloque-codigos button')].find((b) => /editor/i.test(b.textContent)).click()`);
  await g.sleep(1200);
  const listo = await g.eval(`return { desactivado: document.querySelector('.practica-ejecutar')?.disabled, donde: document.querySelector('.practica-donde')?.textContent }`);
  ok('con rustc detectado, Ejecutar está activo y dice que se ejecuta en tu equipo', listo.desactivado === false && /equipo/.test(listo.donde), JSON.stringify(listo));
  await g.eval(`document.querySelector('.practica-ejecutar').click()`);
  await g.sleep(600);
  const consola = await g.eval(`const c = document.querySelector('#practica [role="log"]'); return { texto: c?.textContent ?? '', llamada: window.__calls.find((c) => c[0] === 'runner_run') }`);
  ok('Ejecutar llama a runner_run con el código del editor', consola.llamada && consola.llamada[1].code.includes('let s2 = s1;') && consola.llamada[1].tests === false, JSON.stringify(consola.llamada));
  ok('la consola muestra la salida, el error, el recorte y el código de salida', /hola/.test(consola.texto) && /panicked/.test(consola.texto) && /recortó/.test(consola.texto) && /101/.test(consola.texto), consola.texto);
  const errs2 = g.errors();
  ok('sin excepciones ni console.error (con ejecutor)', errs2.length === 0, JSON.stringify(errs2.slice(0, 3)));
} finally {
  await g.close();
}

console.log(failed ? `\n${failed} fallos` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
