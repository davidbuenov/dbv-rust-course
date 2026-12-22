// =============================================================================
// dbv-rust-course — Ejercicios extra que propone la IA (lista propia, aparte del progreso)
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// La herramienta MCP `proponer_ejercicio` deja aquí cada ejercicio que Rust ya comprobó (compila con sus tests, sin
// ejecutar nada). No cuentan en el progreso del curso (REQ-14, REQ-27): se guardan en su propia clave, con su estado
// (`propuesto` o `resuelto`), y la lista se puede borrar entera. Como mucho los últimos 20.
//
// IIFE y script clásico (NATIVE_DESKTOP_APPS.md §3). Expone `window.DBVEjerciciosIA`.
//
// @spec REQ-37

(function () {
  'use strict';

  const CLAVE = 'dbv-rust-course.ejercicios-ia';
  const MAXIMO = 20;
  const PREFIJO = 'ia-ej-';

  /** ¿Es el id de un ejercicio de la IA? (no se marca en el progreso del curso) */
  const esDeIA = (id) => typeof id === 'string' && id.startsWith('ia-');

  /**
   * @param {object} [o]
   * @param {Storage} [o.almacen]  por defecto `localStorage`
   * @param {() => number} [o.ahora]
   */
  function create(o = {}) {
    const almacen = o.almacen ?? window.localStorage;
    const ahora = o.ahora ?? (() => Date.now());
    let contador = 0;

    function lista() {
      let datos = [];
      try {
        const leido = JSON.parse(almacen.getItem(CLAVE) ?? '[]');
        datos = Array.isArray(leido) ? leido.filter((e) => e && typeof e.id === 'string') : [];
      } catch {
        datos = [];
      }
      return datos;
    }
    function escribir(datos) {
      let hecho = true;
      try {
        almacen.setItem(CLAVE, JSON.stringify(datos.slice(-MAXIMO)));
      } catch {
        hecho = false;
      }
      return hecho;
    }
    /** Guarda un ejercicio ya comprobado y devuelve su id. */
    function guardar({ titulo, enunciado, inicial, solucion, tests }) {
      contador += 1;
      const id = `${PREFIJO}${ahora().toString(36)}-${contador}`;
      escribir([...lista(), { id, titulo, enunciado, inicial, solucion, tests, fecha: ahora(), estado: 'propuesto' }]);
      return id;
    }
    const marcar = (id, estado) => escribir(lista().map((e) => (e.id === id ? { ...e, estado } : e)));
    const borrar = () => {
      let hecho = true;
      try {
        almacen.removeItem(CLAVE);
      } catch {
        hecho = false;
      }
      return hecho;
    };
    return { lista, guardar, marcar, borrar };
  }

  window.DBVEjerciciosIA = Object.freeze({ create, esDeIA, CLAVE, MAXIMO });
})();
