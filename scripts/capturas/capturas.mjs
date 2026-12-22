// =============================================================================
// dbv-rust-course — Capturas de la app para la web del proyecto y la Microsoft Store
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Uso: `npm run curso` y después `npm run capturas` (o `node scripts/capturas/capturas.mjs [--solo 05] [--idioma es]`).
// Deja en `docs/screenshots/` diez PNG de 1920×1080 por idioma (`NN-nombre.png` y `NN-nombre_en.png`): los usa la web
// del proyecto (`docs/index.html`) y sirven tal cual para la Microsoft Store (PNG, 1366×768 o más, hasta 10).
//
// Se usa el banco e2e (Edge headless con el backend simulado) sobre el curso REAL ya construido (`src/curso/`). Lo que
// sale del compilador es de verdad: antes de abrir el navegador, este script compila y ejecuta con el `rustc` y el
// `clippy-driver` del equipo el código de cada escena y la simulación devuelve ese resultado. Lo único preparado son
// las respuestas de la IA (`RESPUESTAS`), escritas con la voz del Profesor Rust que pide `src/tutor/tutor.js`.

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findEdge, launch } from '../e2e/harness.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SALIDA = path.join(ROOT, 'docs/screenshots');
const ANCHO = 1600;
const ALTO = 900;
const ESCALA = 1.2; // 1600×900 a 1,2 → PNG de 1920×1080

const args = process.argv.slice(2);
const opcion = (nombre) => (args.includes(nombre) ? args[args.indexOf(nombre) + 1] : null);
const SOLO = opcion('--solo');
const IDIOMAS = opcion('--idioma') ? [opcion('--idioma')] : ['es', 'en'];

// ── Código de las escenas ──────────────────────────────────────────────────────────────────────────────────────────
const MOVIDO = {
  es: 'fn main() {\n    let saludo = String::from("hola");\n    let copia = saludo;\n    println!("{saludo}, {copia}");\n}\n',
  en: 'fn main() {\n    let greeting = String::from("hello");\n    let copy = greeting;\n    println!("{greeting}, {copy}");\n}\n',
};
const PISTA_ALUMNO = {
  es: 'use std::cmp::Ordering;\n\nfn pista(intento: u32, secreto: u32) -> &\'static str {\n    if intento < secreto {\n        return "menor";\n    } else if intento > secreto {\n        return "mayor";\n    }\n    return "acierto";\n}\n',
  en: null, // el curso en inglés conserva el código del ejercicio en español (`pista`, «menor»…)
};
const EJERCICIO_IA = {
  es: {
    titulo: 'Contar las vocales',
    enunciado: 'Completa `contar_vocales` para que devuelva cuántas vocales (sin tilde, en minúscula o mayúscula) tiene un texto prestado. Sin crear ningún `String` nuevo.',
    inicial: 'fn contar_vocales(texto: &str) -> usize {\n    todo!()\n}\n',
    solucion: 'fn contar_vocales(texto: &str) -> usize {\n    texto.chars().filter(|c| "aeiouAEIOU".contains(*c)).count()\n}\n',
    tests: '#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn cuenta_minusculas_y_mayusculas() {\n        assert_eq!(contar_vocales("Hola Rust"), 3);\n        assert_eq!(contar_vocales("xyz"), 0);\n    }\n}\n\nfn main() {}\n',
  },
  en: {
    titulo: 'Count the vowels',
    enunciado: 'Complete `count_vowels` so that it returns how many vowels (lowercase or uppercase) a borrowed text has. Without creating any new `String`.',
    inicial: 'fn count_vowels(text: &str) -> usize {\n    todo!()\n}\n',
    solucion: 'fn count_vowels(text: &str) -> usize {\n    text.chars().filter(|c| "aeiouAEIOU".contains(*c)).count()\n}\n',
    tests: '#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn counts_lower_and_upper_case() {\n        assert_eq!(count_vowels("Hello Rust"), 3);\n        assert_eq!(count_vowels("xyz"), 0);\n    }\n}\n\nfn main() {}\n',
  },
};

