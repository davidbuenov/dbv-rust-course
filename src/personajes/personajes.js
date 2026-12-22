// =============================================================================
// dbv-rust-course — Personajes: el Profesor Rust y Baby Rust reaccionan a lo que pasa en el curso
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Qué hacen y qué dicen está en `guion.js`. Escucha los eventos `dbv-curso` del documento ({ tipo }) y hace que los dos reaccionen: en 3D (three.js, cargado
// solo la primera vez, `vendor/personajes.js`), con una imagen fija por reacción o nada, según la preferencia.
// Los personajes son decoración (`aria-hidden`); lo que dicen sale en un bocadillo de texto que se anuncia en una
// región `aria-live` educada. Ningún resultado depende de ellos: retos y práctica siguen diciendo correcto o
// incorrecto con icono y texto (REQ-13).
//
// @spec REQ-39, REQ-43

(function () {
  'use strict';

  const CLAVE = 'dbv-rust-course.personajes';
  const MODOS = ['animados', 'fijos', 'ocultos'];

  /** Animaciones que hay en los GLB de cada personaje (las que la IA puede pedir con `animar_personaje`). */
  const COMUNES = ['idle', 'standing_relax', 'wait', 'look_around', 'fold_arms', 'greet_01', 'greet_02', 'wave_goodbye_01', 'bow', 'agree', 'scratch', 'complain_01', 'frustrated_01', 'cry', 'sob', 'afraid', 'hit_to_head', 'hurt', 'fall', 'depressed', 'cheer', 'clap', 'jump', 'victory_celebration', 'heart_pose', 'dance_01', 'dance_02', 'dance_03', 'dance_04', 'laugh_01', 'sit', 'play_mobile_game', 'flip', 'freaky', 'jump_down'];
  const CLIPS = Object.freeze({ rust: Object.freeze([...COMUNES, 'sing_01', 'slash', 'shoot', 'turn', 'wave_goodbye_02']), baby: Object.freeze([...COMUNES]) });
  /** Compatibilidad (fotos de las poses fijas): el clip «de foto» de cada evento, sacado del guion. */
  const REACCIONES = Object.fromEntries(window.DBVGuion.EVENTOS.map((e) => [e, { rust: window.DBVGuion.pose(e, 'rust'), baby: window.DBVGuion.pose(e, 'baby') }]));
  /** Si los dos hablan, el segundo espera a que se lea el primero. */
  const PAUSA_SEGUNDO = 1100;
  const MAX_FRASE = 240;

  /** Gestos sueltos en reposo, de vez en cuando. */
  const GESTOS = { rust: ['look_around', 'standing_relax', 'fold_arms', 'wait'], baby: ['look_around', 'play_mobile_game', 'wait', 'standing_relax'] };

  /** Modo inicial: lo guardado; si no hay, animados, salvo con movimiento reducido o sin WebGL (fijos). */
  function elegirModo({ guardado, reducido, webgl }) {
    let modo = MODOS.includes(guardado) ? guardado : reducido ? 'fijos' : 'animados';
    if (modo === 'animados' && !webgl) modo = 'fijos';
    return modo;
  }

  /**
   * @param {object} o
   * @param {HTMLElement} o.contenedor  esquina donde viven (vacía; se rellena aquí)
   * @param {(clave: string, vars?: object) => string} o.t
   * @param {() => string} [o.idioma]  idioma de las frases (`es` o `en`)
   * @param {() => number} [o.aleatorio]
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
    let motor = null, cargando = null, gesto = null;
    const director = window.DBVGuion.director({ aleatorio: o.aleatorio });
    const idioma = o.idioma ?? (() => 'es');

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
    // Un bocadillo por personaje: el del Profesor Rust encima de él y el de Baby Rust a su lado, para que no choquen.
    const bocadillos = Object.fromEntries(['rust', 'baby'].map((quien) => {
      const b = document.createElement('p');
      b.className = `personajes-bocadillo personajes-bocadillo--${quien}`;
      b.dataset.quien = quien;
      b.setAttribute('role', 'status');
      b.setAttribute('aria-live', 'polite');
      b.hidden = true;
      return [quien, b];
    }));
    const tiempos = { rust: null, baby: null, rustDecir: null, babyDecir: null };
    const cerrar = document.createElement('button');
    cerrar.type = 'button';
    cerrar.className = 'btn-icon personajes-cerrar';
    cerrar.innerHTML = '<svg aria-hidden="true" viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 5l10 10M15 5L5 15"/></svg>';
    cerrar.addEventListener('click', () => cambiarModo('ocultos'));
    raiz.append(bocadillos.rust, bocadillos.baby, escena, cerrar);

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

    /** Pone el texto en el bocadillo de `quien` (al cabo de `retraso` ms) y lo oculta a los 7 s. */
    function decir({ quien, texto }, retraso = 0) {
      clearTimeout(tiempos[`${quien}Decir`]);
      const mostrar = () => {
        const b = bocadillos[quien];
        const nombre = document.createElement('strong');
        nombre.textContent = `${o.t(`personajes.nombre.${quien}`)}: `;
        b.replaceChildren(nombre, document.createTextNode(texto));
        b.hidden = false;
        clearTimeout(tiempos[quien]);
        tiempos[quien] = temporizador(() => { b.hidden = true; }, 7000);
      };
      if (retraso > 0) tiempos[`${quien}Decir`] = temporizador(mostrar, retraso);
      else mostrar();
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

    /**
     * Reacción a un evento del curso: cada uno hace una de sus animaciones y dice (o no) una de sus frases, sin repetir
     * las últimas. Devuelve lo que dicen (`[{quien, texto}]`) o null si el evento no existe o están ocultos.
     */
    function reaccionar(evento) {
      const escena = director.escena(evento, idioma());
      if (!escena || modo === 'ocultos') return null;
      for (const quien of ['rust', 'baby']) { clearTimeout(tiempos[`${quien}Decir`]); bocadillos[quien].hidden = true; }
      const dichos = escena.filter((e) => e.texto).map(({ quien, texto }) => ({ quien, texto }));
      dichos.forEach((d, i) => decir(d, i === 0 ? 0 : PAUSA_SEGUNDO));
      if (modo === 'animados') asegurarMotor().then((m) => escena.forEach((e) => m?.tocar(e.quien, e.clip)));
      else for (const e of escena) poner(e.quien, evento);
      programarGesto();
      return dichos;
    }

    /**
     * Lo que pide la IA (herramienta MCP `animar_personaje`): una animación de su lista y, si quiere, una frase corta.
     * El texto va siempre como texto (nunca HTML). Devuelve `{hecho, motivo?}`.
     * @spec REQ-43
     */
    function actuar(quien, clip, texto = '') {
      let resultado = { hecho: true, modo };
      const frase = String(texto ?? '').trim().slice(0, MAX_FRASE);
      if (!CLIPS[quien]) resultado = { hecho: false, motivo: `personaje desconocido: ${quien} (usa rust o baby)` };
      else if (!CLIPS[quien].includes(clip)) resultado = { hecho: false, motivo: `animación desconocida para ${quien}: ${clip}`, animaciones: CLIPS[quien] };
      else if (modo === 'ocultos') resultado = { hecho: false, motivo: 'El alumno tiene los personajes ocultos (Preferencias › Personajes).' };
      else {
        if (frase) decir({ quien, texto: frase });
        if (modo === 'animados') asegurarMotor().then((m) => m?.tocar(quien, clip));
        else resultado = { hecho: true, modo, nota: 'Personajes en modo «fijos»: se muestra la frase, pero no la animación.' };
        programarGesto();
      }
      return resultado;
    }

    document.addEventListener('dbv-curso', (e) => reaccionar(e.detail?.tipo));
    rotular();
    pintar();

    return { reaccionar, actuar, cambiarModo, modo: () => modo, rotular, motor: () => motor };
  }

  window.DBVPersonajes = { create, elegirModo, REACCIONES, CLIPS, MODOS, CLAVE };
})();
