// =============================================================================
// dbv-rust-course — Tests de la propagación a las apps derivadas
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Ejecuta `scripts/sync-ai.mjs` contra una app de mentira en una carpeta temporal.
//
// @spec RF-12

import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';

const ROOT = process.cwd();
const CONFIG = "globalThis.DBV_THEME_CONFIG = { storageKey: 'mi-app' };\n";
let app;

const file = (name) => join(app, 'src/theme', name);
function sync(mode) {
  const run = spawnSync(process.execPath, [resolve(ROOT, 'scripts/sync-ai.mjs'), mode, app, '--name', 'Mi app'], { encoding: 'utf8' });
  return { status: run.status, out: run.stdout.replaceAll('\\', '/') };
}

beforeEach(() => {
  app = mkdtempSync(join(tmpdir(), 'dbv-sync-'));
  cpSync(join(ROOT, 'src'), join(app, 'src'), { recursive: true });
  cpSync(join(ROOT, 'src-tauri/src'), join(app, 'src-tauri/src'), { recursive: true });
  cpSync(join(ROOT, 'tests'), join(app, 'tests'), { recursive: true });
  writeFileSync(file('themeConfig.js'), CONFIG);
  sync('--apply');
});
afterEach(() => rmSync(app, { recursive: true, force: true }));

it('una copia sin tocar se da por buena', () => {
  expect(sync('--check').status).toBe(0);
});

it('--check detecta una copia cambiada y --apply la repara sin tocar themeConfig.js', () => {
  const good = readFileSync(file('theme.css'), 'utf8');
  writeFileSync(file('theme.css'), `${good}.dbv-theme { color: red; }\n`);
  rmSync(file('themeDialog.js'));
  const check = sync('--check');
  expect(check.status).toBe(2);
  expect(check.out).toMatch(/DIVERGENTE\]\s+src\/theme\/theme\.css/);
  expect(check.out).toMatch(/FALTA\]\s+src\/theme\/themeDialog\.js/);
  expect(sync('--apply').status).toBe(0);
  expect(readFileSync(file('theme.css'), 'utf8')).toBe(good.replace(/\r\n/g, '\n'));
  expect(readFileSync(file('themeConfig.js'), 'utf8')).toBe(CONFIG);
});

it('a una app que no lo ha adoptado no se le copia', () => {
  rmSync(join(app, 'src/theme'), { recursive: true });
  const run = sync('--apply');
  expect(run.out).toContain('[SIN ADOPTAR]');
  expect(existsSync(file('themes.js'))).toBe(false);
});

it('el foco de los diálogos se repara en la app que lo tiene y no se impone a la que no', () => {
  const script = join(app, 'src/a11y/dialogFocus.js');
  const good = readFileSync(script, 'utf8');
  writeFileSync(script, `${good}// cambiado\n`);
  expect(sync('--check').out).toMatch(/DIVERGENTE\]\s+src\/a11y\/dialogFocus\.js/);
  sync('--apply');
  expect(readFileSync(script, 'utf8')).toBe(good.replace(/\r\n/g, '\n'));
  rmSync(script);
  sync('--apply');
  expect(existsSync(script)).toBe(false);
});

it('avisa si la app no carga el menú, o lo carga antes que su configuración', () => {
  const html = join(app, 'src/index.html');
  const good = readFileSync(html, 'utf8');
  writeFileSync(html, good.replace('theme/themeDialog.js', 'x.js'));
  expect(sync('--check').out).toMatch(/REVISAR.*theme\/themeDialog\.js/);
  writeFileSync(html, good.replace('theme/themeConfig.js', 'TMP').replace('theme/themes.js', 'theme/themeConfig.js').replace('TMP', 'theme/themes.js'));
  expect(sync('--check').out).toMatch(/REVISAR.*antes que/);
});