// ── Lo que dice la IA (preparado) ──────────────────────────────────────────────────────────────────────────────────
const RESPUESTAS = {
  es: {
    pista: 'Mira la línea 3: después de `let copia = saludo;`, ¿quién es el dueño del `String`? El compilador te lo dice con **E0382**: el valor se *movió*.\n\nPregúntate qué necesitas en la línea 4: ¿dos textos independientes, o mirar el mismo dos veces? Si te atascas, pulsa sobre **E0382** en la consola y lee la explicación oficial.\n\nY no hagas caso a mi hijo, que con esto también tropezó… ayer.',
    explica: 'Tu programa compara `adivinanza` con `secreto` y elige una rama:\n\n- `adivinanza.cmp(&secreto)` devuelve un `Ordering`: `Less`, `Greater` o `Equal`. Recibe `&secreto` porque solo necesita **mirar** el número, no quedárselo: es un préstamo.\n- `match` obliga a tratar los tres casos. Si borras uno, no compila: nunca te quedarás sin respuesta.\n- Como 50 es mayor que 42, sale `Ordering::Greater` y se imprime «Demasiado grande».\n\nPrueba a poner `let adivinanza = 42;` y pulsa «Ejecutar». Mis tuercas apuestan a que ganas.',
  },
  en: {
    pista: 'Look at line 3: after `let copy = greeting;`, who owns the `String`? The compiler tells you with **E0382**: the value was *moved*.\n\nAsk yourself what you need on line 4: two independent texts, or looking at the same one twice? If you get stuck, click **E0382** in the console and read the official explanation.\n\nAnd do not listen to my son: he tripped over this too… yesterday.',
    explica: 'Your program compares `adivinanza` (the guess) with `secreto` (the secret) and picks a branch:\n\n- `adivinanza.cmp(&secreto)` returns an `Ordering`: `Less`, `Greater` or `Equal`. It takes `&secreto` because it only needs to **look** at the number, not keep it: it is a borrow.\n- `match` forces you to handle all three cases. Remove one and it does not compile: you will never be left without an answer.\n- Since 50 is greater than 42, you get `Ordering::Greater` and it prints «Demasiado grande» ("too big").\n\nTry `let adivinanza = 42;` and press "Run". My bolts bet you win.',
  },
};

// ── El compilador de verdad ────────────────────────────────────────────────────────────────────────────────────────
const temporal = () => mkdtempSync(path.join(tmpdir(), 'dbv-capturas-'));

/** Como `runner_run`: compila con las mismas opciones que `src-tauri/src/runner.rs` y, si compila, lo ejecuta. */
function ejecutar(codigo, tests) {
  const dir = temporal();
  writeFileSync(path.join(dir, 'main.rs'), codigo);
  const programa = path.join(dir, process.platform === 'win32' ? 'main.exe' : 'main');
  const c = spawnSync('rustc', ['--edition', '2024', '--color', 'never', '-o', programa, 'main.rs', ...(tests ? ['--test'] : [])], { cwd: dir, encoding: 'utf8' });
  const base = { timedOut: false, cancelled: false, truncated: false, limitSecs: 10, live: false };
  if (c.status !== 0) return { ...base, success: false, phase: 'compile', stdout: '', stderr: c.stderr, exitCode: c.status };
  const r = spawnSync(programa, [], { cwd: dir, encoding: 'utf8' });
  return { ...base, success: r.status === 0, phase: 'run', stdout: r.stdout, stderr: r.stderr, exitCode: r.status };
}

