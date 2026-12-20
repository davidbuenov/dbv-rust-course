#!/usr/bin/env node
// =============================================================================
// dbv-rust-course — Sincronización de lo común a las apps DBV: IA y menú de temas
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Uso:
//   node scripts/sync-ai.mjs --check ../dbv-unreal-ai
//   node scripts/sync-ai.mjs --apply ../dbv-md-reader [--name "DBV Markdown Reader"]
//   node scripts/sync-ai.mjs --check-all ..     # todas las apps derivadas que haya dentro de una carpeta
//
// `--check-all` no necesita ninguna lista: revisa las carpetas cuyo `dbv-specs-ops/project.config.md` declara
// `- Deriva de: …/dbv-tauri-starter` y nombra aparte las que tienen estos ficheros y no lo declaran. Solo lee.
// Una diferencia no dice quién tiene razón: puede ser una mejora de la app que deba volver aquí.
//
// Garantiza que todas las aplicaciones de la familia DBV utilicen exactamente
// la misma implementación de referencia de conexión a IAs (Locales, Suscripción
// CLI/ACP con consulta real de modelos y niveles de razonamiento, y Nube por API)
// mantenida en `dbv-tauri-starter`, preservando la cabecera de cada repositorio.
//
// El menú «Temas y colores» (`src/theme/`) va con la IA, pero solo en las apps que ya lo han adoptado: las que
// tienen su `src/theme/themeConfig.js`. Ese fichero es de la app y aquí nunca se escribe.
//
// El foco de los diálogos (`src/a11y/dialogFocus.js`) va igual: solo en las apps que ya tienen ese fichero.
//
// Tres partes:
//   1. Ficheros canónicos: se copian tal cual (conservando la cabecera del destino).
//   2. Guía de usuario (`docs/IA.md`, `docs/IA.en.md` y `src/ai/guideContent.js`, el texto que
//      muestra la propia app con guide.js): se genera desde la plantilla de dbv-specs-ops con el
//      nombre visible de la app; lo que la app tenga en sus .md debajo de la marca
//      `<!-- dbv-ia:fin-guia-comun` es suyo y se conserva.
//   3. Puntos de integración: lo que cada app adapta a mano (traducciones, registro de
//      comandos en `lib.rs`, `appInfo.js`, el puente de `aiApp.js`). Solo se comprueban y se
//      avisa de lo que falta; nunca se tocan.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Ficheros canónicos 100 % agnósticos del dominio de la aplicación que componen
 * el subsistema de detección, conexión y configuración de IAs y agentes ACP.
 */
export const CANONICAL_AI_CONNECTION_FILES = [
  'src-tauri/src/ai/detect.rs',
  'src-tauri/src/ai/connections.rs',
  'src-tauri/src/ai/acp.rs',
  'src-tauri/src/ai/commands.rs',
  'src-tauri/src/ai/attachments.rs',
  'src/ai/connectWizard.js',
  'src/ai/acpSession.js',
  'src/ai/backend.js',
  'src/ai/guide.js',
  'src/ai/markdown.js',
  // Desde la template-v0.8.0: modelos de los agentes (los importan acpSession.js y connectWizard.js) y lo que el
  // panel enseña mientras trabaja la IA (estado, actividad agrupada y fallos que el agente escribe como respuesta).
  'src/ai/agentModels.js',
  'src/ai/agentFailure.js',
  'src/ai/workStatus.js',
  'src/ai/activityLog.js',
  // Imágenes y documentos adjuntos a la conversación.
  'src/ai/attachments.js',
  'tests/ai/connectWizard.test.js',
  'tests/ai/acp.test.js',
  'tests/ai/attachments.test.js',
  'tests/ai/guide.test.js',
];

/** Menú «Temas y colores»: el mismo en todas las apps. */
export const CANONICAL_THEME_FILES = [
  'src/theme/themes.js',
  'src/theme/themeStrings.js',
  'src/theme/themeDialog.js',
  'src/theme/theme.css',
  'tests/theme/themes.test.js',
  'tests/theme/themeDialog.test.js',
];

