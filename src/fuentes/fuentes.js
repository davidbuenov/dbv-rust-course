// =============================================================================
// dbv-rust-course — Fuentes adaptadas y su licencia
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Lista de lo que el curso adapta o usa de otros autores, con su licencia, para el diálogo «Acerca de». Es la misma
// que la tabla «Fuentes» del README y que `_fuentes` de `curso/comun/bloques.typ` (la atribución dentro de cada
// capítulo): al añadir una fuente hay que cambiar las tres. Un test lo comprueba.
//
// IIFE y script clásico (NATIVE_DESKTOP_APPS.md §3). Expone `window.DBVFuentes`.
//
// @spec REQ-06

(function () {
  'use strict';

  const FUENTES = Object.freeze([
    { id: 'rust-book', nombre: 'The Rust Programming Language', autoria: 'Steve Klabnik, Carol Nichols, Chris Krycho', licencia: 'MIT / Apache-2.0', url: 'https://doc.rust-lang.org/book/' },
    { id: 'brown', nombre: 'The Rust Programming Language: Experimental Edition (Brown University)', autoria: 'Cognitive Engineering Lab, Brown University', licencia: 'MIT / Apache-2.0', url: 'https://rust-book.cs.brown.edu/' },
    { id: 'aquascope', nombre: 'Aquascope', autoria: 'Cognitive Engineering Lab, Brown University', licencia: 'MIT', url: 'https://github.com/cognitive-engineering-lab/aquascope' },
    { id: 'codemirror', nombre: 'CodeMirror 6 y Lezer', autoria: 'Marijn Haverbeke y colaboradores', licencia: 'MIT', url: 'https://codemirror.net/' },
    { id: 'threejs', nombre: 'three.js', autoria: 'three.js authors', licencia: 'MIT', url: 'https://threejs.org/' },
    { id: 'tripo', nombre: 'Profesor Rust y Baby Rust (modelos 3D y animaciones hechos con Tripo AI)', autoria: 'David Bueno Vallejo', licencia: 'MIT', url: 'https://www.tripo3d.ai/' },
  ]);

  /**
   * Pinta la lista de fuentes. `abrir(url)` la abre en el navegador del sistema (si no se pasa, el enlace no navega).
   * @spec REQ-06
   */
  function pintar(lista, o) {
    const items = FUENTES.map((f) => {
      const li = document.createElement('li');
      const enlace = document.createElement('a');
      enlace.href = f.url;
      enlace.textContent = f.nombre;
      enlace.addEventListener('click', (evento) => {
        evento.preventDefault(); // la ventana de la app no debe irse a una web
        o.abrir?.(f.url);
      });
      const detalle = document.createElement('span');
      detalle.textContent = ` — ${f.autoria}. ${o.t('fuentes.licencia', { licencia: f.licencia })}`;
      li.append(enlace, detalle);
      return li;
    });
    lista.replaceChildren(...items);
  }

  window.DBVFuentes = Object.freeze({ lista: FUENTES, pintar });
})();