/** Como `runner_clippy`: clippy sin ejecutar nada, con un `main` vacío si no lo hay. */
function clippy(codigo) {
  const dir = temporal();
  const fuente = codigo.includes('fn main') ? codigo : `${codigo}\n\nfn main() {}\n`;
  writeFileSync(path.join(dir, 'main.rs'), fuente);
  const r = spawnSync('clippy-driver', ['--edition', '2024', '--color', 'never', '--crate-type', 'bin', '--crate-name', 'comprobar', '--emit=metadata', '--out-dir', dir, '-A', 'dead_code', 'main.rs'], { cwd: dir, encoding: 'utf8' });
  return { ok: r.status === 0, diagnostics: r.stderr };
}

const explicar = (codigo) => spawnSync('rustc', ['--explain', codigo], { encoding: 'utf8' }).stdout.trim();

// ── Escenas ────────────────────────────────────────────────────────────────────────────────────────────────────────
const esperar = (h, condicion, ms = 8000) => h.eval(`for (let i = 0; i < ${ms / 100}; i++) { if (${condicion}) return true; await new Promise((r) => setTimeout(r, 100)); } return false;`);
const boton = (dentro, re) => `[...document.querySelectorAll('${dentro} button')].find((b) => ${re}.test(b.textContent))`;
const pulsar = (h, dentro, re) => h.eval(`const b = ${boton(dentro, re)}; if (!b) throw new Error('sin botón ${String(re).replace(/'/g, '')} en ${dentro}'); b.click(); return true;`);
const ENTRADA_IA = (texto) => `const i = document.querySelector('.ai-panel__input'); i.value = ${JSON.stringify(texto)}; i.dispatchEvent(new Event('input', { bubbles: true }));`;

/** Abre un capítulo por su id desde el índice y espera a que se pinte. */
async function abrirCapitulo(h, id) {
  await h.eval(`const b = document.querySelector('#indice [data-capitulo="${id}"]'); if (!b) throw new Error('sin el capítulo ${id} en el índice'); b.click(); return true;`);
  await esperar(h, `document.querySelectorAll('#capitulo .bloque').length > 3`);
  await h.sleep(1200);
}
/** Desplaza solo el panel que contiene el elemento (no la ventana), dejándolo a `margen` px de su borde superior. */
const llevarA = (h, selector, margen = 24) => h.eval(`const n = ${selector}; if (!n) throw new Error('no está: ${selector.replace(/'/g, '')}'); const p = n.closest('.panel-cuerpo') ?? n.closest('.panel'); p.scrollTop += n.getBoundingClientRect().top - p.getBoundingClientRect().top - ${margen}; return true;`);
const cerrarIndice = (h) => h.eval(`const b = document.querySelector('.mode-switcher__button[data-panel="indice"]'); if (b.getAttribute('aria-pressed') === 'true') b.click(); return true;`);
/** Espera a que salga el aviso flotante (lo pone la petición MCP) y a que se vaya, para que no tape la captura. */
async function sinAviso(h) {
  await esperar(h, `document.querySelector('#app-toast:not(.hidden)')`, 3000);
  await esperar(h, `!document.querySelector('#app-toast:not(.hidden)')`, 9000);
}
const decir = (h, quien, animacion, frase) => h.eval(`window.__personajes?.actuar(${JSON.stringify(quien)}, ${JSON.stringify(animacion)}, ${JSON.stringify(frase)}); return true;`);

