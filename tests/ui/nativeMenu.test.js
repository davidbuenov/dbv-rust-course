// =============================================================================
// dbv-rust-course — Tests de los menús en la barra de macOS
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Se prueban contra el `index.html` real: una opción nueva en la cabecera tiene que llegar sola al menú de macOS.
//
// @spec REQ-44

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const fichero = (ruta) => readFileSync(resolve(process.cwd(), ruta), 'utf8');
new Function('window', 'document', fichero('src/ui/nativeMenu.js'))(window, document);

const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Edg/140';
const html = fichero('src/index.html');

let menu;
let invocar;
let pulsar;
const arrancar = (agente) => window.DBVNativeMenu.create({
  agente,
  t: (clave) => clave,
  sincronizar: () => {},
  invocar,
  escuchar: (_evento, alRecibir) => { pulsar = (payload) => alRecibir({ payload }); },
});

beforeEach(() => {
  document.body.className = '';
  document.body.innerHTML = new DOMParser().parseFromString(html, 'text/html').body.innerHTML;
  invocar = vi.fn(() => Promise.resolve());
  menu = null;
});
afterEach(() => menu?.destruir());

describe('menús en la barra de macOS', () => {
  it('publica todas las opciones de Herramientas y Preferencias y oculta las de la ventana', () => {
    menu = arrancar(MAC);
    const [orden, { spec }] = invocar.mock.calls[0];
    expect(orden).toBe('set_native_menu');
    expect(spec.menus.map((m) => m.id)).toEqual(['tools', 'prefs']);
    const entradas = spec.menus.flatMap((m) => m.items).filter((i) => i.kind === 'item' || i.kind === 'check');
    expect(entradas).toHaveLength(document.querySelectorAll('#tools-menu .menu-item, #prefs-menu .menu-item').length);
    expect(new Set(entradas.map((i) => i.id)).size).toBe(entradas.length);
    for (const e of entradas) {
      expect(e.id).toMatch(/^[A-Za-z0-9_:-]+$/);
      expect(e.label).not.toBe('');
      expect(e.label).not.toContain('Ctrl');
    }
    expect(entradas.find((i) => i.id === 'tools:mi-asistente').accel).toBe('CmdOrCtrl+Shift+I');
    expect(document.body.classList.contains('native-menus')).toBe(true);
    expect(fichero('src/styles.css')).toMatch(/body\.native-menus \.topbar \.header-menu\s*\{\s*display: none/);
  });

  it('una entrada nativa pulsa el botón original y «Acerca de» abre el suyo', () => {
    menu = arrancar(MAC);
    const conectar = vi.fn();
    const acerca = vi.fn();
    document.querySelector('#mi-conectar').addEventListener('click', conectar);
    document.querySelector('#btn-about').addEventListener('click', acerca);
    pulsar('tools:mi-conectar');
    pulsar('app:about');
    pulsar('tools:no-existe');
    expect(conectar).toHaveBeenCalledOnce();
    expect(acerca).toHaveBeenCalledOnce();
  });

  it('solo vuelve a enviar si algo cambió', () => {
    menu = arrancar(MAC);
    menu.publicar();
    expect(invocar).toHaveBeenCalledOnce();
    document.querySelector('#btn-always-on-top').setAttribute('aria-checked', 'true');
    menu.publicar();
    expect(invocar).toHaveBeenCalledTimes(2);
  });

  it('si Rust falla, los menús de la ventana vuelven a verse', async () => {
    invocar = vi.fn(() => Promise.reject(new Error('sin menú')));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    menu = arrancar(MAC);
    await Promise.resolve();
    await Promise.resolve();
    expect(document.body.classList.contains('native-menus')).toBe(false);
  });

  it('en Windows no hace nada', () => {
    expect(arrancar(WINDOWS)).toBeNull();
    expect(invocar).not.toHaveBeenCalled();
    expect(document.body.classList.contains('native-menus')).toBe(false);
  });
});
