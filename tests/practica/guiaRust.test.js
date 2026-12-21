// =============================================================================
// dbv-rust-course — Tests de la guía para instalar Rust
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// @spec REQ-24

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

new Function('window', readFileSync(resolve(process.cwd(), 'src/practica/guiaRust.js'), 'utf8'))(window);
const { guia, plataforma, URL_OFICIAL } = window.DBVGuiaRust;

const t = (clave, vars = {}) => Object.entries(vars).reduce((texto, [k, v]) => texto.replace(`{${k}}`, v), clave);

describe('guia de instalación de Rust', () => {
  it('reconoce la plataforma por el agente del navegador', () => {
    expect(plataforma('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)')).toBe('mac');
    expect(plataforma('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('windows');
    expect(plataforma('Mozilla/5.0 (X11; Linux x86_64)')).toBe('linux');
    expect(plataforma(undefined)).toBe('linux');
  });

  it('la única dirección es la página oficial de Rust', () => {
    expect(URL_OFICIAL).toBe('https://www.rust-lang.org/tools/install');
  });

  it('sin Rust: dice qué falta, deja claro que no instala y da los pasos de su plataforma', () => {
    const g = guia({ plataforma: 'windows', version: null, cargo: false }, t);
    expect(g.url).toBe(URL_OFICIAL);
    expect(g.texto).toContain('guia.estado');
    expect(g.texto).toContain('guia.noInstala');
    expect(g.texto).toContain('guia.paso2.windows');
    expect(g.texto).not.toContain('guia.paso2.mac');
    expect(g.texto).toContain('guia.desinstalar');
  });

  it('con rustc y cargo no manda a instalar nada', () => {
    const g = guia({ plataforma: 'mac', version: 'rustc 1.100.1', cargo: true }, t);
    expect(g.texto).toContain('guia.todoListo');
    expect(g.texto).not.toContain('guia.paso1');
  });

  it('con rustc pero sin cargo sí enseña los pasos', () => {
    expect(guia({ plataforma: 'linux', version: 'rustc 1', cargo: false }, t).texto).toContain('guia.paso2.linux');
  });
});