const ESCENAS = [
  {
    n: '01', nombre: 'portada',
    texto: { es: 'Portada: el progreso, el repaso de hoy y «¿De qué lenguaje vienes?»', en: 'Home: progress, today\'s review and "Which language do you come from?"' },
    async hacer(h) {
      await esperar(h, `document.querySelector('.portada__repaso')`);
      await h.sleep(2500);
      // El bocadillo del Profesor taparía el texto del repaso (los bocadillos son temporales): queda el de Baby.
      await h.eval(`document.querySelector('.personajes-bocadillo--rust').hidden = true; return true;`);
    },
  },
  {
    n: '02', nombre: 'dialogo',
    texto: { es: 'Cada tema empieza con una charla entre el Profesor Rust y Baby Rust', en: 'Each topic includes a chat between Professor Rust and Baby Rust' },
    async hacer(h, idioma) {
      await abrirCapitulo(h, 'juego-adivinanza');
      await llevarA(h, `[...document.querySelectorAll('#capitulo .bloque')].find((b) => /${idioma === 'es' ? 'ojos cerrados' : 'eyes closed'}/.test(b.textContent))`, 120);
      await h.sleep(800);
    },
  },
  {
    n: '03', nombre: 'vengo-de',
    texto: { es: '«Vengo de…»: tu lenguaje al lado de Rust, con la salida real y la trampa típica', en: '"I come from…": your language next to Rust, with the real output and the classic trap' },
    async hacer(h) {
      await abrirCapitulo(h, 'juego-adivinanza');
      await llevarA(h, `document.querySelector('#capitulo .bloque-comparacion')`, 120);
      await h.sleep(600);
    },
  },
  {
    n: '04', nombre: 'reto-baby',
    texto: { es: 'Retos con respuesta inmediata… y Baby Rust riéndose cuando fallas', en: 'Challenges with instant feedback… and Baby Rust laughing when you miss' },
    async hacer(h) {
      await abrirCapitulo(h, 'ownership');
      await llevarA(h, `document.querySelector('#capitulo .bloque[data-id="ow-r1"]')`, 16);
      await h.eval(`const t = document.querySelector('#capitulo .bloque[data-id="ow-r1"]'); const op = [...t.querySelectorAll('label, button')].find((n) => /^\\s*(Compila|Compiles)\\s*$/.test(n.textContent)); (op?.querySelector('input') ?? op)?.click(); return Boolean(op);`);
      await pulsar(h, '#capitulo .bloque[data-id="ow-r1"]', /Comprobar|Check/);
      await h.sleep(2200);
    },
  },
  {
    n: '05', nombre: 'error-explicado',
    texto: { es: 'Los errores del compilador se pulsan: explicación oficial y dónde lo trata el curso', en: 'Compiler errors are clickable: the official explanation and where the course covers it' },
    async hacer(h, idioma) {
      await abrirCapitulo(h, 'ownership');
      await cerrarIndice(h);
      await h.sleep(300);
      await llevarA(h, `document.querySelector('#capitulo .bloque[data-id="ow-d1"]')`, 16);
      await h.eval(`window.__emit('mcp-request', { id: 'c1', tool: 'mostrar_en_editor', args: { titulo: ${JSON.stringify(idioma === 'es' ? 'Un dueño para cada valor' : 'One owner per value')}, codigo: ${JSON.stringify(MOVIDO[idioma])} } }); return true;`);
      await esperar(h, `!document.querySelector('#practica').classList.contains('hidden')`);
      await sinAviso(h);
      await h.sleep(800);
      await pulsar(h, '#practica', /^\s*(Ejecutar|Run)\s*$/);
      await esperar(h, `document.querySelector('#practica [role="log"] button')`);
      await h.eval(`document.querySelector('#practica [role="log"] button').click(); return true;`);
      await h.sleep(1500);
    },
  },
  {
    n: '06', nombre: 'tutor-pista',
    texto: { es: 'El tutor de IA da una pista, no la solución, y cita el error exacto', en: 'The AI tutor gives a hint, not the solution, and quotes the exact error' },
    async hacer(h, idioma) {
      await ESCENAS[4].hacer(h, idioma);
      await pulsar(h, '#practica', /tutor/i);
      await esperar(h, `document.querySelector('.ai-msg--assistant')?.textContent.length > 40`);
      // Al abrirse el panel de la IA el capítulo se estrecha y se recoloca: se vuelve al diagrama.
      await llevarA(h, `document.querySelector('#capitulo .bloque[data-id="ow-d1"]')`, 16);
      await h.sleep(1500);
    },
  },
  {
    n: '07', nombre: 'tutor-explica',
    texto: { es: 'Si tu código ya funciona, el tutor te lo explica en vez de darte otra pista', en: 'If your code already works, the tutor explains it instead of giving you another hint' },
    async hacer(h) {
      await abrirCapitulo(h, 'juego-adivinanza');
      await cerrarIndice(h);
      await llevarA(h, `document.querySelector('#capitulo .btn-chip--primario[data-codigo="ja-c2"]')`, 300);
      await h.eval(`const b = document.querySelector('#capitulo .btn-chip--primario[data-codigo="ja-c2"]'); if (!b) throw new Error('sin el ejemplo ja-c2'); b.click(); return true;`);
      await esperar(h, `!document.querySelector('#practica').classList.contains('hidden')`);
      await h.sleep(600);
      await pulsar(h, '#practica', /^\s*(Ejecutar|Run)\s*$/);
      await esperar(h, `/(Demasiado grande|Too big)/.test(document.querySelector('#practica [role="log"]')?.textContent ?? '')`);
      await h.sleep(400);
      await pulsar(h, '#practica', /explique|explain/i);
      await esperar(h, `document.querySelector('.ai-msg--assistant')?.textContent.length > 40`);
      await h.sleep(1500);
    },
  },
  {
    n: '08', nombre: 'clippy-comparar',
    texto: { es: 'Al resolver un ejercicio: consejos de clippy y tu código al lado de la solución', en: 'When you solve an exercise: clippy tips and your code next to the solution' },
    async hacer(h, idioma) {
      await abrirCapitulo(h, 'juego-adivinanza');
      await cerrarIndice(h);
      await llevarA(h, `document.querySelector('#capitulo .bloque[data-id="ja-e1"]')`, 16);
      await pulsar(h, '#capitulo .bloque[data-id="ja-e1"]', /editor/i);
      await esperar(h, `!document.querySelector('#practica').classList.contains('hidden')`);
      await h.sleep(600);
      await pulsar(h, '#practica', /^\s*(Ejecutar|Run)\s*$/);
      await esperar(h, `!document.querySelector('#practica .practica-clippy').classList.contains('hidden')`);
      await pulsar(h, '#practica .practica-clippy', /clippy/i);
      await esperar(h, `document.querySelector('.practica-clippy__texto')`);
      await pulsar(h, '#practica .practica-clippy', /solución|solution/i);
      await esperar(h, `!document.querySelector('.practica-comparar').classList.contains('hidden')`);
      await h.sleep(800);
    },
  },
  {
    n: '09', nombre: 'ejercicio-ia',
    texto: { es: 'Tu agente de IA propone ejercicios nuevos por MCP; la app comprueba que compilan', en: 'Your AI agent proposes new exercises over MCP; the app checks that they compile' },
    async hacer(h, idioma) {
      await abrirCapitulo(h, 'ownership');
      await cerrarIndice(h);
      await h.sleep(300);
      await llevarA(h, `document.querySelector('#capitulo .bloque[data-id="ow-e1"]')`, 16);
      await h.eval(`window.__emit('mcp-request', { id: 'c2', tool: 'proponer_ejercicio', args: ${JSON.stringify(EJERCICIO_IA[idioma])} }); return true;`);
      await esperar(h, `!document.querySelector('#practica').classList.contains('hidden')`);
      await h.sleep(800);
      await sinAviso(h);
      await decir(h, 'baby', 'laugh_01', idioma === 'es' ? '¡Este lo saco yo en diez segundos! ¿Y tú?' : 'I can do this one in ten seconds! Can you?');
      await h.sleep(1800);
    },
  },
  {
    n: '10', nombre: 'diagrama-memoria',
    texto: { es: 'Diagramas de memoria paso a paso, en diez temas de color', en: 'Step-by-step memory diagrams, in ten colour themes' },
    tema: 'light',
    async hacer(h) {
      await abrirCapitulo(h, 'ownership');
      await llevarA(h, `document.querySelector('#capitulo .bloque[data-id="ow-d1"]')`, 120);
      await pulsar(h, '#capitulo .bloque[data-id="ow-d1"]', /siguiente|next/i);
      await h.sleep(900);
    },
  },
];