/** Accesibilidad común: el foco de los diálogos. */
export const CANONICAL_A11Y_FILES = ['src/a11y/dialogFocus.js', 'tests/a11y/dialogFocus.test.js'];

/** Lo propio de cada app (claves de `localStorage`, tema por defecto…). Que exista es lo que indica que adoptó el menú. */
export const THEME_CONFIG_FILE = 'src/theme/themeConfig.js';

/** Guías de usuario generadas desde la plantilla común de dbv-specs-ops. */
export const USER_GUIDES = [
  { lang: 'es', doc: 'docs/IA.md', template: 'dbv-specs-ops/docs/templates/IA.template.md', title: /^# 🤖 Usar una IA con (.+)$/m },
  { lang: 'en', doc: 'docs/IA.en.md', template: 'dbv-specs-ops/docs/templates/IA.en.template.md', title: /^# 🤖 Using an AI with (.+)$/m },
];

/** Texto de la guía que muestra la propia app (`guide.js`): se genera, como las guías, con el nombre de la app. */
export const GUIDE_CONTENT_FILE = 'src/ai/guideContent.js';

/** Marca que cierra la parte común de la guía; lo de debajo es propio de cada app. */
export const GUIDE_END_MARKER = '<!-- dbv-ia:fin-guia-comun';

/** Fragmentos que el puente de cada app (`aiApp.js`) debe contener para que funcione lo canónico. */
const BRIDGE_SNIPPETS = [
  { snippet: 'reasoningEffort', why: 'pasar el modelo y el razonamiento elegidos con ⚙️ al lanzar el agente' },
  { snippet: 'pickPermissionMode', why: 'abrir la sesión en un modo que pida permiso: sin él, Claude Code edita sin preguntar' },
  { snippet: 'autonomy', why: 'ofrecer el nivel de autonomía; cada app elige cuáles (referencia: src/ai/autonomy.js)' },
  { snippet: 'userMessage', why: 'enviar las imágenes adjuntas solo a los modelos que las ven (attachments.js)' },
  { snippet: 'onAuthenticate', why: 'avisar en el panel cuando el agente pide iniciar sesión' },
];

/** Referencia que cada app ADAPTA (qué niveles ofrece es decisión suya): no es canónica y nunca se copia encima. */
export const ADAPTED_FILES = ['src/ai/autonomy.js'];

/** Claves que usa ese puente (no están en los ficheros canónicos, así que no se deducen solas). */
const BRIDGE_KEYS = ['ai.agentSigningIn'];

/** Estilos que el `ai.css` de cada app debe tener para lo canónico. */
const CSS_SNIPPETS = [
  { snippet: '.ai-guide', why: 'la ventana de la guía (guide.js)' },
  { snippet: '.ai-status', why: 'el indicador de si la IA trabaja (workStatus.js)' },
  { snippet: '.ai-chip__thumb', why: 'la miniatura de una imagen adjunta' },
  { snippet: '.ai-act', why: 'la actividad agrupada por acción (activityLog.js)' },
];

function splitHeaderAndBody(content) {
  const normalized = content.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  // Cabecera estándar de 6 líneas (// === ... // ===)
  if (lines.length >= 6 && lines[0].startsWith('// ===') && lines[5].startsWith('// ===')) {
    return {
      header: lines.slice(0, 6).join('\n'),
      body: lines.slice(6).join('\n'),
    };
  }
  return { header: '', body: normalized };
}

function resolveTargetFile(targetRoot, relPath) {
  const direct = path.join(targetRoot, relPath);
  if (fs.existsSync(direct)) return direct;
  // En dbv-typst-editor los tests de IA viven en src/ai/*.test.js
  if (relPath.startsWith('tests/ai/')) {
    const inSrc = path.join(targetRoot, 'src/ai', path.basename(relPath));
    if (fs.existsSync(inSrc)) return inSrc;
  }
  return direct;
}

const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : null);

/** Parte común y parte propia de una guía (la propia empieza en la línea siguiente a la marca). */
export function splitGuide(text) {
  const at = text.indexOf(GUIDE_END_MARKER);
  if (at < 0) return { common: text, own: null };
  const lineEnd = text.indexOf('\n', at);
  const end = lineEnd < 0 ? text.length : lineEnd + 1;
  return { common: text.slice(0, end), own: text.slice(end) };
}

/** Nombre visible de la app: `--name`, el título de su guía actual o el `Name` de `project.config.md`. */
function appName(targetRoot, explicit) {
  if (explicit) return explicit;
  for (const guide of USER_GUIDES) {
    const match = read(path.join(targetRoot, guide.doc))?.match(guide.title);
    if (match) return match[1].trim();
  }
  const config = read(path.join(targetRoot, 'dbv-specs-ops/project.config.md'));
  return config?.match(/^- \*\*Name:\*\* (.+)$/m)?.[1].trim() ?? null;
}

function syncCanonicalFiles(targetRoot, mode, files) {
  let diverged = 0;
  for (const relPath of files) {
    const srcFile = path.join(ROOT, relPath);
    const dstFile = resolveTargetFile(targetRoot, relPath);
    const srcContent = fs.readFileSync(srcFile, 'utf8');
    const srcParts = splitHeaderAndBody(srcContent);

    if (!fs.existsSync(dstFile)) {
      diverged += 1;
      if (mode === 'apply') {
        fs.mkdirSync(path.dirname(dstFile), { recursive: true });
        fs.writeFileSync(dstFile, srcContent.replace(/\r\n/g, '\n'), 'utf8');
        console.log(`[CREADO]       ${path.relative(targetRoot, dstFile)}`);
      } else {
        console.log(`[FALTA]        ${path.relative(targetRoot, dstFile)}`);
      }
      continue;
    }

    const dstContent = fs.readFileSync(dstFile, 'utf8');
    const dstParts = splitHeaderAndBody(dstContent);
    if (srcParts.body === dstParts.body) {
      console.log(`[IDÉNTICO]     ${path.relative(targetRoot, dstFile)}`);
    } else {
      diverged += 1;
      if (mode === 'apply') {
        const header = dstParts.header || srcParts.header;
        const merged = header ? `${header}\n${srcParts.body}` : srcParts.body;
        fs.writeFileSync(dstFile, merged, 'utf8');
        console.log(`[ACTUALIZADO]  ${path.relative(targetRoot, dstFile)}`);
      } else {
        console.log(`[DIVERGENTE]   ${path.relative(targetRoot, dstFile)}`);
      }
    }
  }
  return diverged;
}

/** Texto de la guía para mostrarlo en la app: la parte común sin la línea de navegación entre `.md` ni la marca. */
export function guideForApp(common) {
  const lines = common.split('\n').filter((line) => !line.startsWith('> 🌐') && !line.startsWith(GUIDE_END_MARKER));
  return `${lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}

/** Módulo `guideContent.js` con la guía de cada idioma. */
function guideContentModule(name, texts) {
  return [
    '// =============================================================================',
    `// ${name} — Texto de la guía de conexión de IAs (lo muestra guide.js)`,
    '// GENERADO por scripts/sync-ai.mjs (dbv-tauri-starter) desde dbv-specs-ops/docs/templates/IA*.template.md:',
    '// no lo edites a mano; cambia la plantilla y vuelve a sincronizar.',
    '// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops',
    '// =============================================================================',
    '',
    `export const GUIDE = ${JSON.stringify(texts, null, 2)};`,
    '',
  ].join('\n');
}

