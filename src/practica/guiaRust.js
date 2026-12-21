// =============================================================================
// dbv-rust-course — Guía para instalar Rust (no instala nada)
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Decisión del autor (2026-12-21): la aplicación NO descarga ni ejecuta ningún instalador. Detecta qué falta, enseña los
// pasos de la instalación oficial para el sistema del alumno y abre la página oficial cuando él lo pide. El comando de
// `rustup` se muestra para que lo lea y lo ejecute él, en su terminal.
//
// IIFE y script clásico (NATIVE_DESKTOP_APPS.md §3). Expone `window.DBVGuiaRust`.
//
// @spec REQ-24

(function () {
  'use strict';

  /** Única dirección que abre la guía: la página oficial de instalación. */
  const URL_OFICIAL = 'https://www.rust-lang.org/tools/install';

  /** «mac», «windows» o «linux» a partir de lo que dice el navegador (por defecto, «linux»). */
  function plataforma(agente) {
    const texto = String(agente ?? '').toLowerCase();
    let result = 'linux';
    if (texto.includes('win')) result = 'windows';
    else if (texto.includes('mac')) result = 'mac';
    return result;
  }

  /**
   * Texto de la guía: estado detectado y pasos de la instalación oficial para esa plataforma.
   * @param {{plataforma: string, version: string|null, cargo: boolean}} datos
   * @param {(clave: string, vars?: object) => string} t
   * @returns {{titulo: string, texto: string, url: string}}
   * @spec REQ-24
   */
  function guia(datos, t) {
    const estado = t('guia.estado', {
      rustc: datos.version ?? t('guia.noEncontrado'),
      cargo: datos.cargo ? t('guia.encontrado') : t('guia.noEncontrado'),
    });
    const completo = datos.version !== null && datos.cargo;
    const lineas = completo
      ? [estado, t('guia.todoListo'), t('guia.desinstalar')]
      : [estado, t('guia.noInstala'), t('guia.paso1', { url: URL_OFICIAL }), t(`guia.paso2.${datos.plataforma}`), t('guia.paso3'), t('guia.desinstalar')];
    return { titulo: t('guia.titulo'), texto: lineas.join('\n\n'), url: URL_OFICIAL };
  }

  window.DBVGuiaRust = Object.freeze({ guia, plataforma, URL_OFICIAL });
})();