// ── El navegador ───────────────────────────────────────────────────────────────────────────────────────────────────
function simulacion(idioma, reales) {
  const conexion = { id: 'c1', name: 'Ollama · qwen3:8b', provider: 'ollama', baseUrl: 'http://localhost:11434', model: 'qwen3:8b', hasKey: false, contextTokens: 32768, supportsTools: true, supportsImages: false };
  const extra = JSON.stringify({
    ai_connections: { connections: [conexion], active: 'c1', showAi: true },
    ai_providers: [{ provider: 'ollama', baseUrl: 'http://localhost:11434', cloud: false, contextTokens: 32768, maxOutputTokens: 4096 }],
    ai_model_info: null,
    ai_detect: { servers: [{ provider: 'ollama', running: true, models: ['qwen3:8b'] }], tools: [] },
    ai_list_files: [],
    ai_project_state_load: null,
    ai_project_state_save: null,
    runner_detect: { path: 'C:/Users/alumno/.cargo/bin/rustc.exe', version: 'rustc 1.100.0' },
    runner_has_cargo: true,
    exercise_workspace: 'C:/ejercicios',
    mcp_reply: null,
  });
  const custom = `((cmd, args) => {
    const reales = ${JSON.stringify(reales)};
    if (cmd === 'runner_run') return (reales.ejecuciones.find((e) => args.code.includes(e.marca)) ?? reales.ejecuciones[0]).resultado;
    if (cmd === 'runner_explain') return reales.explicacion;
    if (cmd === 'runner_clippy') return reales.clippy;
    if (cmd === 'mcp_check_exercise') return { ok: true, diagnostics: '' };
    if (cmd !== 'ai_chat') return undefined;
    window.__chat.push(args);
    const ultimo = JSON.stringify(args.request.messages.at(-1) ?? '');
    const texto = /(ya funciona|already works)/.test(ultimo) ? reales.respuestas.explica : reales.respuestas.pista;
    const trozos = texto.match(/[\\s\\S]{1,24}/g);
    trozos.forEach((t, i) => setTimeout(() => window.__emit('ai-stream', { requestId: args.requestId, type: 'text', text: t }), 20 + i * 6));
    setTimeout(() => window.__emit('ai-stream', { requestId: args.requestId, type: 'done', stopReason: 'end_turn' }), 40 + trozos.length * 6);
    return null;
  })`;
  return { extra, custom };
}