function syncGuides(targetRoot, mode, name) {
  let diverged = 0;
  const texts = {};
  for (const guide of USER_GUIDES) {
    const template = read(path.join(ROOT, guide.template));
    if (template === null) {
      console.error(`No existe la plantilla ${guide.template} en dbv-tauri-starter.`);
      process.exit(1);
    }
    const common = template.replaceAll('{{APP_NAME}}', name);
    texts[guide.lang] = guideForApp(common);
    const dstFile = path.join(targetRoot, guide.doc);
    const current = read(dstFile);
    const parts = current === null ? null : splitGuide(current);
    if (parts && parts.own !== null && parts.common === common) {
      console.log(`[IDÉNTICO]     ${guide.doc}`);
      continue;
    }
    diverged += 1;
    if (mode === 'apply') {
      fs.mkdirSync(path.dirname(dstFile), { recursive: true });
      fs.writeFileSync(dstFile, common + (parts?.own ?? ''), 'utf8');
      const note = current !== null && parts.own === null ? ' (no tenía la marca: lo propio de la app que hubiera, recupéralo de git y ponlo debajo)' : '';
      console.log(`[${current === null ? 'CREADO' : 'ACTUALIZADO'}]${current === null ? '       ' : '  '}${guide.doc}${note}`);
    } else {
      console.log(`[${current === null ? 'FALTA' : 'DIVERGENTE'}]${current === null ? '        ' : '   '}${guide.doc}`);
    }
  }

  const module = guideContentModule(name, texts);
  const contentFile = path.join(targetRoot, GUIDE_CONTENT_FILE);
  const current = read(contentFile);
  if (current === module) {
    console.log(`[IDÉNTICO]     ${GUIDE_CONTENT_FILE}`);
  } else {
    diverged += 1;
    if (mode === 'apply') {
      fs.mkdirSync(path.dirname(contentFile), { recursive: true });
      fs.writeFileSync(contentFile, module, 'utf8');
      console.log(`[${current === null ? 'CREADO' : 'ACTUALIZADO'}]${current === null ? '       ' : '  '}${GUIDE_CONTENT_FILE}`);
    } else {
      console.log(`[${current === null ? 'FALTA' : 'DIVERGENTE'}]${current === null ? '        ' : '   '}${GUIDE_CONTENT_FILE}`);
    }
  }
  return diverged;
}

