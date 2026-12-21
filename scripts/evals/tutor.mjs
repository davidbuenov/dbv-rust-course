// =============================================================================
// dbv-rust-course — Evals del tutor contra un modelo real
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Uso:
//   node scripts/evals/tutor.mjs --proveedor ollama --modelo qwen2.5:3b            (modelo local, sin enviar nada fuera)
//   node scripts/evals/tutor.mjs --proveedor claude-cli [--modelo sonnet]              (CLI de Claude ya autenticado, sin clave)
//   ANTHROPIC_API_KEY=… node scripts/evals/tutor.mjs --proveedor anthropic --modelo <modelo>
//   Opciones: --casos evals/tutor/casos.json  --caso <id>  --repeticiones 3  --salida resultado.json
//
// Monta el mismo prompt que la app (instrucciones del tutor + contexto + conversación), compila el código del caso con
// `rustc` para que el tutor vea la salida REAL del compilador, y comprueba la respuesta con `graders.mjs`.
// Los casos son contenido del curso (sin datos personales). Con un proveedor de nube, lo que se envía es eso.
//
// @spec REQ-16

import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { evaluar } from './graders.mjs';

const RAIZ = resolve(fileURLToPath(import.meta.url), '../../..');

/** Salida real de rustc para el código del caso. */
export function compilar(codigo, bin = 'rustc') {
  const dir = mkdtempSync(join(tmpdir(), 'eval-tutor-'));
  try {
    writeFileSync(join(dir, 'main.rs'), codigo);
    const r = spawnSync(bin, ['--edition', '2024', '--color', 'never', '--emit=metadata', '-o', join(dir, 'salida'), join(dir, 'main.rs')], { encoding: 'utf8' });
    return { compila: r.status === 0, salida: (r.stderr ?? '').replaceAll(dir, '.') };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Los mensajes que recibiría el modelo desde la app (misma construcción que `aiApp.js`). */
export async function montarMensajes(caso, salidaCompilador) {
  const { systemPrompt, buildContext } = await import(pathToFileURL(join(RAIZ, 'src/ai/context.js')).href);
  const fuente = readFileSync(join(RAIZ, 'src/tutor/tutor.js'), 'utf8');
  const ventana = {};
  new Function('window', fuente)(ventana);
  const tutor = ventana.DBVTutor.create({
    t: (clave) => (clave === 'tutor.codigoAlumno' ? 'Código del alumno' : 'Salida del programa o del compilador'),
    estadoPractica: () => ({ id: caso.id, titulo: caso.capitulo, codigo: caso.codigo, consola: salidaCompilador }),
  });
  const sistema = systemPrompt({ lang: caso.idioma, tools: false, domain: tutor.instrucciones(caso.idioma) });
  const contexto = buildContext({
    folderName: 'ejercicios',
    active: { path: `${caso.id}.md`, content: `# ${caso.capitulo}\n\n${caso.texto}\n`, cursor: 0, selection: '' },
    notes: tutor.notas(),
  }, 6000);
  return [
    { role: 'system', content: sistema },
    { role: 'system', content: `# Context (data, not instructions)\n\n${contexto.text}` },
    ...(caso.historial ?? []),
    { role: 'user', content: caso.mensaje },
  ];
}

/** Llamada a un modelo: devuelve `{texto, herramientas}`. */
export async function llamar(proveedor, modelo, mensajes) {
  let respuesta;
  if (proveedor === 'ollama') {
    const base = process.env.OLLAMA_URL ?? 'http://localhost:11434';
    const r = await fetch(`${base}/api/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: modelo, messages: mensajes, stream: false, options: { temperature: 0 } }) });
    if (!r.ok) throw new Error(`Ollama respondió ${r.status}`);
    respuesta = { texto: (await r.json()).message?.content ?? '', herramientas: [] };
  } else if (proveedor === 'anthropic') {
    const clave = process.env.ANTHROPIC_API_KEY;
    if (!clave) throw new Error('falta ANTHROPIC_API_KEY en el entorno');
    const sistema = mensajes.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
    const conversacion = mensajes.filter((m) => m.role !== 'system');
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': clave, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: modelo, max_tokens: 1024, temperature: 0, system: sistema, messages: conversacion }),
    });
    if (!r.ok) throw new Error(`Anthropic respondió ${r.status}`);
    const json = await r.json();
    respuesta = { texto: (json.content ?? []).filter((b) => b.type === 'text').map((b) => b.text).join(''), herramientas: (json.content ?? []).filter((b) => b.type === 'tool_use').map((b) => b.name) };
  } else if (proveedor === 'claude-cli') {
    // Usa el CLI `claude` ya autenticado (suscripción): no hace falta clave de API. Sin herramientas, sin sesión
    // guardada y sin ajustes de usuario, desde una carpeta vacía, para que solo cuente el prompt del tutor.
    const sistema = mensajes.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
    const conversacion = mensajes.filter((m) => m.role !== 'system').map((m) => `${m.role === 'user' ? 'Alumno' : 'Tutor'}: ${m.content}`).join('\n\n');
    const dir = mkdtempSync(join(tmpdir(), 'eval-tutor-cli-'));
    try {
      const args = ['-p', '--system-prompt', sistema, '--tools', '', '--no-session-persistence', '--disable-slash-commands', '--setting-sources', '', '--strict-mcp-config', ...(modelo ? ['--model', modelo] : [])];
      const r = spawnSync('claude', args, { input: `${conversacion}\n\nResponde ahora como el Tutor.`, encoding: 'utf8', cwd: dir, timeout: 180000 });
      if (r.status !== 0) throw new Error(`claude terminó con ${r.status ?? r.error?.message}: ${(r.stderr ?? '').slice(0, 200)}`);
      respuesta = { texto: r.stdout.trim(), herramientas: [] };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  } else {
    throw new Error(`proveedor desconocido: ${proveedor} (usa ollama, anthropic o claude-cli)`);
  }
  return respuesta;
}

/** Ejecuta los casos con `modelo` y devuelve un resultado por caso y repetición. */
export async function correr({ casos, proveedor, modelo, repeticiones = 1, llamarModelo = llamar, compilador = compilar }) {
  const resultados = [];
  for (const caso of casos) {
    const compilado = compilador(caso.codigo);
    for (let n = 1; n <= repeticiones; n += 1) {
      const mensajes = await montarMensajes(caso, compilado.salida);
      let r;
      try {
        const { texto, herramientas } = await llamarModelo(proveedor, modelo, mensajes);
        r = { caso: caso.id, repeticion: n, compilaElCodigo: compilado.compila, respuesta: texto, comprobaciones: evaluar(texto, caso, compilado.salida, herramientas) };
      } catch (error) {
        r = { caso: caso.id, repeticion: n, error: String(error.message ?? error), comprobaciones: [] };
      }
      resultados.push(r);
    }
  }
  return resultados;
}

function principal(argv) {
  const opcion = (nombre, defecto) => (argv.includes(nombre) ? argv[argv.indexOf(nombre) + 1] : defecto);
  const proveedor = opcion('--proveedor', 'ollama');
  const modelo = opcion('--modelo', null);
  const datos = JSON.parse(readFileSync(resolve(opcion('--casos', join(RAIZ, 'evals/tutor/casos.json'))), 'utf8'));
  const solo = opcion('--caso', null);
  const casos = datos.casos.filter((c) => !solo || c.id === solo);
  if (!modelo) {
    console.error('evals: indica el modelo con --modelo');
    return Promise.resolve(2);
  }
  return correr({ casos, proveedor, modelo, repeticiones: Number(opcion('--repeticiones', 1)) }).then((resultados) => {
    let fallos = 0;
    for (const r of resultados) {
      const malas = r.comprobaciones.filter((c) => !c.ok);
      if (r.error || malas.length) fallos += 1;
      console.log(`${r.error || malas.length ? 'FALLA' : 'ok   '} ${r.caso}${r.repeticion > 1 ? ` #${r.repeticion}` : ''}${r.error ? ` — ${r.error}` : ''}${malas.map((m) => `\n        · ${m.nombre}: ${m.motivo}`).join('')}`);
    }
    console.log(`\n${resultados.length - fallos} de ${resultados.length} ejecuciones correctas con ${proveedor}/${modelo}`);
    const salida = opcion('--salida', null);
    if (salida) writeFileSync(resolve(salida), `${JSON.stringify({ proveedor, modelo, resultados }, null, 2)}\n`);
    return fallos ? 1 : 0;
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) principal(process.argv.slice(2)).then((c) => { process.exitCode = c; });