/** Progreso de un alumno a mitad de curso, con un reto para repasar hoy (REQ-36). */
function progresoDeEjemplo() {
  const ahora = Date.now();
  const capitulos = ['introduccion', 'primeros-pasos', 'juego-adivinanza', 'conceptos-comunes', 'ownership', 'estructuras'];
  return {
    version: 2,
    visitados: Object.fromEntries(capitulos.map((c, i) => [c, ahora - (10 - i) * 86400000])),
    hechos: Object.fromEntries(['intro-r1', 'pp-r1', 'pp-r2', 'ja-r1', 'ja-r2', 'ja-r3', 'ja-r4', 'cc-r1', 'cc-r2', 'ow-r2'].map((id) => [id, { fecha: ahora - 86400000 }])),
    codigos: { 'ja-e1': PISTA_ALUMNO.es }, // lo que el alumno escribió en el ejercicio (se abre con su código)
    repaso: { 'ow-r1': { paso: 0, proxima: ahora - 3600000, capitulo: 'ownership' } },
  };
}

async function capturar(escena, idioma, reales) {
  const { extra, custom } = simulacion(idioma, reales);
  const h = await launch({ appDir: path.join(ROOT, 'src').replace(/\\/g, '/'), docPath: 'C:/curso/notas.md', docContent: '', extraInvoke: extra, customInvoke: custom, width: ANCHO, height: ALTO, port: 9555 });
  try {
    await h.viewport(ANCHO, ALTO, ESCALA);
    const estado = {
      'dbv-rust-course:lang': idioma,
      'dbv-rust-course:theme': escena.tema ?? 'dark',
      'dbv-rust-course.vengo-de': escena.n === '03' ? 'javascript' : 'python',
      'dbv-rust-course.personajes': 'animados',
      'dbv-ejecutor': 'local',
      'dbv-rust-course.progreso': JSON.stringify(progresoDeEjemplo()),
    };
    await h.eval(`localStorage.clear(); for (const [k, v] of Object.entries(${JSON.stringify(estado)})) localStorage.setItem(k, v); return true;`);
    await h.reload();
    await h.viewport(ANCHO, ALTO, ESCALA);
    await esperar(h, `window.__personajes?.motor?.()`, 15000);
    await escena.hacer(h, idioma);
    // Un foco o un scrollIntoView pueden desplazar la ventana entera: se deja como la ve el alumno.
    await h.eval(`window.scrollTo(0, 0); for (const p of document.querySelectorAll('.panel')) for (let n = p.parentElement; n; n = n.parentElement) n.scrollTop = 0; return true;`);
    await h.sleep(300);
    const fichero = path.join(SALIDA, `${escena.n}-${escena.nombre}${idioma === 'en' ? '_en' : ''}.png`);
    await h.screenshot(fichero);
    const errores = h.errors().filter((e) => !/mcp_reply|favicon/.test(e));
    console.log(`  ${errores.length ? 'AVISO' : 'ok   '} ${path.relative(ROOT, fichero)}${errores.length ? ' — ' + errores.slice(0, 2).join(' | ') : ''}`);
  } finally {
    await h.close();
  }
}

