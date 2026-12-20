// =============================================================================
// dbv-rust-course — Ejecutor local: adapta los comandos de Rust al contrato del panel de práctica
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// El panel (practica.js) espera `{ok, value:{exito, salida, error, detalle}} | {ok:false, error}`; el comando
// `runner_run` de Rust devuelve `RunResult` (src-tauri/src/runner.rs). Aquí se traduce, y los avisos
// («se pasó del tiempo», «salida recortada»…) salen en el idioma de la interfaz.
//
// IIFE y script clásico (NATIVE_DESKTOP_APPS.md §3). Expone `window.DBVEjecutores`.
//
// @spec REQ-10

(function () {
  'use strict';

  /**
   * Convierte el resultado de Rust en lo que muestra el panel.
   * @spec REQ-10
   */
  function traducirResultado(r, t) {
    const detalles = [];
    if (r.timedOut) detalles.push(t('practica.tiempoAgotado', { s: r.limitSecs }));
    if (r.truncated) detalles.push(t('practica.salidaRecortada'));
    if (!r.success && !r.timedOut && !r.cancelled && r.phase === 'run' && r.exitCode !== null && r.exitCode !== undefined) {
      detalles.push(t('practica.codigoSalida', { codigo: r.exitCode }));
    }
    return { exito: Boolean(r.success), cancelada: Boolean(r.cancelled), salida: r.stdout || '', error: r.stderr || '', detalle: detalles.join('\n') };
  }

  /**
   * Ejecutor con `rustc` del equipo.
   * @param {object} o
   * @param {(orden: string, args?: object) => Promise<any>} o.invoke  `window.__TAURI__.core.invoke`
   * @param {(clave: string, vars?: object) => string} o.t
   * @spec REQ-10
   */
  function local(o) {
    let rustc = null;

    async function detectar() {
      let info = null;
      try {
        info = (await o.invoke('runner_detect')) || null;
      } catch {
        info = null;
      }
      rustc = info;
      return rustc;
    }

    async function ejecutar({ codigo, tests = false }) {
      let respuesta;
      try {
        respuesta = { ok: true, value: traducirResultado(await o.invoke('runner_run', { code: codigo, tests }), o.t) };
      } catch (e) {
        respuesta = { ok: false, error: String(e) };
      }
      return respuesta;
    }

    async function detener() {
      try {
        await o.invoke('runner_cancel');
      } catch {
        /* nada que cancelar */
      }
    }

    return { detectar, ejecutar, detener, disponible: () => rustc !== null, version: () => (rustc ? rustc.version : null) };
  }

  const PLAYGROUND = 'https://play.rust-lang.org/execute';
  const ESPERA_MAX_MS = 30000;

  /**
   * Ejecutor en el Rust Playground oficial. El código del alumno sale del equipo, así que antes del primer envío se
   * pide permiso (`o.avisar`). Sin red, o si el servicio falla, se explica en lugar de fallar en silencio.
   * @param {object} o
   * @param {typeof fetch} o.fetch
   * @param {() => Promise<boolean>} o.avisar  avisa de que el código sale del equipo; `true` si el alumno acepta
   * @param {(clave: string, vars?: object) => string} o.t
   * @spec REQ-11, RNF-04
   */
  function playground(o) {
    let control = null;

    async function ejecutar({ codigo, tests = false }) {
      let respuesta;
      if (!(await o.avisar())) {
        respuesta = { ok: false, error: o.t('practica.envioCancelado') };
      } else {
        control = new AbortController();
        const aviso = setTimeout(() => control.abort(), ESPERA_MAX_MS);
        try {
          const http = await o.fetch(PLAYGROUND, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            signal: control.signal,
            body: JSON.stringify({ channel: 'stable', mode: 'debug', edition: '2024', crateType: 'bin', tests, backtrace: false, code: codigo }),
          });
          const json = await http.json().catch(() => null);
          if (http.ok && json) {
            respuesta = { ok: true, value: { exito: Boolean(json.success), salida: json.stdout || '', error: json.stderr || '', detalle: '' } };
          } else if (/timed out/i.test(String(json?.error ?? ''))) {
            respuesta = { ok: true, value: { exito: false, salida: '', error: '', detalle: o.t('practica.tiempoAgotado', { s: 10 }) } };
          } else {
            respuesta = { ok: false, error: o.t('practica.playgroundError', { codigo: http.status }) };
          }
        } catch {
          respuesta = { ok: false, error: o.t('practica.sinRed') };
        } finally {
          clearTimeout(aviso);
          control = null;
        }
      }
      return respuesta;
    }

    async function detener() {
      control?.abort();
    }

    return { ejecutar, detener };
  }

  window.DBVEjecutores = Object.freeze({ local, playground, traducirResultado });
})();