/** Copia o compara el menú de temas, si la app lo ha adoptado. */
function syncTheme(targetRoot, mode) {
  if (!fs.existsSync(path.join(targetRoot, THEME_CONFIG_FILE))) {
    console.log(`[SIN ADOPTAR]  la app no tiene ${THEME_CONFIG_FILE}: copia el de dbv-tauri-starter, pon las claves que ya usaba y repite`);
    return 0;
  }
  return syncCanonicalFiles(targetRoot, mode, CANONICAL_THEME_FILES);
}

/** Copia o compara la gestión del foco, si la app la ha adoptado. */
function syncA11y(targetRoot, mode) {
  const [script] = CANONICAL_A11Y_FILES;
  if (!fs.existsSync(path.join(targetRoot, script))) {
    console.log(`[SIN ADOPTAR]  la app no tiene ${script}: cópialo, cárgalo y llama a DBVDialogFocus.manage() con cada diálogo (mira src/main.js de dbv-tauri-starter)`);
    return 0;
  }
  return syncCanonicalFiles(targetRoot, mode, CANONICAL_A11Y_FILES);
}

/** Que la app cargue el menú, y su configuración antes que el catálogo. */
function checkTheme(targetRoot) {
  if (!fs.existsSync(path.join(targetRoot, THEME_CONFIG_FILE))) return [];
  const loaders = ['src/index.html', 'index.html', 'src/main.js', 'src/main.ts'].map((f) => read(path.join(targetRoot, f)) ?? '');
  const at = (file) => {
    // Con la comilla de cierre (`src="…"`, `import '…'`): que un comentario lo nombre no es cargarlo.
    const places = loaders.map((text) => text.search(new RegExp(`${file.replaceAll('.', '\\.')}["']`)));
    const found = places.findIndex((place) => place >= 0);
    return found < 0 ? null : found * 1e9 + places[found];
  };
  const missing = ['themeConfig.js', 'themes.js', 'themeStrings.js', 'themeDialog.js', 'theme.css'].filter((f) => at(`theme/${f}`) === null);
  const issues = missing.length ? [`la app no carga ${missing.map((f) => `theme/${f}`).join(', ')} (mira src/index.html de dbv-tauri-starter)`] : [];
  if (!missing.length && at('theme/themeConfig.js') > at('theme/themes.js')) issues.push('theme/themeConfig.js debe cargarse antes que theme/themes.js');
  return issues;
}