if (!findEdge()) {
  console.error('Hace falta Edge o Chromium (EDGE_PATH).');
  process.exit(1);
}
async function main() {
  if (!existsSync(path.join(ROOT, 'src/curso/indice.json'))) {
    console.error('Primero construye el curso: npm run curso');
    process.exit(1);
  }
  mkdirSync(SALIDA, { recursive: true });
  for (const idioma of IDIOMAS) {
    const manifiesto = JSON.parse(readFileSync(path.join(ROOT, `src/curso/${idioma}/juego-adivinanza/manifest.json`), 'utf8'));
    const ejemplo = manifiesto.bloques.flatMap((b) => b.codigos ?? []).find((c) => c.id === 'ja-c2').codigo;
    const ejercicio = manifiesto.bloques.find((b) => b.id === 'ja-e1');
    const reales = {
      ejecuciones: [
        { marca: 'Ordering::Equal => println', resultado: ejecutar(ejemplo, false) },
        { marca: idioma === 'es' ? 'let copia = saludo' : 'let copy = greeting', resultado: ejecutar(MOVIDO[idioma], false) },
        { marca: '#[test]', resultado: ejecutar(`${PISTA_ALUMNO.es}\n${ejercicio.tests}`, true) },
      ],
      explicacion: explicar('E0382'),
      clippy: clippy(PISTA_ALUMNO.es),
      respuestas: RESPUESTAS[idioma],
    };
    console.log(`Capturas (${idioma}) en ${path.relative(ROOT, SALIDA)}:`);
    for (const escena of ESCENAS.filter((e) => !SOLO || e.n === SOLO)) {
      try {
        await capturar(escena, idioma, reales);
      } catch (error) {
        console.log(`  FALLA ${escena.n}-${escena.nombre} (${idioma}): ${error.message}`);
      }
    }
  }
}

// Solo se ejecuta como programa: importarlo (p. ej. para leer ESCENAS) no lanza el navegador.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();

export { ESCENAS };
