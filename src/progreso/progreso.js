// =============================================================================
// dbv-rust-course — Progreso local del alumno
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Guarda en el equipo del alumno (almacenamiento local de la ventana, sin cuentas ni red) los capítulos visitados,
// los ejercicios y retos resueltos, el último código escrito en cada ejercicio y las explicaciones. Nada bloquea:
// el progreso solo informa. Se puede borrar entero. Los identificadores de capítulos y retos son iguales en todos
// los idiomas, así que el progreso se comparte al cambiar de idioma.
//
// Versión 2 (REQ-36): añade `repaso`, los retos fallados que vuelven a la portada pasados 1, 3, 7 y 14 días. Un
// progreso de la versión 1 se lee igual, con el repaso vacío, y se guarda como versión 2 en el siguiente cambio.
//
// Exportar e importar (REQ-35): `paquete()` da el texto del fichero (progreso + preferencias) y `leerPaquete(texto)`
// lo valida sin tocar nada; `importar(...)` lo aplica sustituyendo o combinando. El diálogo lo abre Rust.
//
// IIFE y script clásico (NATIVE_DESKTOP_APPS.md §3). Expone `window.DBVProgreso`.
//
// @spec REQ-14, REQ-35, REQ-36, RNF-04

(function () {
  'use strict';

  const CLAVE = 'dbv-rust-course.progreso';
  const VERSION = 2;
  const VACIO = () => ({ version: VERSION, visitados: {}, hechos: {}, codigos: {}, repaso: {} });
  const DIA = 24 * 60 * 60 * 1000;
  /** Días hasta el siguiente repaso según cuántas veces se ha acertado ya en el repaso. @spec REQ-36 */
  const INTERVALOS = Object.freeze([1, 3, 7, 14]);

  const FORMATO = 'dbv-rust-course.progreso';
  const esObjeto = (x) => Boolean(x) && typeof x === 'object' && !Array.isArray(x);
  /** Copia de `obj` con solo las entradas que cumplen `vale(valor)`. */
  const filtrar = (obj, vale) => Object.fromEntries(Object.entries(esObjeto(obj) ? obj : {}).filter(([, v]) => vale(v)));
  const esNumero = (x) => typeof x === 'number' && Number.isFinite(x);

  /** Datos guardados en una versión que se sabe leer → forma actual; `null` si no se reconocen. */
  function migrar(leido) {
    let datos = null;
    const valido = leido && typeof leido === 'object' && !Array.isArray(leido);
    if (valido && (leido.version === 1 || leido.version === VERSION)) {
      datos = { ...VACIO(), ...leido, version: VERSION };
      for (const k of ['visitados', 'hechos', 'codigos', 'repaso']) {
        if (!datos[k] || typeof datos[k] !== 'object' || Array.isArray(datos[k])) datos[k] = {};
      }
    }
    return datos;
  }

  /**
   * Valida el texto de un fichero exportado sin tocar nada. Devuelve `{ok: true, progreso, preferencias}` o
   * `{ok: false, error}` con `error` = `json` (no se puede leer), `formato` (no es de esta app) o `version` (de una
   * versión más nueva de la app). Las entradas con un tipo inesperado se descartan.
   * @spec REQ-35
   */
  function leerPaquete(texto) {
    let resultado = { ok: false, error: 'json' };
    let p = null;
    try {
      p = JSON.parse(texto);
    } catch {
      p = null;
    }
    if (esObjeto(p)) {
      const datos = p.formato === FORMATO ? migrar(p.progreso) : null;
      if (p.formato !== FORMATO || !esObjeto(p.progreso)) resultado = { ok: false, error: 'formato' };
      else if (!esNumero(p.version) || p.version > VERSION || !datos) resultado = { ok: false, error: 'version' };
      else {
        const progreso = {
          version: VERSION,
          visitados: filtrar(datos.visitados, esNumero),
          hechos: filtrar(datos.hechos, esObjeto),
          codigos: filtrar(datos.codigos, (v) => typeof v === 'string'),
          repaso: filtrar(datos.repaso, (r) => esObjeto(r) && esNumero(r.paso) && esNumero(r.proxima)),
        };
        resultado = { ok: true, progreso, preferencias: filtrar(p.preferencias, (v) => typeof v === 'string') };
      }
    }
    return resultado;
  }

  /** Une dos progresos: lo de `local` gana si los dos tienen la misma entrada (no se pierde nada de este equipo). */
  function combinar(local, otro) {
    const visitados = { ...otro.visitados };
    for (const [k, v] of Object.entries(local.visitados)) visitados[k] = Math.min(v, visitados[k] ?? v);
    return {
      version: VERSION,
      visitados,
      hechos: { ...otro.hechos, ...local.hechos },
      codigos: { ...otro.codigos, ...local.codigos },
      repaso: { ...otro.repaso, ...local.repaso },
    };
  }

  /**
   * @param {object} [o]
   * @param {Storage} [o.almacen]  por defecto `localStorage`
   * @param {() => void} [o.alCambiar]  se llama tras cada cambio (el visor refresca sus marcas)
   * @param {() => number} [o.ahora]
   */
  function create(o = {}) {
    const almacen = o.almacen ?? window.localStorage;
    const ahora = o.ahora ?? (() => Date.now());

    function leer() {
      let datos = VACIO();
      try {
        const crudo = almacen.getItem(CLAVE);
        datos = migrar(crudo ? JSON.parse(crudo) : null) ?? VACIO();
      } catch {
        datos = VACIO(); // dañado o ilegible: se empieza de cero, sin romper la app
      }
      return datos;
    }

    /** Guarda; si el almacenamiento falla (lleno, bloqueado) devuelve `false` y la app sigue. */
    function escribir(datos, avisar = true) {
      let guardado = false;
      try {
        almacen.setItem(CLAVE, JSON.stringify(datos));
        guardado = true;
      } catch {
        guardado = false;
      }
      if (guardado && avisar) o.alCambiar?.();
      return guardado;
    }

    const visitar = (capitulo) => {
      const d = leer();
      let hecho = true;
      if (!d.visitados[capitulo]) {
        d.visitados[capitulo] = ahora();
        hecho = escribir(d);
      }
      return hecho;
    };
    const visitado = (capitulo) => Boolean(leer().visitados[capitulo]);
    const resuelto = (id) => Boolean(leer().hechos[id]);
    const marcar = (id, dato = {}) => {
      const d = leer();
      d.hechos[id] = { ...(d.hechos[id] ?? {}), ...dato, fecha: ahora() };
      return escribir(d);
    };
    const dato = (id) => leer().hechos[id] ?? null;
    const guardarCodigo = (id, texto) => {
      const d = leer();
      d.codigos[id] = texto;
      return escribir(d, false); // se guarda al teclear: no refresca las marcas
    };
    const codigo = (id) => leer().codigos[id] ?? null;
    const olvidarCodigo = (id) => {
      const d = leer();
      delete d.codigos[id];
      return escribir(d, false);
    };
    /** `{hechos, total}` de los bloques que se pueden resolver (retos y ejercicios) de un manifiesto. */
    const resumen = (bloques) => {
      const resolubles = bloques.filter((b) => b.tipo === 'reto' || b.tipo === 'ejercicio');
      const d = leer();
      return { hechos: resolubles.filter((b) => d.hechos[b.id]).length, total: resolubles.length };
    };
    /** Ids de los capítulos visitados y de los retos o ejercicios resueltos (solo lectura; lo usa la IA por MCP). */
    const instantanea = () => {
      const d = leer();
      return { visitados: Object.keys(d.visitados), resueltos: Object.keys(d.hechos) };
    };
    /**
     * Un reto fallado entra en el repaso (o vuelve a empezar si ya estaba): toca repasarlo en un día.
     * @spec REQ-36
     */
    const fallar = (id, capitulo) => {
      const d = leer();
      d.repaso[id] = { paso: 0, proxima: ahora() + INTERVALOS[0] * DIA, capitulo: capitulo ?? d.repaso[id]?.capitulo ?? null };
      return escribir(d);
    };
    /**
     * Un acierto en un reto que toca repasar alarga el intervalo; tras el último sale del repaso. Si aún no tocaba, no
     * cambia nada (acertar justo después de fallar no cuenta como repaso). Devuelve `'avanza'`, `'sale'` o `null`.
     * @spec REQ-36
     */
    const acertar = (id) => {
      const d = leer();
      const r = d.repaso[id];
      let efecto = null;
      if (r && r.proxima <= ahora()) {
        const paso = r.paso + 1;
        if (paso >= INTERVALOS.length) {
          delete d.repaso[id];
          efecto = 'sale';
        } else {
          d.repaso[id] = { ...r, paso, proxima: ahora() + INTERVALOS[paso] * DIA };
          efecto = 'avanza';
        }
        escribir(d);
      }
      return efecto;
    };
    /** Retos que toca repasar hoy, los más atrasados primero: `[{id, capitulo, paso}]`. @spec REQ-36 */
    const paraRepasar = () => Object.entries(leer().repaso)
      .filter(([, r]) => r.proxima <= ahora())
      .sort(([, a], [, b]) => a.proxima - b.proxima)
      .map(([id, r]) => ({ id, capitulo: r.capitulo ?? null, paso: r.paso }));
    const tocaRepasar = (id) => { const r = leer().repaso[id]; return Boolean(r && r.proxima <= ahora()); };
    /** Vacía el repaso sin tocar lo resuelto. @spec REQ-36 */
    const vaciarRepaso = () => {
      const d = leer();
      d.repaso = {};
      return escribir(d);
    };
    /** Texto del fichero de exportación. `preferencias` son las claves del almacén que viajan con el progreso. @spec REQ-35 */
    const paquete = (preferencias = {}) => JSON.stringify({
      formato: FORMATO,
      version: VERSION,
      exportado: new Date(ahora()).toISOString(),
      progreso: leer(),
      preferencias,
    }, null, 2);
    /**
     * Aplica un progreso ya validado por `leerPaquete`: `modo` = `sustituir` (queda el del fichero) o `combinar`.
     * @spec REQ-35
     */
    const importar = (progresoImportado, modo) => escribir(modo === 'combinar' ? combinar(leer(), progresoImportado) : progresoImportado);
    const borrar = () => {
      let borrado = true;
      try {
        almacen.removeItem(CLAVE);
      } catch {
        borrado = false;
      }
      if (borrado) o.alCambiar?.();
      return borrado;
    };

    return { visitar, visitado, resuelto, marcar, dato, guardarCodigo, codigo, olvidarCodigo, resumen, instantanea, fallar, acertar, paraRepasar, tocaRepasar, vaciarRepaso, paquete, importar, borrar };
  }

  window.DBVProgreso = Object.freeze({ create, migrar, leerPaquete, CLAVE, FORMATO, VERSION, INTERVALOS });
})();
