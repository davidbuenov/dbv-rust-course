// =============================================================================
// dbv-rust-course — Tests de los menús desplegables de la cabecera
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// @spec RNF-03

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

new Function('window', 'document', readFileSync(resolve(process.cwd(), 'src/ui/menus.js'), 'utf8'))(window, document);

let alAbrir;
const boton = () => document.querySelector('#b1');
const panel = () => document.querySelector('#m1');
const tecla = (el, key) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

beforeEach(() => {
  document.body.innerHTML = `<header>
    <div class="header-menu"><button id="b1" aria-expanded="false">Herramientas</button>
      <div id="m1" role="menu" class="hidden">
        <button role="menuitem" id="i1">Uno</button><button role="menuitem" id="i2" disabled>Dos</button>
        <button role="menuitemcheckbox" id="i3" aria-checked="false">Tres</button>
      </div></div>
    <div class="header-menu"><button id="b2" aria-expanded="false">Preferencias</button><div id="m2" role="menu" class="hidden"><button role="menuitem">Cuatro</button></div></div>
  </header><p id="fuera">fuera</p>`;
  alAbrir = vi.fn();
  window.DBVMenus.init(document.querySelector('header'), { alAbrir });
});

describe('menús', () => {
  it('se abren con clic y avisan antes de mostrarse', () => {
    boton().click();
    expect(panel().classList.contains('hidden')).toBe(false);
    expect(boton().getAttribute('aria-expanded')).toBe('true');
    expect(alAbrir).toHaveBeenCalledWith(panel());
    boton().click();
    expect(panel().classList.contains('hidden')).toBe(true);
  });

  it('↓ abre y enfoca la primera opción; las flechas saltan las deshabilitadas y dan la vuelta', () => {
    tecla(boton(), 'ArrowDown');
    expect(document.activeElement.id).toBe('i1');
    tecla(document.activeElement, 'ArrowDown');
    expect(document.activeElement.id).toBe('i3');
    tecla(document.activeElement, 'ArrowDown');
    expect(document.activeElement.id).toBe('i1');
    tecla(document.activeElement, 'End');
    expect(document.activeElement.id).toBe('i3');
  });

  it('Esc cierra y devuelve el foco al botón', () => {
    tecla(boton(), 'ArrowDown');
    tecla(document.activeElement, 'Escape');
    expect(panel().classList.contains('hidden')).toBe(true);
    expect(document.activeElement).toBe(boton());
  });

  it('elegir una acción cierra el menú, pero marcar una casilla lo deja abierto', () => {
    boton().click();
    document.querySelector('#i3').click();
    expect(panel().classList.contains('hidden')).toBe(false);
    document.querySelector('#i1').click();
    expect(panel().classList.contains('hidden')).toBe(true);
  });

  it('solo hay uno abierto, y pulsar fuera lo cierra', () => {
    boton().click();
    document.querySelector('#b2').click();
    expect(panel().classList.contains('hidden')).toBe(true);
    expect(document.querySelector('#m2').classList.contains('hidden')).toBe(false);
    document.querySelector('#fuera').dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(document.querySelector('#m2').classList.contains('hidden')).toBe(true);
  });
});
