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
// IIFE y script clásico (NATIVE_DESKTOP_APPS.md §3). Expone `window.DBVProgreso`.
//
// @spec REQ-14, RNF-04

(function () {
  'use strict';

  const CLAVE = 'dbv-rust-course.progreso';
  const VACIO = () => ({ version: 1, visitados: {}, hechos: {}, codigos: {} });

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
        const leido = crudo ? JSON.parse(crudo) : null;
        if (leido && leido.version === 1 && typeof leido === 'object') datos = { ...VACIO(), ...leido };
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

    return { visitar, visitado, resuelto, marcar, dato, guardarCodigo, codigo, olvidarCodigo, resumen, instantanea, borrar };
  }

  window.DBVProgreso = Object.freeze({ create, CLAVE });
})();
