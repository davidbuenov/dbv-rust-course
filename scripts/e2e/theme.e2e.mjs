// =============================================================================
// dbv-rust-course — Curso interactivo de Rust en español
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Menú «Temas y colores» con ratón y teclado de verdad, en la ventana más pequeña que se admite (640×520):
// tarjeta, botón rápido, reasignar un botón, copiar una paleta, editar un color y recargar.
//
// THEME_SHOTS=<carpeta> guarda además una captura de cada tema: la app, el diálogo y el panel de IA.
//
// @spec RF-10, RF-11

import { mkdirSync } from 'node:fs';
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
const connection = { id: 'c1', name: 'Ollama · qwen2.5:3b', provider: 'ollama', baseUrl: 'http://localhost:11434', model: 'qwen2.5:3b', hasKey: false, contextTokens: 8192, supportsTools: true, supportsImages: false };
const extraInvoke = JSON.stringify({
  ai_connections: { connections: [connection], active: 'c1', showAi: true },
  ai_providers: [{ provider: 'ollama', baseUrl: 'http://localhost:11434', cloud: false, contextTokens: 8192, maxOutputTokens: 4096 }],
  ai_detect: { servers: [{ provider: 'ollama', running: true, models: ['qwen2.5:3b'] }], tools: [] },
  ai_list_files: [],
  ai_read_file: '# Notas\n',
  exercise_workspace: 'C:/ejercicios',
});
const start = (size) => launch({ appDir, docPath: 'C:/demo/notas.md', docContent: '# Notas\n', extraInvoke, ...size });

let failed = 0;
const ok = (name, cond, detail = '') => { console.log(`${cond ? '  ok ' : '  FALLA'} ${name}${cond || !detail ? '' : ' — ' + detail}`); if (!cond) failed++; };
const state = `{ theme: document.documentElement.dataset.theme, bg: getComputedStyle(document.body).backgroundColor }`;

{
  const h = await start({ width: 640, height: 520 });
  const click = async (selector) => {
    const at = await h.eval(`const n = document.querySelector(${JSON.stringify(selector)}); n.scrollIntoView({ block: 'nearest' }); const r = n.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }`);
    await h.click(at.x, at.y);
    await h.sleep(250);
  };
  try {
    await click('#btn-themes');
    const fit = await h.eval(`const d = document.querySelector('.dbv-theme__dialog').getBoundingClientRect(); const b = document.querySelector('.dbv-theme__body');
      return { inside: d.top >= 0 && d.left >= 0 && d.bottom <= innerHeight && d.right <= innerWidth, scrolls: b.scrollHeight > b.clientHeight, wide: b.scrollWidth > b.clientWidth, size: innerWidth + 'x' + innerHeight }`);
    ok('🎨 abre el diálogo y cabe en la ventana pequeña, con su propio scroll', fit.inside && fit.scrolls && !fit.wide, JSON.stringify(fit));

    await click('[data-theme-id="nord"]');
    const card = await h.eval(`return ${state}`);
    ok('una tarjeta activa su tema', card.theme === 'nord' && card.bg === 'rgb(46, 52, 64)', JSON.stringify(card));

    await h.key('ArrowRight', 'ArrowRight', 39);
    const arrow = await h.eval(`return { theme: document.documentElement.dataset.theme, focus: document.activeElement.dataset.themeId }`);
    ok('las flechas recorren las tarjetas', arrow.theme === 'dracula' && arrow.focus === 'dracula', JSON.stringify(arrow));

    await h.eval(`const s = document.querySelector('[data-focus-key="slot-0"]'); s.value = 'gruvbox-dark'; s.dispatchEvent(new Event('change', { bubbles: true }));
      document.querySelector('[data-focus-key="clone-from"]').value = 'solarized-dark';`);
    await click('[data-focus-key="clone-apply"]');
    const copied = await h.eval(`return ${state}`);
    ok('«Copiar y activar» pone el Personalizado con esa paleta', copied.theme === 'custom' && copied.bg === 'rgb(0, 43, 54)', JSON.stringify(copied));

    await h.eval(`const c = document.querySelector('[data-token="--bg-primary"]'); c.value = '#102030'; for (const type of ['input', 'change']) c.dispatchEvent(new Event(type, { bubbles: true }));`);
    ok('editar un color se ve al momento', (await h.eval(`return ${state}`)).bg === 'rgb(16, 32, 48)');

    await h.key('Escape', 'Escape', 27);
    const closed = await h.eval(`return { hidden: document.querySelector('.dbv-theme').classList.contains('dbv-theme--hidden'), focus: document.activeElement.id }`);
    ok('Escape cierra y devuelve el foco a 🎨', closed.hidden && closed.focus === 'btn-themes', JSON.stringify(closed));

    await h.eval(`setTimeout(() => location.reload(), 0)`);
    await h.sleep(1500);
    const again = await h.eval(`return ${state}`);
    ok('al recargar se conservan el tema y el color', again.theme === 'custom' && again.bg === 'rgb(16, 32, 48)', JSON.stringify(again));
    await click('#theme-quick button:first-child');
    ok('y el botón rápido reasignado activa el suyo', (await h.eval(`return ${state}`)).theme === 'gruvbox-dark');

    const errs = h.errors();
    ok('sin excepciones ni console.error', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
  } finally {
    await h.close();
  }
}

// ── El panel de IA usa los colores del tema ───────────────────────────────────────────────────────
{
  const shots = process.env.THEME_SHOTS;
  if (shots) mkdirSync(shots, { recursive: true });
  const h = await start({ width: 1280, height: 800 });
  try {
    await h.eval(`document.getElementById('btn-ai').click()`);
    await h.sleep(1500);
    const wrong = await h.eval(`const bad = [];
      for (const id of DBVThemes.ALL_THEME_IDS) {
        DBVThemes.setTheme(id);
        await new Promise((r) => setTimeout(r, 250));
        const probe = document.createElement('i');
        probe.style.color = DBVThemes.describe(id).tokens['--text-primary'];
        document.body.append(probe);
        if (getComputedStyle(document.querySelector('.ai-panel__title')).color !== getComputedStyle(probe).color) bad.push(id);
        probe.remove();
      }
      return bad`);
    ok('en los 11 temas, el panel de IA toma sus colores', wrong.length === 0, wrong.join(', '));
    if (shots) {
      const ids = await h.eval(`return DBVThemes.ALL_THEME_IDS`);
      for (const [view, prepare] of [['ia', ''], ['menu', `document.getElementById('btn-themes').click()`]]) {
        await h.eval(prepare);
        for (const id of ids) {
          await h.eval(`DBVThemes.setTheme(${JSON.stringify(id)})`);
          await h.sleep(300);
          await h.screenshot(path.join(shots, `${view}-${id}.png`));
        }
      }
    }
    const errs = h.errors();
    ok('sin excepciones ni console.error', errs.length === 0, JSON.stringify(errs.slice(0, 3)));
  } finally {
    await h.close();
  }
}

console.log(failed ? `\n${failed} fallos` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
