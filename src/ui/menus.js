// =============================================================================
// dbv-rust-course — Menús desplegables de la cabecera (Herramientas, Preferencias)
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Cada `.header-menu` tiene un botón y un `role="menu"`. Se abre con clic, Intro, Espacio o ↓; se recorre con las
// flechas, Inicio y Fin; se cierra con Esc (devolviendo el foco al botón), al pulsar fuera o al elegir una opción.
// Las casillas y las opciones excluyentes (`menuitemcheckbox`, `menuitemradio`) cambian su estado desde fuera:
// aquí solo se cierra el menú tras elegir una acción normal.
//
// IIFE y script clásico (NATIVE_DESKTOP_APPS.md §3). Expone `window.DBVMenus`.
//
// @spec RNF-03

(function () {
  'use strict';

  /**
   * @param {HTMLElement} raiz  contiene los `.header-menu`
   * @param {{alAbrir?: (menu: HTMLElement) => void}} [opciones]
   */
  function init(raiz, opciones = {}) {
    const menus = [...raiz.querySelectorAll('.header-menu')].map((contenedor) => ({
      contenedor,
      boton: contenedor.querySelector(':scope > button'),
      panel: contenedor.querySelector('[role="menu"]'),
    }));

    const opcionesDe = (m) => [...m.panel.querySelectorAll('[role^="menuitem"]:not(:disabled)')];
    const abierto = () => menus.find((m) => !m.panel.classList.contains('hidden'));

    function cerrar(m, devolverFoco) {
      m.panel.classList.add('hidden');
      m.boton.setAttribute('aria-expanded', 'false');
      if (devolverFoco) m.boton.focus();
    }

    function abrir(m, foco) {
      const otro = abierto();
      if (otro && otro !== m) cerrar(otro, false);
      opciones.alAbrir?.(m.panel);
      m.panel.classList.remove('hidden');
      m.boton.setAttribute('aria-expanded', 'true');
      const lista = opcionesDe(m);
      if (foco === 'ultimo') lista[lista.length - 1]?.focus();
      else if (foco === 'primero') lista[0]?.focus();
    }

    for (const m of menus) {
      m.boton.addEventListener('click', () => (m.panel.classList.contains('hidden') ? abrir(m, null) : cerrar(m, false)));
      m.boton.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          abrir(m, e.key === 'ArrowDown' ? 'primero' : 'ultimo');
        }
      });
      m.panel.addEventListener('keydown', (e) => {
        const lista = opcionesDe(m);
        const i = lista.indexOf(document.activeElement);
        const ir = (n) => { e.preventDefault(); lista[(n + lista.length) % lista.length]?.focus(); };
        if (e.key === 'ArrowDown') ir(i + 1);
        else if (e.key === 'ArrowUp') ir(i - 1);
        else if (e.key === 'Home') ir(0);
        else if (e.key === 'End') ir(lista.length - 1);
        else if (e.key === 'Tab') cerrar(m, false);
      });
      m.panel.addEventListener('click', (e) => {
        const opcion = e.target.closest('[role="menuitem"]');
        if (opcion && m.panel.contains(opcion)) cerrar(m, false);
      });
    }

    // Esc cierra el menú abierto esté donde esté el foco (en el botón, en una opción o en ninguna parte).
    document.addEventListener('keydown', (e) => {
      const m = abierto();
      if (m && e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        cerrar(m, true);
      }
    }, true);

    document.addEventListener('pointerdown', (e) => {
      const m = abierto();
      if (m && !m.contenedor.contains(e.target)) cerrar(m, false);
    });

    return { cerrarTodos: () => menus.forEach((m) => cerrar(m, false)) };
  }

  window.DBVMenus = Object.freeze({ init });
})();