/** Lo que cada app adapta a mano: se comprueba y se avisa, nunca se toca. */
function checkIntegration(targetRoot) {
  const issues = [];
  const translationsFile = ['src/ai/translations.js', 'src/i18n.js'].map((f) => path.join(targetRoot, f)).find((f) => fs.existsSync(f));
  const translations = translationsFile ? read(translationsFile) : '';
  const usedKeys = new Set(BRIDGE_KEYS);
  for (const relPath of CANONICAL_AI_CONNECTION_FILES.filter((f) => f.startsWith('src/') && f.endsWith('.js'))) {
    for (const match of read(path.join(ROOT, relPath)).matchAll(/\bt\(\s*'([a-z]\w*\.[\w.]+)'/g)) usedKeys.add(match[1]);
  }
  const missingKeys = [...usedKeys].filter((key) => !translations.includes(`'${key}'`) && !translations.includes(`"${key}"`)).sort();
  if (missingKeys.length) issues.push(`traducciones sin las claves que usan los ficheros canónicos (añádelas en ES y EN): ${missingKeys.join(', ')}`);

  const libRs = read(path.join(targetRoot, 'src-tauri/src/lib.rs')) ?? '';
  const commands = [];
  for (const relPath of CANONICAL_AI_CONNECTION_FILES.filter((f) => f.endsWith('.rs'))) {
    for (const match of read(path.join(ROOT, relPath)).matchAll(/#\[tauri::command\]\s*pub (?:async )?fn (\w+)/g)) commands.push(match[1]);
  }
  const unregistered = commands.filter((name) => !new RegExp(`::${name}\\b`).test(libRs));
  if (unregistered.length) issues.push(`src-tauri/src/lib.rs no registra estos comandos en generate_handler!: ${unregistered.join(', ')}`);

  const needsAppInfo = CANONICAL_AI_CONNECTION_FILES.some((f) => f.endsWith('.js') && read(path.join(ROOT, f)).includes("'./appInfo.js'"));
  if (needsAppInfo && !fs.existsSync(path.join(targetRoot, 'src/ai/appInfo.js'))) {
    issues.push('falta src/ai/appInfo.js (exporta APP_NAME y DOCUMENT_KIND): lo importa acpSession.js');
  }

  const aiApp = read(path.join(targetRoot, 'src/ai/aiApp.js'));
  if (aiApp !== null) {
    for (const { snippet, why } of BRIDGE_SNIPPETS) {
      if (!aiApp.includes(snippet)) issues.push(`src/ai/aiApp.js no usa «${snippet}»: hace falta para ${why} (mira el de dbv-tauri-starter)`);
    }
  }

  const css = read(path.join(targetRoot, 'src/ai/ai.css'));
  if (css !== null) {
    for (const { snippet, why } of CSS_SNIPPETS) {
      if (!css.includes(snippet)) issues.push(`src/ai/ai.css no tiene los estilos «${snippet}» de ${why} (cópialos del de dbv-tauri-starter)`);
    }
  }

  issues.push(...checkTheme(targetRoot));

  for (const issue of issues) console.log(`[REVISAR]      ${issue}`);
  if (!issues.length) console.log('[INTEGRACIÓN]  traducciones, comandos registrados, appInfo.js, puente de aiApp.js y estilos correctos');
  return issues.length;
}

/** Carpetas de `parent` derivadas de este starter: las que lo declaran y las que solo lo parecen. */
export function findDerivedApps(parent) {
  const declared = [];
  const undeclared = [];
  for (const entry of fs.readdirSync(parent, { withFileTypes: true })) {
    const dir = path.join(parent, entry.name);
    if (!entry.isDirectory() || dir === ROOT) continue;
    const config = read(path.join(dir, 'dbv-specs-ops/project.config.md')) ?? '';
    const isStarter = read(path.join(dir, 'package.json'))?.includes('"name": "dbv-tauri-starter"');
    if (/^\s*- (?:\*\*)?Deriva de:(?:\*\*)? \S*dbv-tauri-starter\b/m.test(config.replace(/<!--[\s\S]*?-->/g, ''))) declared.push(dir);
    else if (!isStarter && fs.existsSync(path.join(dir, 'src-tauri/src/ai/acp.rs'))) undeclared.push(dir);
  }
  return { declared, undeclared };
}

/** Comprueba cada app en su propio proceso y resume. Devuelve el código de salida. */
function checkAll(parent) {
  const { declared, undeclared } = findDerivedApps(parent);
  let behind = 0;
  for (const dir of [...declared, ...undeclared]) {
    const result = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--check', dir], { encoding: 'utf8' });
    const problems = `${result.stdout}`.split('\n').filter((line) => /^\[(DIVERGENTE|FALTA|REVISAR)/.test(line));
    const failed = result.status !== 0;
    if (failed) behind += 1;
    console.log(`${failed ? '❌' : '✅'} ${path.basename(dir)}${undeclared.includes(dir) ? ' (no declara «Deriva de» en project.config.md)' : ''}`);
    for (const line of problems) console.log(`     ${line}`);
    if (failed && !problems.length) console.log(`     ${`${result.stderr}`.trim()}`);
  }
  console.log(`\n${declared.length + undeclared.length} app(s) derivada(s), ${behind} con diferencias.`);
  return behind ? 2 : 0;
}

function main() {
  const args = process.argv.slice(2);
  if (args[0] === '--check-all') {
    const parent = path.resolve(process.cwd(), args[1] ?? path.join(ROOT, '..'));
    if (!fs.existsSync(parent)) {
      console.error(`No existe la carpeta: ${parent}`);
      process.exit(1);
    }
    process.exit(checkAll(parent));
  }
  const mode = args.includes('--apply') ? 'apply' : 'check';
  const nameAt = args.indexOf('--name');
  const explicitName = nameAt >= 0 ? args[nameAt + 1] : null;
  const targetArg = args.find((a, i) => !a.startsWith('--') && i !== nameAt + 1);
  if (!targetArg) {
    console.error('Uso: node scripts/sync-ai.mjs [--check | --apply] <ruta-repositorio-destino> [--name "Nombre visible"]');
    process.exit(1);
  }
  const targetRoot = path.resolve(process.cwd(), targetArg);
  if (!fs.existsSync(targetRoot)) {
    console.error(`No existe el directorio destino: ${targetRoot}`);
    process.exit(1);
  }
  const name = appName(targetRoot, explicitName);
  if (!name) {
    console.error('No se pudo deducir el nombre visible de la app: pásalo con --name "Nombre".');
    process.exit(1);
  }

  console.log('— Ficheros canónicos');
  const diverged = syncCanonicalFiles(targetRoot, mode, CANONICAL_AI_CONNECTION_FILES);
  console.log('— Menú «Temas y colores»');
  const themes = syncTheme(targetRoot, mode);
  console.log('— Accesibilidad');
  const a11y = syncA11y(targetRoot, mode);
  console.log(`— Guía de usuario («${name}»)`);
  const guides = syncGuides(targetRoot, mode, name);
  console.log('— Puntos de integración (a mano)');
  const issues = checkIntegration(targetRoot);

  const different = diverged + themes + a11y + guides;
  if (mode === 'check' && different > 0) {
    console.error(`\n❌ ${different} fichero(s) difieren de la implementación canónica de dbv-tauri-starter.`);
    process.exit(2);
  }
  if (issues > 0) {
    console.error(`\n⚠️  ${issues} punto(s) de integración por revisar a mano (ver [REVISAR]).`);
    process.exit(3);
  }
  console.log(`\n✅ IA, menú de temas y foco: ${mode === 'apply' ? 'sincronizados' : 'verificados'} con dbv-tauri-starter.`);
}

main();
