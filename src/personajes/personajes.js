// =============================================================================
// dbv-rust-course — Personajes: el Profesor Rust y Baby Rust reaccionan a lo que pasa en el curso
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Escucha los eventos `dbv-curso` del documento ({ tipo }) y hace que los dos reaccionen: en 3D (three.js, cargado
// solo la primera vez, `vendor/personajes.js`), con una imagen fija por reacción o nada, según la preferencia.
// Los personajes son decoración (`aria-hidden`); lo que dicen sale en un bocadillo de texto que se anuncia en una
// región `aria-live` educada. Ningún resultado depende de ellos: retos y práctica siguen diciendo correcto o
// incorrecto con icono y texto (REQ-13).
//
// @spec REQ-39

(function () {
  'use strict';

  const CLAVE = 'dbv-rust-course.personajes';
  const MODOS = ['animados', 'fijos', 'ocultos'];

  /** Qué hace cada uno en cada evento. `frases` = cuántas variantes hay en i18n (`personajes.<evento>.<n>`). */
  const REACCIONES = {
    bienvenida: { rust: 'greet_01', baby: 'wave_goodbye_01', habla: 'rust', frases: 3 },
    'reto-correcto': { rust: 'agree', baby: 'cheer', habla: 'baby', frases: 3 },
    'reto-incorrecto': { rust: 'fold_arms', baby: 'scratch', habla: 'rust', frases: 3 },
    resuelto: { rust: 'clap', baby: 'jump', habla: 'rust', frases: 3 },
    fallo: { rust: 'complain_01', baby: 'frustrated_01', habla: 'rust', frases: 3 },
    'error-compilador': { rust: 'hit_to_head', baby: 'afraid', habla: 'rust', frases: 3 },
    'pista-error': { rust: 'laugh_01', baby: 'look_around', habla: 'baby', frases: 2 },
    'capitulo-terminado': { rust: 'dance_01', baby: 'dance_02', habla: 'baby', frases: 3 },
    hito: { rust: 'sing_01', baby: 'heart_pose', habla: 'rust', frases: 2 },
  };
  /** Gestos sueltos en reposo, de vez en cuando. */
  const GESTOS = { rust: ['look_around', 'standing_relax', 'fold_arms', 'wait'], baby: ['look_around', 'play_mobile_game', 'wait', 'standing_relax'] };

  /** Modo inicial: lo guardado; si no hay, animados, salvo con movimiento reducido o sin WebGL (fijos). */
  function elegirModo({ guardado, reducido, webgl }) {
    let modo = MODOS.includes(guardado) ? guardado : reducido ? 'fijos' : 'animados';
    if (modo === 'animados' && !webgl) modo = 'fijos';
    return modo;
  }

  /** Frase de un evento: la variante `n` (1…frases) o una al azar. */
  function frase(t, evento, n) {
    const r = REACCIONES[evento];
    const i = n ?? 1 + Math.floor(Math.random() * r.frases);
    return { quien: r.habla, texto: t(`personajes.${evento}.${i}`) };
  }

  /**
   * @param {object} o
   * @param {HTMLElement} o.contenedor  esquina donde viven (vacía; se rellena aquí)
   * @param {(clave: string, vars?: object) => string} o.t
   * @param {() => Promise<{crear: Function, hayWebGL: () => boolean}>} o.cargarMotor  carga `vendor/personajes.js`
   * @param {string} [o.base]  carpeta de los GLB y las imágenes fijas
   * @param {Storage} [o.almacen]
   * @param {() => boolean} [o.reducido]  el sistema pide reducir movimiento
   * @param {() => boolean} [o.webgl]
   * @param {(f: Function, ms: number) => any} [o.temporizador]
   */
  function create(o) {
    const almacen = o.almacen ?? window.localStorage;
    const base = o.base ?? 'personajes/';
    const temporizador = o.temporizador ?? ((f, ms) => setTimeout(f, ms));
    const reducido = o.reducido ?? (() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
    const webgl = o.webgl ?? (() => {
      try { const c = document.createElement('canvas'); return Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
    });
    let modo = elegirModo({ guardado: almacen.getItem(CLAVE), reducido: reducido(), webgl: webgl() });
    let motor = null, cargando = null, ocultarBocadillo = null, gesto = null;

    const raiz = o.contenedor;
    raiz.classList.add('personajes');
    raiz.innerHTML = '';
    const escena = document.createElement('div');
    escena.className = 'personajes-escena';
    escena.setAttribute('aria-hidden', 'true');
    const lienzo = document.createElement('canvas');
    lienzo.className = 'personajes-lienzo';
    const fijas = document.createElement('div');
    fijas.className = 'personajes-fijas';
    const imagenes = Object.fromEntries(['rust', 'baby'].map((quien) => {
      const img = document.createElement('img');
      img.alt = '';
      img.className = `personajes-fija personajes-fija--${quien}`;
      img.decoding = 'async';
      fijas.append(img);
      return [quien, img];
    }));
    escena.append(lienzo, fijas);
    const bocadillo = document.createElement('p');
    bocadillo.className = 'personajes-bocadillo';
    bocadillo.setAttribute('role', 'status');
    bocadillo.setAttribute('aria-live', 'polite');
    const cerrar = document.createElement('button');
    cerrar.type = 'button';
    cerrar.className = 'btn-icon personajes-cerrar';
    cerrar.innerHTML = '<svg aria-hidden="true" viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 5l10 10M15 5L5 15"/></svg>';
    cerrar.addEventListener('click', () => cambiarModo('ocultos'));
    raiz.append(bocadillo, escena, cerrar);

    function rotular() {
      cerrar.title = o.t('personajes.ocultar');
      cerrar.setAttribute('aria-label', o.t('personajes.ocultar'));
    }

    function poner(quien, evento) {
      imagenes[quien].src = `${base}poses/${quien}-${evento}.webp`;
    }

    async function asegurarMotor() {
      if (motor || modo !== 'animados') return motor;
      if (!cargando) {
        cargando = o.cargarMotor()
          .then((m) => m.crear(lienzo, { urls: { rust: `${base}rust.glb`, baby: `${base}baby.glb` } }))
          .then((m) => { motor = m; return m; })
          .catch(() => { cargando = null; cambiarModo('fijos', false); return null; });
      }
      return cargando;
    }

    function pintar() {
      raiz.hidden = modo === 'ocultos';
      raiz.dataset.modo = modo;
      lienzo.hidden = modo !== 'animados';
      fijas.hidden = modo !== 'fijos';
      if (modo === 'animados') { asegurarMotor(); motor?.reanudar(); } else motor?.parar();
      if (modo === 'fijos') for (const quien of ['rust', 'baby']) if (!imagenes[quien].getAttribute('src')) poner(quien, 'bienvenida');
    }

    function cambiarModo(nuevo, guardar = true) {
      if (!MODOS.includes(nuevo)) return false;
      modo = nuevo;
      if (guardar) almacen.setItem(CLAVE, nuevo);
      pintar();
      document.dispatchEvent(new CustomEvent('dbv-personajes-modo', { detail: { modo } }));
      return true;
    }

    function decir({ quien, texto }) {
      const nombre = document.createElement('strong');
      nombre.textContent = `${o.t(`personajes.nombre.${quien}`)}: `;
      bocadillo.replaceChildren(nombre, document.createTextNode(texto));
      bocadillo.dataset.quien = quien;
      bocadillo.hidden = false;
      clearTimeout(ocultarBocadillo);
      ocultarBocadillo = temporizador(() => { bocadillo.hidden = true; }, 7000);
    }

    function programarGesto() {
      clearTimeout(gesto);
      gesto = temporizador(() => {
        if (motor && modo === 'animados' && !document.hidden) {
          const quien = Math.random() < 0.5 ? 'rust' : 'baby';
          const lista = GESTOS[quien];
          motor.tocar(quien, lista[Math.floor(Math.random() * lista.length)]);
        }
        programarGesto();
      }, 45000 + Math.random() * 30000);
    }

    /** Reacción a un evento del curso. Devuelve la frase dicha (o null si el evento no existe o están ocultos). */
    function reaccionar(evento, n) {
      const r = REACCIONES[evento];
      if (!r || modo === 'ocultos') return null;
      const dicho = frase(o.t, evento, n);
      decir(dicho);
      if (modo === 'animados') asegurarMotor().then((m) => { m?.tocar('rust', r.rust); m?.tocar('baby', r.baby); });
      else { poner('rust', evento); poner('baby', evento); }
      programarGesto();
      return dicho;
    }

    document.addEventListener('dbv-curso', (e) => reaccionar(e.detail?.tipo));
    rotular();
    pintar();
    bocadillo.hidden = true;

    return { reaccionar, cambiarModo, modo: () => modo, rotular, motor: () => motor };
  }

  window.DBVPersonajes = { create, elegirModo, frase, REACCIONES, MODOS, CLAVE };
})();
