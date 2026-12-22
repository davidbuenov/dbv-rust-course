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
  await h.abrirCapitulo();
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
  ok('sin Rust local, se ejecuta en el Playground y la app lo dice', abierto.ejecutarDesactivado === false && /Playground/.test(abierto.donde), abierto.donde);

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

  // Playground: el aviso de envío sale una vez; si se rechaza no se envía nada.
  await h.eval(`window.__envios = 0; window.fetch = async (u, i) => { window.__envios++; return { ok: true, status: 200, json: async () => ({ success: true, stdout: 'desde el playground\\n', stderr: '' }) }; };
    document.querySelector('.practica-ejecutar').click()`);
  await h.sleep(500);
  const aviso = await h.eval(`return { visible: !document.getElementById('ai-confirm-modal').classList.contains('hidden'), titulo: document.getElementById('ai-confirm-title').textContent }`);
  ok('antes del primer envío se avisa de que el código sale del equipo', aviso.visible && /Playground/.test(aviso.titulo), JSON.stringify(aviso));
  await h.eval(`document.getElementById('ai-confirm-actions').firstElementChild.click()`);
  await h.sleep(500);
  ok('si el alumno cancela, no se envía nada', (await h.eval(`return window.__envios`)) === 0);
  await h.eval(`document.querySelector('.practica-ejecutar').click()`);
  await h.sleep(500);
  await h.eval(`document.getElementById('ai-confirm-actions').lastElementChild.click()`);
  await h.sleep(700);
  const salida = await h.eval(`return { envios: window.__envios, consola: document.querySelector('#practica [role="log"]').textContent }`);
  ok('al aceptar se ejecuta y se muestra la salida', salida.envios === 1 && /desde el playground/.test(salida.consola), JSON.stringify(salida));
  await h.eval(`document.querySelector('.practica-ejecutar').click()`);
  await h.sleep(600);
  ok('el aviso no vuelve a salir', (await h.eval(`return window.__envios === 2 && document.getElementById('ai-confirm-modal').classList.contains('hidden')`)) === true);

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
}), customInvoke: `((cmd) => (cmd === 'progreso_exportar' ? 'progreso.json' : cmd === 'progreso_importar' ? (window.__importar ?? null) : cmd === 'runner_explain' ? 'This error occurs when a value was moved.' : cmd === 'runner_run' && window.__compila ? { success: false, phase: 'compile', stdout: '', stderr: 'error[E0382]: borrow of moved value: s1', exitCode: 1, timedOut: false, cancelled: false, truncated: false, limitSecs: 10 } : undefined))`, width: 1280, height: 800 });
try {
  await g.sleep(1200);
  await g.abrirCapitulo();
  await g.eval(`[...document.querySelectorAll('.bloque-codigos button')].find((b) => /editor/i.test(b.textContent)).click()`);
  await g.sleep(1200);
  const listo = await g.eval(`return { desactivado: document.querySelector('.practica-ejecutar')?.disabled, donde: document.querySelector('.practica-donde')?.textContent }`);
  ok('con rustc detectado, Ejecutar está activo y dice que se ejecuta en tu equipo', listo.desactivado === false && /equipo/.test(listo.donde), JSON.stringify(listo));
  await g.eval(`document.querySelector('.practica-ejecutar').click()`);
  await g.sleep(600);
  const consola = await g.eval(`const c = document.querySelector('#practica [role="log"]'); return { texto: c?.textContent ?? '', llamada: window.__calls.find((c) => c[0] === 'runner_run') }`);
  ok('Ejecutar llama a runner_run con el código del editor', consola.llamada && consola.llamada[1].code.includes('let s2 = s1;') && consola.llamada[1].tests === false, JSON.stringify(consola.llamada));
  ok('la consola muestra la salida, el error, el recorte y el código de salida', /hola/.test(consola.texto) && /panicked/.test(consola.texto) && /recortó/.test(consola.texto) && /101/.test(consola.texto), consola.texto);
  // REQ-32: el código de error de la consola se pulsa y abre su explicación debajo.
  await g.eval(`window.__compila = true; document.querySelector('.practica-ejecutar').click()`);
  await g.sleep(600);
  await g.eval(`window.__compila = false; document.querySelector('#practica .consola-error')?.click()`);
  await g.sleep(400);
  const explicado = await g.eval(`const p = document.querySelector('.practica-explicacion'); return { boton: document.querySelector('#practica .consola-error')?.textContent, visible: p && !p.classList.contains('hidden'), texto: p?.textContent ?? '', foco: document.activeElement?.id }`);
  ok('un error[E0382] de la consola se pulsa y abre su explicación (rustc --explain)', explicado.boton === 'E0382' && explicado.visible && /moved/.test(explicado.texto) && explicado.foco === 'practica-explicacion-titulo', JSON.stringify(explicado));
  // Retos y ejercicios del capítulo de prueba.
  await g.eval(`const r = document.querySelector('.bloque-reto'); r.querySelector('input[value="compila"]').click(); [...r.querySelectorAll('button')].find((b) => /comprobar|check/i.test(b.textContent)).click()`);
  await g.sleep(200);
  const mal = await g.eval(`const r = document.querySelector('.bloque-reto'); return { texto: r.querySelector('.reto-resultado').textContent, explicacion: r.querySelector('.reto-explicacion').textContent }`);
  ok('un reto de predecir con respuesta errónea no revela la explicación', /No es esa|Not that/.test(mal.texto) && mal.explicacion === '', JSON.stringify(mal));
  await g.eval(`const r = document.querySelector('.bloque-reto'); r.querySelector('input[value="no-compila"]').click(); [...r.querySelectorAll('button')].find((b) => /comprobar|check/i.test(b.textContent)).click()`);
  await g.sleep(200);
  const bien = await g.eval(`const r = document.querySelector('.bloque-reto'); return { texto: r.querySelector('.reto-resultado').textContent, explicacion: r.querySelector('.reto-explicacion').textContent, estado: r.querySelector('.reto-estado').textContent }`);
  ok('con la respuesta correcta se felicita, se explica y queda como resuelto', /Correcto|Correct/.test(bien.texto) && /movió|moved/i.test(bien.explicacion) && /Resuelto|Solved/.test(bien.estado), JSON.stringify(bien));
  await g.eval(`[...document.querySelectorAll('.bloque-ejercicio button')].find((b) => /editor/i.test(b.textContent)).click()`);
  await g.sleep(1000);
  const ej = await g.eval(`return document.querySelector('#practica .cm-content')?.textContent ?? ''`);
  ok('«Abrir en el editor» de un ejercicio carga su código inicial', ej.includes('fn longitud(texto: String)'), ej);
  await g.eval(`document.querySelector('.practica-ejecutar').click()`);
  await g.sleep(600);
  const call = await g.eval(`const c = window.__calls.filter((c) => c[0] === 'runner_run').pop(); return { tests: c[1].tests, codigo: c[1].code }`);
  ok('Ejecutar añade los tests al código del alumno', call.tests === true && call.codigo.includes('#[test]') && call.codigo.includes('fn longitud'), JSON.stringify(call).slice(0, 200));
  ok('si fallan los tests, el ejercicio no se marca como resuelto', (await g.eval(`return !document.querySelector('.bloque-ejercicio').classList.contains('resuelto')`)) === true);
  // Progreso: lo escrito en el ejercicio y lo resuelto sobreviven a recargar; se puede borrar.
  await g.eval(`document.querySelector('#practica .cm-content').focus(); document.execCommand('insertText', false, '// mi cambio\\n')`);
  await g.sleep(300);
  await g.reload();
  await g.abrirCapitulo();
  const tras = await g.eval(`return { resuelto: document.querySelector('.bloque-reto .reto-estado')?.textContent, visitado: document.querySelector('#indice button')?.textContent, resumen: document.querySelector('.visor-progreso')?.textContent }`);
  ok('tras recargar, el reto resuelto y el capítulo visitado se recuerdan', /Resuelto|Solved/.test(tras.resuelto) && /visitado|visited/.test(tras.visitado) && /1 de|1 of/.test(tras.resumen), JSON.stringify(tras));
  await g.eval(`[...document.querySelectorAll('.bloque-ejercicio button')].find((b) => /editor/i.test(b.textContent)).click()`);
  await g.sleep(1200);
  ok('y el ejercicio se abre con lo último que escribió', (await g.eval(`return document.querySelector('#practica .cm-content').textContent.includes('// mi cambio')`)) === true);
  // REQ-35: exportar antes de borrar; un fichero ajeno no toca nada; importar lo exportado lo devuelve todo.
  const progresoDe = () => g.eval(`return localStorage.getItem('dbv-rust-course.progreso')`);
  await g.eval(`window.__calls.length = 0; document.getElementById('btn-progreso-exportar').click()`);
  await g.sleep(300);
  const exportado = await g.eval(`return window.__calls.find(([c]) => c === 'progreso_exportar')?.[1]?.contenido ?? null`);
  const paquete = exportado ? JSON.parse(exportado) : {};
  ok('«Exportar mi progreso» manda a Rust el progreso con su formato', paquete.formato === 'dbv-rust-course.progreso' && Object.keys(paquete.progreso?.hechos ?? {}).length > 0, String(exportado).slice(0, 120));
  const antes = await progresoDe();
  await g.eval(`window.__importar = '{"formato":"otra-app"}'; document.getElementById('btn-progreso-importar').click()`);
  await g.sleep(300);
  const aviso = await g.eval(`return document.querySelector('#app-toast')?.textContent.match(/no es un progreso del curso|is not course progress/)?.[0] ?? ''`);
  ok('un fichero ajeno se rechaza con un aviso, sin tocar nada', Boolean(aviso) && antes === (await progresoDe()), aviso);
  await g.eval(`document.getElementById('btn-progreso').click()`);
  await g.sleep(400);
  await g.eval(`document.getElementById('ai-confirm-actions').lastElementChild.click()`);
  await g.sleep(1200);
  const borrado = await g.eval(`return { resuelto: document.querySelector('.bloque-reto .reto-estado')?.textContent, guardado: Object.keys(localStorage).filter((k) => k.includes('progreso')).map((k) => JSON.parse(localStorage[k]).hechos) }`);
  ok('«Borrar mi progreso» lo olvida todo', /Sin resolver|Unsolved/.test(borrado.resuelto) && JSON.stringify(borrado.guardado).indexOf('ej') === -1, JSON.stringify(borrado));
  await g.eval(`window.__importar = ${JSON.stringify(exportado)}; document.getElementById('btn-progreso-importar').click()`);
  await g.sleep(400);
  await g.eval(`document.getElementById('ai-confirm-actions').lastElementChild.click()`);
  await g.sleep(1200);
  const importado = await g.eval(`return { estado: document.querySelector('.bloque-reto .reto-estado')?.textContent, toast: document.querySelector('#app-toast')?.textContent, hechos: Object.keys(JSON.parse(localStorage.getItem('dbv-rust-course.progreso') ?? '{}').hechos ?? {}), calls: window.__calls.map(([c]) => c).slice(-4) }`);
  ok('importar lo exportado con «Sustituir» devuelve el reto resuelto', /Resuelto|Solved/.test(importado.estado), JSON.stringify(importado));
  const errs2 = g.errors();
  ok('sin excepciones ni console.error (con ejecutor)', errs2.length === 0, JSON.stringify(errs2.slice(0, 3)));
} finally {
  await g.close();
}

console.log(failed ? `\n${failed} fallos` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
