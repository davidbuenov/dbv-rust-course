// =============================================================================
// dbv-rust-course — Escena 3D de los personajes (three.js), punto de entrada del paquete
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// `scripts/personajes/empaquetar.mjs` lo convierte en `src/vendor/personajes.js` (script clásico que cuelga de
// `window.DBVPersonajes3D`), porque la app no usa bundler. Solo dibuja: qué animación toca y cuándo lo decide
// `src/personajes/personajes.js`.
//
// Ahorro: no hay bucle continuo. Se dibuja a 30 fps como mucho mientras alguien se mueve; tras `reposoMs` sin
// reacciones, los dos se quedan quietos y no se dibuja nada hasta la siguiente. Con la ventana oculta, nada.
//
// @spec REQ-39

import { AnimationMixer, Box3, Clock, DirectionalLight, HemisphereLight, LoopOnce, LoopRepeat, PerspectiveCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const FPS = 30;
// Los modelos de Tripo miran hacia +X; girados -90° miran a la cámara.
const GIRO = -Math.PI / 2;

/** Hay WebGL utilizable en este equipo. */
function hayWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * Crea la escena en `canvas` con los personajes de `urls` ({ rust, baby }). Devuelve una promesa con
 * `{ tocar(quien, clip, {bucle}), quieto(), parar(), reanudar(), medir(), destruir() }`.
 */
async function crear(canvas, { urls, reposoMs = 20000 } = {}) {
  const render = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  render.outputColorSpace = SRGBColorSpace;
  render.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const escena = new Scene();
  escena.add(new HemisphereLight(0xffffff, 0x8a6a4a, 2.4));
  const sol = new DirectionalLight(0xffffff, 2.2);
  sol.position.set(2, 4, 5);
  escena.add(sol);
  const camara = new PerspectiveCamera(28, 1, 0.01, 100);

  const cargador = new GLTFLoader();
  const personajes = {};
  // Rust a la izquierda y más grande; Baby a la derecha (DESIGN.md: «Diálogo»).
  const sitio = { rust: { x: -0.32, alto: 1 }, baby: { x: 0.36, alto: 0.62 } };
  for (const [quien, url] of Object.entries(urls)) {
    const gltf = await cargador.loadAsync(url);
    const modelo = gltf.scene;
    modelo.rotation.y = GIRO;
    const mezclador = new AnimationMixer(modelo);
    const clips = Object.fromEntries(gltf.animations.map((a) => [a.name, a]));
    // Escala por la altura de pie (pose de reposo `idle`), no por la de la malla sentada de Tripo.
    if (clips.idle) { mezclador.clipAction(clips.idle).play(); mezclador.update(0); }
    modelo.updateMatrixWorld(true);
    const caja = new Box3().setFromObject(modelo, true);
    const escala = sitio[quien].alto / Math.max(caja.max.y - caja.min.y, 1e-3);
    modelo.scale.setScalar(escala);
    modelo.position.set(sitio[quien].x, -caja.min.y * escala, 0);
    escena.add(modelo);
    personajes[quien] = { modelo, mezclador, clips, accion: null, base: 'idle' };
  }
  const total = new Box3().setFromObject(escena, true);
  const centro = total.getCenter(new Vector3());
  camara.position.set(centro.x, centro.y + 0.05, 2.35);
  const centroEscena = new Vector3(centro.x, centro.y - 0.02, 0);
  camara.lookAt(centroEscena);

  const reloj = new Clock(false);
  let marco = 0, ultimo = 0, activo = true, quietoDesde = performance.now() + reposoMs;

  function medir() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    render.setSize(w, h, false);
    camara.aspect = w / h;
    camara.updateProjectionMatrix();
    dibujar(true);
  }

  function dibujar(forzar = false) {
    const ahora = performance.now();
    if (!forzar && ahora - ultimo < 1000 / FPS) return;
    ultimo = ahora;
    const dt = reloj.running ? Math.min(reloj.getDelta(), 0.1) : 0;
    for (const p of Object.values(personajes)) p.mezclador.update(dt);
    render.render(escena, camara);
  }

  function bucle() {
    marco = 0;
    if (!activo || document.hidden) return;
    dibujar();
    if (performance.now() < quietoDesde) marco = requestAnimationFrame(bucle);
    else reloj.stop();
  }

  function despertar() {
    quietoDesde = performance.now() + reposoMs;
    if (!reloj.running) reloj.start();
    if (!marco && activo && !document.hidden) marco = requestAnimationFrame(bucle);
  }

  /** Pone `clip` a `quien`. Sin `bucle`, al acabar vuelve a su animación base con un fundido. */
  function tocar(quien, clip, { bucle: repetir = false } = {}) {
    const p = personajes[quien];
    if (!p?.clips[clip]) return false;
    const nueva = p.mezclador.clipAction(p.clips[clip]);
    nueva.reset();
    nueva.setLoop(repetir ? LoopRepeat : LoopOnce, repetir ? Infinity : 1);
    nueva.clampWhenFinished = !repetir;
    nueva.play();
    if (p.accion && p.accion !== nueva) nueva.crossFadeFrom(p.accion, 0.3, false);
    p.accion = nueva;
    if (repetir) p.base = clip;
    despertar();
    return true;
  }

  for (const [quien, p] of Object.entries(personajes)) {
    p.mezclador.addEventListener('finished', () => tocar(quien, p.base, { bucle: true }));
    tocar(quien, 'idle', { bucle: true });
  }

  const alCambiarVisibilidad = () => { if (!document.hidden) despertar(); };
  document.addEventListener('visibilitychange', alCambiarVisibilidad);
  const observador = new ResizeObserver(medir);
  observador.observe(canvas);
  medir();

  return {
    tocar,
    clips: (quien) => Object.keys(personajes[quien]?.clips ?? {}),
    quieto: () => { quietoDesde = 0; },
    parar: () => { activo = false; },
    reanudar: () => { activo = true; despertar(); },
    medir,
    /**
     * Foto de un solo personaje (para las imágenes fijas, las caras de Typst y el logo): oculta al otro, encuadra
     * todo el cuerpo o solo la cabeza (`encuadre: 'cara'`), pone el fotograma `fraccion` (0…1) del clip y devuelve
     * un PNG transparente (data URL). Deja la escena como estaba.
     */
    foto(quien, clip, { fraccion = 0.4, ancho = 512, alto = 512, encuadre = 'cuerpo' } = {}) {
      const p = personajes[quien];
      if (!p?.clips[clip]) return null;
      const antes = { w: canvas.width, h: canvas.height, aspect: camara.aspect, pos: camara.position.clone() };
      for (const [otro, q] of Object.entries(personajes)) q.modelo.visible = otro === quien;
      p.mezclador.stopAllAction();
      const a = p.mezclador.clipAction(p.clips[clip]);
      a.play();
      a.paused = true;
      a.time = p.clips[clip].duration * fraccion;
      p.mezclador.update(0);
      p.modelo.updateMatrixWorld(true);
      let caja = new Box3().setFromObject(p.modelo, true);
      if (encuadre === 'cara') {
        const cabeza = p.modelo.getObjectByName('Head');
        const c = cabeza ? cabeza.getWorldPosition(new Vector3()) : caja.getCenter(new Vector3());
        const alto = caja.max.y - caja.min.y;
        // La cabeza de Rust es pequeña para su cuerpo; la de Baby, enorme.
        const k = quien === 'rust' ? 0.68 : 1;
        caja = new Box3(new Vector3(c.x - alto * 0.22 * k, c.y - alto * 0.06 * k, c.z), new Vector3(c.x + alto * 0.22 * k, c.y + alto * 0.3 * k, c.z));
      }
      const centro = caja.getCenter(new Vector3()), tam = caja.getSize(new Vector3());
      render.setSize(ancho, alto, false);
      camara.aspect = ancho / alto;
      const lado = Math.max(tam.y, tam.x / camara.aspect) * 1.08;
      camara.position.set(centro.x, centro.y, centro.z + lado / 2 / Math.tan((camara.fov * Math.PI) / 360));
      camara.lookAt(centro);
      camara.updateProjectionMatrix();
      render.render(escena, camara);
      const url = canvas.toDataURL('image/png');
      for (const q of Object.values(personajes)) q.modelo.visible = true;
      camara.position.copy(antes.pos);
      camara.lookAt(centroEscena);
      render.setSize(antes.w, antes.h, false);
      camara.aspect = antes.aspect;
      camara.updateProjectionMatrix();
      tocar(quien, p.base, { bucle: true });
      return url;
    },
    /** Para las pruebas: pone un fotograma concreto de un clip y dibuja. */
    pose(quien, clip, segundos) {
      const p = personajes[quien];
      if (!p?.clips[clip]) return false;
      p.mezclador.stopAllAction();
      const a = p.mezclador.clipAction(p.clips[clip]);
      a.play();
      a.paused = true;
      a.time = segundos;
      p.mezclador.update(0);
      render.render(escena, camara);
      return true;
    },
    destruir() {
      activo = false;
      cancelAnimationFrame(marco);
      observador.disconnect();
      document.removeEventListener('visibilitychange', alCambiarVisibilidad);
      render.dispose();
    },
  };
}

window.DBVPersonajes3D = { crear, hayWebGL };
