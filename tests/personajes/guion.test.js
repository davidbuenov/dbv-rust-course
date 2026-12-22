// =============================================================================
// dbv-rust-course — Tests del guion y de los personajes
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// @spec REQ-39, REQ-43

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const cargar = (ruta) => new Function('window', 'document', readFileSync(resolve(process.cwd(), ruta), 'utf8'))(window, document);
cargar('src/personajes/guion.js');
cargar('src/personajes/personajes.js');
const { GUION, director, elegir, EVENTOS } = window.DBVGuion;
const { CLIPS, create } = window.DBVPersonajes;

describe('guion (REQ-39)', () => {
  it('cada evento tiene a los dos, con animaciones que existen y frases en los dos idiomas', () => {
    for (const evento of EVENTOS) {
      for (const quien of ['rust', 'baby']) {
        const p = GUION[evento][quien];
        expect(p, `${evento}/${quien}`).toBeTruthy();
        for (const clip of p.clips) expect(CLIPS[quien], `${evento}/${quien}/${clip}`).toContain(clip);
        expect(p.es.length, `${evento}/${quien}`).toBeGreaterThanOrEqual(3);
        expect(p.en.length, `${evento}/${quien}`).toBeGreaterThanOrEqual(3);
        for (const f of [...p.es, ...p.en]) expect(f.length).toBeLessThanOrEqual(240);
      }
    }
  });

  it('hay muchas variaciones en lo más frecuente: aciertos y fallos', () => {
    expect(GUION['reto-incorrecto'].baby.es.length).toBeGreaterThanOrEqual(12);
    expect(GUION['reto-incorrecto'].rust.es.length).toBeGreaterThanOrEqual(8);
    expect(GUION['reto-correcto'].baby.es.length).toBeGreaterThanOrEqual(8);
  });

  it('al fallar un reto, el Profesor Rust anima y Baby Rust se ríe y se mete con el alumno', () => {
    const d = director({ aleatorio: () => 0 });
    const escena = d.escena('reto-incorrecto', 'es');
    expect(escena.map((e) => e.quien)).toEqual(['rust', 'baby']);
    expect(escena.every((e) => e.texto)).toBe(true);
    expect(escena[1].clip).toBe('laugh_01');
  });

  it('no repite una frase hasta haber usado otras (al menos las 4 últimas)', () => {
    const d = director({ aleatorio: Math.random });
    const dichas = Array.from({ length: 30 }, () => d.escena('reto-incorrecto', 'es')[1].texto);
    for (let i = 1; i < dichas.length; i += 1) expect(dichas.slice(Math.max(0, i - 4), i)).not.toContain(dichas[i]);
  });

  it('elegir con una lista de uno siempre da ese', () => {
    const recientes = [];
    expect([elegir(['a'], recientes, Math.random), elegir(['a'], recientes, Math.random)]).toEqual([0, 0]);
  });

  it('las frases salen en el idioma pedido', () => {
    const d = director({ aleatorio: () => 0 });
    expect(GUION.resuelto.rust.en).toContain(d.escena('resuelto', 'en')[0].texto);
  });
});

describe('personajes: dos bocadillos y lo que pide la IA (REQ-39, REQ-43)', () => {
  let p; let contenedor;
  const t = (clave) => ({ 'personajes.nombre.rust': 'Profesor Rust', 'personajes.nombre.baby': 'Baby Rust' })[clave] ?? clave;
  const almacen = () => { const m = new Map([['dbv-rust-course.personajes', 'fijos']]); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
  beforeEach(() => {
    vi.useFakeTimers();
    contenedor = document.createElement('aside');
    document.body.replaceChildren(contenedor);
    p = create({ contenedor, t, idioma: () => 'es', aleatorio: () => 0, cargarMotor: vi.fn(), almacen: almacen(), webgl: () => false, reducido: () => false });
  });

  it('cada uno habla en su bocadillo; el segundo espera a que se lea el primero', () => {
    const dichos = p.reaccionar('reto-incorrecto');
    expect(dichos.map((d) => d.quien)).toEqual(['rust', 'baby']);
    const rust = contenedor.querySelector('.personajes-bocadillo--rust');
    const baby = contenedor.querySelector('.personajes-bocadillo--baby');
    expect(rust.hidden).toBe(false);
    expect(rust.textContent).toContain('Profesor Rust:');
    expect(baby.hidden).toBe(true);
    vi.advanceTimersByTime(1200);
    expect(baby.hidden).toBe(false);
    expect(baby.textContent).toContain('Baby Rust:');
    expect(baby.getAttribute('aria-live')).toBe('polite');
    vi.useRealTimers();
  });

  it('actuar valida personaje y animación y pone la frase como texto, nunca HTML', () => {
    expect(p.actuar('nadie', 'clap').hecho).toBe(false);
    expect(p.actuar('baby', 'sing_01').hecho).toBe(false); // solo el Profesor Rust canta
    const r = p.actuar('baby', 'laugh_01', '<img src=x onerror=alert(1)> ¡jaja!');
    expect(r.hecho).toBe(true);
    const baby = contenedor.querySelector('.personajes-bocadillo--baby');
    expect(baby.querySelector('img')).toBeNull();
    expect(baby.textContent).toContain('<img src=x');
    p.cambiarModo('ocultos', false);
    expect(p.actuar('rust', 'clap', 'hola').hecho).toBe(false);
    vi.useRealTimers();
  });
});

describe('modo inicial (REQ-39, WCAG 2.2.2)', () => {
  const { elegirModo } = window.DBVPersonajes;
  it('empiezan animados; con «reducir movimiento» o sin WebGL, quietos; lo guardado por el alumno manda', () => {
    expect(elegirModo({ guardado: null, reducido: false, webgl: true })).toBe('animados');
    expect(elegirModo({ guardado: null, reducido: true, webgl: true })).toBe('fijos');
    expect(elegirModo({ guardado: null, reducido: false, webgl: false })).toBe('fijos');
    expect(elegirModo({ guardado: 'ocultos', reducido: false, webgl: true })).toBe('ocultos');
    expect(elegirModo({ guardado: 'animados', reducido: false, webgl: false })).toBe('fijos'); // sin WebGL no se puede animar
    expect(elegirModo({ guardado: 'inventado', reducido: false, webgl: true })).toBe('animados');
  });
});
