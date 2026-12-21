// =============================================================================
// dbv-rust-course — Tests de los paneles (mostrar, separadores y zoom)
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// @spec REQ-04, RNF-03

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';

new Function('window', 'document', 'CustomEvent', 'MutationObserver', readFileSync(resolve(process.cwd(), 'src/ui/paneles.js'), 'utf8'))(window, document, CustomEvent, MutationObserver);
const { create, ZOOMS } = window.DBVPaneles;

const t = (clave) => clave;
const tick = () => new Promise((r) => setTimeout(r, 0));
let paneles;
let almacen;

function montar(alternar) {
  document.body.innerHTML = `
    <div id="selector">
      <button data-panel="indice" aria-pressed="true"></button><button data-panel="contenido" aria-pressed="true"></button>
      <button data-panel="practica" aria-pressed="false"></button><button data-panel="ia" aria-pressed="false"></button>
    </div>
    <div id="layout">
      <aside class="panel" data-panel="indice"><div class="zoom"></div><nav class="panel-cuerpo"></nav><div class="splitter" data-lado="antes" tabindex="0"></div></aside>
      <main class="panel" data-panel="contenido"><div class="zoom"></div><div class="panel-cuerpo"></div></main>
      <aside class="panel" data-panel="practica"><div class="zoom"></div><div class="splitter" data-lado="despues" tabindex="0"></div><div class="panel-cuerpo hidden"></div></aside>
      <aside class="panel" data-panel="ia"><div class="zoom"></div><div class="splitter" data-lado="despues" tabindex="0"></div><div class="panel-cuerpo hidden"></div></aside>
    </div>`;
  localStorage.clear();
  almacen = localStorage;
  paneles = create({ layout: document.querySelector('#layout'), selector: document.querySelector('#selector'), t, almacen, alternar });
}
const seccion = (id) => document.querySelector(`.panel[data-panel="${id}"]`);
const boton = (id) => document.querySelector(`#selector [data-panel="${id}"]`);
const zoomBtn = (id, texto) => [...seccion(id).querySelectorAll('.zoom__btn')].find((b) => b.textContent === texto);

beforeEach(() => montar());

describe('mostrar y ocultar', () => {
  it('el botón de un panel lo oculta y lo vuelve a mostrar, y recuerda lo del índice y el contenido', async () => {
    boton('indice').click();
    await tick();
    expect(paneles.esVisible('indice')).toBe(false);
    expect(boton('indice').getAttribute('aria-pressed')).toBe('false');
    expect(almacen.getItem('dbv-panel-oculto-indice')).toBe('1');
    boton('indice').click();
    expect(paneles.esVisible('indice')).toBe(true);
    expect(almacen.getItem('dbv-panel-oculto-indice')).toBeNull();
  });

  it('el estado del botón sigue a quien abre o cierra el cuerpo por su cuenta (el editor, la IA)', async () => {
    seccion('practica').querySelector('.panel-cuerpo').classList.remove('hidden');
    await tick();
    expect(boton('practica').getAttribute('aria-pressed')).toBe('true');
  });

  it('un panel con acción propia la usa en lugar de ocultar sin más', () => {
    let llamadas = 0;
    montar({ ia: () => { llamadas += 1; } });
    boton('ia').click();
    expect(llamadas).toBe(1);
    expect(paneles.esVisible('ia')).toBe(false);
  });

  it('al ocultar un panel que tenía el foco, este pasa a su botón', () => {
    const cuerpo = seccion('indice').querySelector('.panel-cuerpo');
    cuerpo.tabIndex = 0;
    cuerpo.focus();
    paneles.mostrar('indice', false);
    expect(document.activeElement).toBe(boton('indice'));
  });
});

describe('zoom independiente', () => {
  it('cada panel tiene el suyo y se guarda por separado', () => {
    zoomBtn('contenido', '+').click();
    zoomBtn('contenido', '+').click();
    zoomBtn('practica', '−').click();
    expect(paneles.zoom('contenido')).toBe(1.25);
    expect(paneles.zoom('practica')).toBe(0.9);
    expect(paneles.zoom('indice')).toBe(1);
    expect(seccion('contenido').style.getPropertyValue('--z')).toBe('1.25');
    expect(almacen.getItem('dbv-panel-zoom-contenido')).toBe('1.25');
    expect(seccion('contenido').querySelector('.zoom__valor').textContent).toBe('125%');
  });

  it('tiene límites y ↔ vuelve al 100 %', () => {
    for (let i = 0; i < 20; i += 1) zoomBtn('ia', '+').click();
    expect(paneles.zoom('ia')).toBe(ZOOMS[ZOOMS.length - 1]);
    expect(zoomBtn('ia', '+').disabled).toBe(true);
    zoomBtn('ia', '↔').click();
    expect(paneles.zoom('ia')).toBe(1);
    expect(almacen.getItem('dbv-panel-zoom-ia')).toBeNull();
  });

  it('Ctrl + rueda amplía solo el panel bajo el puntero', () => {
    seccion('contenido').dispatchEvent(new WheelEvent('wheel', { ctrlKey: true, deltaY: -100, bubbles: true, cancelable: true }));
    expect(paneles.zoom('contenido')).toBe(1.1);
    expect(paneles.zoom('indice')).toBe(1);
  });

  it('se recupera lo guardado al arrancar', () => {
    almacen.setItem('dbv-panel-zoom-indice', '1.5');
    paneles = create({ layout: document.querySelector('#layout'), selector: document.querySelector('#selector'), t, almacen });
    expect(paneles.zoom('indice')).toBe(1.5);
  });
});

describe('separadores', () => {
  it('con las flechas se ajusta el ancho, respetando los límites, y se guarda', () => {
    const sep = seccion('indice').querySelector('.splitter');
    seccion('indice').getBoundingClientRect = () => ({ width: 250 });
    sep.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(seccion('indice').style.getPropertyValue('--ancho')).toBe('266px');
    expect(almacen.getItem('dbv-panel-ancho-indice')).toBe('266');
    sep.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(seccion('indice').style.getPropertyValue('--ancho')).toBe('420px');
  });

  it('en un panel de la derecha, la flecha izquierda lo ensancha', () => {
    const sep = seccion('practica').querySelector('.splitter');
    seccion('practica').getBoundingClientRect = () => ({ width: 520 });
    sep.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(seccion('practica').style.getPropertyValue('--ancho')).toBe('536px');
  });

  it('doble clic y «restablecer» devuelven el reparto de fábrica', () => {
    const sep = seccion('practica').querySelector('.splitter');
    seccion('practica').getBoundingClientRect = () => ({ width: 520 });
    sep.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    expect(almacen.getItem('dbv-panel-ancho-practica')).toBe('280');
    sep.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(almacen.getItem('dbv-panel-ancho-practica')).toBeNull();
    zoomBtn('indice', '+').click();
    paneles.restablecer();
    expect(paneles.zoom('indice')).toBe(1);
    expect(almacen.getItem('dbv-panel-zoom-indice')).toBeNull();
  });
});
