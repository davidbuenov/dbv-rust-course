// =============================================================================
// dbv-rust-course — Menús de la cabecera en la barra del sistema de macOS
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// En macOS, «Herramientas» y «Preferencias» no van dentro de la ventana (NATIVE_DESKTOP_APPS.md §6 punto 10). El DOM
// sigue siendo la única fuente: aquí se lee, se publica a Rust (`set_native_menu` → `macos_menu.rs`) y, al pulsar una
// entrada nativa, se hace `click()` en el botón original. En Windows y Linux no hace nada.
//
// IIFE y script clásico (NATIVE_DESKTOP_APPS.md §3). Expone `window.DBVNativeMenu`.
//
// @spec REQ-44

(function () {
  'use strict';

  const MENUS = [
    { id: 'tools', panel: '#tools-menu', titulo: 'menu.herramientas' },
    { id: 'prefs', panel: '#prefs-menu', titulo: 'menu.preferencias' },
  ];

  /** Clave estable de una entrada: su id o, en las opciones excluyentes, su atributo `data-*`. */
  function clave(el) {
    if (el.id) return el.id;
    const [nombre, valor] = Object.entries(el.dataset)[0] ?? ['item', ''];
    return `${nombre}-${valor || 'ninguno'}`;
  }

  /**
   * Lee los paneles y devuelve la descripción para Rust y el botón de cada id.
   * @param {Document} doc
   * @param {(clave: string) => string} t
   */
  function leer(doc, t) {
    const botones = new Map();
    const menus = MENUS.map(({ id, panel, titulo }) => {
      const items = [...doc.querySelector(panel).children].map((el, i) => {
        if (el.classList.contains('menu-separator')) return { id: '', kind: 'sep' };
        if (el.classList.contains('menu-heading')) {
          return { id: `${id}:titulo-${i}`, kind: 'heading', label: el.textContent.trim(), enabled: false };
        }
        const texto = el.querySelector('span:not(.menu-item__check):not(.menu-item__keys)');
        const rol = el.getAttribute('role');
        const item = {
          id: `${id}:${clave(el)}`,
          kind: rol === 'menuitemcheckbox' || rol === 'menuitemradio' ? 'check' : 'item',
          label: (texto ?? el).textContent.trim(),
          accel: el.dataset.accel ?? null,
          enabled: !el.disabled,
          checked: el.getAttribute('aria-checked') === 'true',
        };
        botones.set(item.id, el);
        return item;
      });
      return { id, title: t(titulo), items };
    });
    return { spec: { menus }, botones };
  }

  /**
   * @param {{doc?: Document, t: (clave: string) => string, sincronizar: () => void,
   *   invocar: (orden: string, args: object) => Promise<unknown>,
   *   escuchar: (evento: string, alRecibir: (e: {payload: string}) => void) => unknown,
   *   agente?: string, intervalo?: number}} opciones  `sincronizar` pone al día marcas y opciones apagadas
   * @returns {{publicar: () => void, destruir: () => void} | null}  `null` fuera de macOS
   */
  function create({ doc = document, t, sincronizar, invocar, escuchar, agente = navigator.userAgent, intervalo = 500 }) {
    if (!/Macintosh|Mac OS X/.test(agente)) return null;
    let botones = new Map();
    let enviado = '';

    function publicar() {
      sincronizar();
      const leido = leer(doc, t);
      botones = leido.botones;
      const huella = JSON.stringify(leido.spec);
      if (huella === enviado) return;
      enviado = huella;
      // Si falla, los menús de la ventana vuelven a verse: mejor repetidos que inalcanzables.
      Promise.resolve(invocar('set_native_menu', { spec: leido.spec })).catch((error) => {
        enviado = '';
        doc.body.classList.remove('native-menus');
        console.warn('[menu nativo]', error);
      });
    }

    escuchar('menu-item', ({ payload }) => {
      if (payload === 'app:about') doc.querySelector('#btn-about').click();
      else botones.get(payload)?.click();
      // La marca nativa cambia sola al pulsarla: se vuelve a enviar aunque el DOM no haya cambiado.
      enviado = '';
      publicar();
    });
    doc.body.classList.add('native-menus');
    publicar();
    // Lo apagado o marcado depende de estado que no siempre toca el DOM; solo hay IPC si algo cambió.
    const reloj = setInterval(publicar, intervalo);
    return { publicar, destruir: () => clearInterval(reloj) };
  }

  window.DBVNativeMenu = Object.freeze({ create, leer });
})();
