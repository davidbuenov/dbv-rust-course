// =============================================================================
// dbv-rust-course — Curso interactivo de Rust en español
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Accesibilidad (WCAG 2.2 AA): axe-core en cada pantalla y diálogo, en los 10 temas; el foco de los diálogos con
// pulsaciones reales; y la ventana a 320 px, que equivale a ampliar al 400 % una de 1280 (WCAG 1.4.10).
//
// axe solo detecta una parte de los fallos: lo demás (lector de pantalla, orden lógico, textos claros) se revisa a
// mano con la lista de dbv-specs-ops/docs/ACCESSIBILITY.md. En tu app, añade aquí cada pantalla nueva.
//
// @spec RF-13, RF-14

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { appConContenido, findEdge, launch } from './harness.mjs';

if (!findEdge()) {
  console.log('Sin Edge/Chromium: se omite este banco (define EDGE_PATH para indicarlo).');
  process.exit(0);
}

const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa', 'best-practice'];
const root = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const appDir = appConContenido(root);
if (!appDir) {
  console.log('Sin Typst 0.15: se omite este banco (necesita construir el capítulo de prueba).');
  process.exit(0);
}

const answer = ['### Resumen', '', 'Corregido, con un [enlace](https://example.com) y `código`.', '', '```js', 'const total = 1 + 2;', '```', '', '| A | B |', '| --- | --- |', '| 1 | 2 |'].join('\n');
const connection = { id: 'c1', name: 'Ollama · qwen2.5:3b', provider: 'ollama', baseUrl: 'http://localhost:11434', model: 'qwen2.5:3b', hasKey: false, contextTokens: 8192, supportsTools: true, supportsImages: false };
const extraInvoke = JSON.stringify({
  ai_connections: { connections: [connection], active: 'c1', showAi: true },
  ai_providers: [
    { provider: 'ollama', baseUrl: 'http://localhost:11434', cloud: false, contextTokens: 8192, maxOutputTokens: 4096 },
    { provider: 'openai', baseUrl: 'https://api.openai.com/v1', cloud: true, contextTokens: 128000, maxOutputTokens: 4096 },
  ],
  ai_detect: { servers: [{ provider: 'ollama', running: true, models: ['qwen2.5:3b'] }], tools: [{ id: 'claude', found: true, path: 'C:/claude.exe' }] },
  ai_list_files: [],
  ai_check_proposal: { diagnostics: [] },
  ai_read_attachment: { kind: 'image', path: 'C:/refs/foto.png', name: 'foto.png', mime: 'image/png', base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', bytes: 70 },
  exercise_workspace: 'C:/ejercicios',
});
// 1.ª llamada: propone un cambio (tarjeta de revisión); 2.ª: respuesta con encabezado, enlace, código y tabla.
const customInvoke = `((cmd, args) => {
  if (cmd !== 'ai_chat') return undefined;
  window.__chat.push(args);
  const call = { type: 'toolCall', id: 't1', name: 'propose_changes', arguments: JSON.stringify({ summary: 'Corrige', changes: [{ path: 'ejemplo.md', action: 'edit', search: 'un único dueño', replace: 'dos dueños' }] }) };
  const script = window.__chat.length === 1
    ? [call, { type: 'done', stopReason: 'tool_use' }]
    : [{ type: 'text', text: ${JSON.stringify(answer)} }, { type: 'done', stopReason: 'end_turn' }];
  script.forEach((ev, i) => setTimeout(() => window.__emit('ai-stream', { requestId: args.requestId, ...ev }), 15 + i * 8));
  return null;
})`;

let failed = 0;
const ok = (name, cond, detail = '') => { console.log(`${cond ? '  ok ' : '  FALLA'} ${name}${cond || !detail ? '' : '\n        ' + detail}`); if (!cond) failed++; };

/** Cada pantalla: cómo se abre y cómo se cierra. */
const SCREENS = [
  { name: 'portada del curso', open: '', close: '' },
  { name: 'ventana principal con un capítulo abierto', open: `document.querySelector('#indice button').click(); await wait(1500)`, close: '', expect: `document.querySelector('#capitulo .bloque-reto')` },
  { name: '«Acerca de»', open: `document.getElementById('btn-about').click()`, close: `document.getElementById('about-close').click()` },
  { name: '«¿Cerrar sin guardar?»', open: `document.getElementById('discard-modal').classList.remove('hidden')`, close: `document.getElementById('discard-modal').classList.add('hidden')` },
  {
    name: 'editor de práctica con un código abierto',
    open: `[...document.querySelectorAll('.bloque-codigos button')].find((b) => b.dataset.codigo && /editor/i.test(b.textContent)).click(); await wait(1000)`,
    close: `document.querySelector('#practica .practica-cabecera button').click()`,
    expect: `document.querySelector('#practica .cm-editor') && document.querySelector('#practica .tok-kw')`,
  },
  {
    // REQ-29: el aviso «propuesto por la IA» sobre un programa que llega por la herramienta `mostrar_en_editor`.
    name: 'editor con un programa propuesto por la IA',
    open: `window.__emit('mcp-request', { id: 1, tool: 'mostrar_en_editor', args: { titulo: 'Los primeros primos', codigo: 'fn main() {\\n    println!("2, 3");\\n}' } }); await wait(1200)`,
    close: `document.querySelector('#practica .practica-cabecera button').click()`,
    expect: `document.querySelector('#practica .practica-aviso-ia:not(.hidden)') && document.querySelector('#practica .cm-editor')`,
  },
  {
    name: 'capítulo con retos respondidos, pistas y solución abiertas',
    open: `const r = document.querySelector('.bloque-reto'); r.querySelector('input[value="compila"]').click();
      [...r.querySelectorAll('button')].find((b) => /comprobar|check/i.test(b.textContent)).click();
      [...r.querySelectorAll('button')].find((b) => /pista|hint/i.test(b.textContent)).click();
      [...r.querySelectorAll('button')].find((b) => /ver la respuesta|show the answer/i.test(b.textContent)).click();
      const e = document.querySelector('.bloque-ejercicio'); [...e.querySelectorAll('button')].find((b) => /pista|hint/i.test(b.textContent)).click();
      [...e.querySelectorAll('button')].find((b) => /soluci/i.test(b.textContent)).click(); await wait(400);
      document.getElementById('ai-confirm-actions').lastElementChild.click(); await wait(400);
      [...document.querySelectorAll('.bloque-diagrama button')].find((b) => /siguiente|next/i.test(b.textContent)).click()`,
    close: ``,
    expect: `document.querySelector('.reto-explicacion')?.textContent && document.querySelector('.reto-solucion pre') && document.querySelector('.reto-pistas li')`,
  },
  {
    name: 'aviso de envío al Rust Playground',
    open: `window.fetch = async () => ({ ok: true, status: 200, json: async () => ({ success: true, stdout: '', stderr: '' }) });
      localStorage.removeItem('dbv-aviso-playground'); localStorage.setItem('dbv-ejecutor', 'playground');
      [...document.querySelectorAll('.bloque-codigos button')].find((b) => b.dataset.codigo && /editor/i.test(b.textContent)).click(); await wait(1000);
      document.querySelector('.practica-ejecutar').click(); await wait(400)`,
    close: `document.getElementById('ai-confirm-actions').firstElementChild.click(); document.querySelector('#practica .practica-cabecera button').click(); localStorage.removeItem('dbv-ejecutor')`,
    expect: `!document.getElementById('ai-confirm-modal').classList.contains('hidden')`,
  },
  { name: '«Temas y colores»', open: `document.getElementById('btn-themes').click()`, close: `document.querySelector('.dbv-theme__close').click()` },
  {
    name: 'Asistente de IA con una conversación',
    open: `document.getElementById('btn-ai').click(); await wait(1200);
      if (!document.querySelector('.ai-msg--assistant pre')) {
        const i = document.querySelector('.ai-panel__input'); i.value = 'Corrige'; i.dispatchEvent(new Event('input', { bubbles: true }));
        document.querySelector('.ai-panel__composer .button--primary').click(); await wait(1800);
        window.__TAURI__.dialog = { open: async () => ['C:/refs/foto.png'] };
        document.querySelector('.ai-panel__attach-files').click(); await wait(300);
      }`,
    close: `document.getElementById('btn-ai').click()`,
    expect: `document.querySelector('.ai-msg--assistant pre') && document.querySelector('.ai-chip__thumb')`,
  },
  { name: '«Conectar una IA»', open: `document.getElementById('btn-ai').click(); await wait(600); document.querySelector('.ai-panel__header button').click(); await wait(900)`, close: `document.getElementById('ai-connect-close').click(); document.getElementById('btn-ai').click()`, expect: `document.querySelector('.ai-cat-card') && document.querySelector('.ai-conn__item')` },
  { name: 'guía de conexión', open: `const g = await import('./ai/guide.js'); g.openGuide()`, close: `document.querySelector('.ai-guide__close').click()`, expect: `document.querySelector('.ai-guide')` },
];

const run = (h, body) => h.eval(`const wait = (ms) => new Promise((r) => setTimeout(r, ms)); ${body}`);
const audit = (h) => run(h, `const r = await axe.run(document, { runOnly: { type: 'tag', values: ${JSON.stringify(TAGS)} }, rules: { 'target-size': { enabled: true } } });
  return r.violations.flatMap((v) => v.nodes.map((n) => v.id + ' · ' + n.target.join(' ') + ' · ' + (n.any[0]?.message ?? n.all[0]?.message ?? n.none[0]?.message ?? v.help)))`);

const h = await launch({ appDir, docPath: 'C:/demo/notas.md', docContent: '# Notas\n', extraInvoke, customInvoke, width: 1280, height: 800 });
try {
  await h.eval(`${AXE}\n;window.axe = window.axe || axe; document.documentElement.style.setProperty('--transition', '0ms')`);
  const themes = await h.eval(`return DBVThemes.CURATED_THEMES.map((t) => t.id)`);
  for (const screen of SCREENS) {
    await run(h, `${screen.open}`);
    await h.sleep(300);
    if (screen.expect) ok(`${screen.name}: se abre con su contenido`, await h.eval(`return Boolean(${screen.expect})`));
    const found = new Map();
    for (const theme of themes) {
      await h.eval(`DBVThemes.setTheme(${JSON.stringify(theme)})`);
      await h.sleep(200);
      for (const item of await audit(h)) found.set(item, [...(found.get(item) ?? []), theme]);
    }
    ok(`${screen.name}: axe sin fallos en los ${themes.length} temas`, found.size === 0, [...found].map(([item, ids]) => `${item} [${ids.join(', ')}]`).join('\n        '));
    await run(h, `${screen.close}`);
    await h.sleep(200);
  }

  // ── Foco con el teclado de verdad ───────────────────────────────────────────────────────────────
  for (const [opener, card] of [['btn-about', '#about-modal .modal-card'], ['btn-themes', '.dbv-theme__dialog']]) {
    await h.eval(`document.getElementById('${opener}').focus()`);
    await h.key('Enter', 'Enter', 13);
    await h.sleep(400);
    const inside = [];
    for (let i = 0; i < 40; i++) {
      inside.push(await h.eval(`return document.querySelector('${card}').contains(document.activeElement)`));
      await h.key('Tab', 'Tab', 9, i % 8 === 7 ? 8 : 0);
    }
    await h.key('Escape', 'Escape', 27);
    await h.sleep(300);
    const back = await h.eval(`return document.activeElement.id`);
    ok(`${opener}: el foco entra en el diálogo, no sale con Tab y vuelve al cerrar con Escape`, inside.every(Boolean) && back === opener, JSON.stringify({ fuera: inside.indexOf(false), back }));
  }

  // ── Ampliación: una ventana de 1280 al 400 % son 320 px (WCAG 1.4.10) ───────────────────────────
  await h.viewport(320, 256);
  for (const screen of SCREENS) {
    await run(h, screen.open);
    await h.sleep(300);
    const wide = await h.eval(`const bad = [...document.querySelectorAll('body, body *')].filter((n) => {
        const box = n.getBoundingClientRect();
        // .solo-lectores mide 1 px y recorta: lo que hay dentro no se ve ni desplaza la página.
        const scroller = n.parentElement?.closest('pre, .md-table-wrap, .ai-guide__body pre, .solo-lectores');
        return box.width > 0 && box.height > 0 && box.right > innerWidth + 1 && !scroller;
      });
      return bad.slice(0, 5).map((n) => n.tagName + '.' + n.className + ' ' + Math.round(n.getBoundingClientRect().right))`);
    ok(`${screen.name}: a 320 px nada se sale por la derecha`, wide.length === 0, wide.join(' | '));
    await run(h, screen.close);
    await h.sleep(200);
  }
  const errs = h.errors();
  ok('sin excepciones ni console.error', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
} finally {
  await h.close();
}

console.log(failed ? `\n${failed} fallos` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
