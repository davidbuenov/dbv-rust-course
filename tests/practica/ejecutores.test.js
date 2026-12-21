// =============================================================================
// dbv-rust-course — Tests del adaptador del ejecutor local
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// @spec REQ-10

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

new Function('window', readFileSync(resolve(process.cwd(), 'src/practica/ejecutores.js'), 'utf8'))(window);
const { local, traducirResultado } = window.DBVEjecutores;

const t = (clave, vars = {}) => `${clave}${Object.keys(vars).length ? JSON.stringify(vars) : ''}`;
const base = { success: true, phase: 'run', stdout: '', stderr: '', exitCode: 0, timedOut: false, cancelled: false, truncated: false, limitSecs: 10 };

describe('traducirResultado', () => {
  it('un programa que termina bien lleva su salida y ningún aviso', () => {
    expect(traducirResultado({ ...base, stdout: 'hola\n' }, t)).toEqual({ exito: true, cancelada: false, salida: 'hola\n', error: '', detalle: '', enVivo: false });
  });

  it('un error de compilación enseña el mensaje de rustc y no añade código de salida', () => {
    const r = traducirResultado({ ...base, success: false, phase: 'compile', stderr: 'error[E0382]', exitCode: 1 }, t);
    expect(r.exito).toBe(false);
    expect(r.error).toBe('error[E0382]');
    expect(r.detalle).toBe('');
  });

  it('un pánico añade el código de salida', () => {
    expect(traducirResultado({ ...base, success: false, exitCode: 101 }, t).detalle).toBe('practica.codigoSalida{"codigo":101}');
  });

  it('el tiempo agotado y la salida recortada se avisan, sin código de salida', () => {
    const r = traducirResultado({ ...base, success: false, timedOut: true, truncated: true, exitCode: null }, t);
    expect(r.detalle).toBe('practica.tiempoAgotado{"s":10}\npractica.salidaRecortada');
  });

  it('una ejecución cancelada se marca como tal', () => {
    expect(traducirResultado({ ...base, success: false, cancelled: true, exitCode: null }, t).cancelada).toBe(true);
  });
});

describe('local', () => {
  it('detectar guarda la versión y la disponibilidad', async () => {
    const invoke = vi.fn().mockResolvedValue({ path: '/x/rustc', version: 'rustc 1.100.0' });
    const e = local({ invoke, t });
    expect(e.disponible()).toBe(false);
    await e.detectar();
    expect(e.disponible()).toBe(true);
    expect(e.version()).toBe('rustc 1.100.0');
  });

  it('sin rustc (null) o con error, no hay ejecutor', async () => {
    for (const invoke of [vi.fn().mockResolvedValue(null), vi.fn().mockRejectedValue('fallo')]) {
      const e = local({ invoke, t });
      await e.detectar();
      expect(e.disponible()).toBe(false);
    }
  });

  it('ejecutar llama a runner_run con el código y devuelve el contrato del panel', async () => {
    const invoke = vi.fn().mockResolvedValue({ ...base, stdout: 'ok' });
    const respuesta = await local({ invoke, t }).ejecutar({ codigo: 'fn main(){}' });
    expect(invoke).toHaveBeenCalledWith('runner_run', { code: 'fn main(){}', tests: false });
    expect(respuesta).toEqual({ ok: true, value: { exito: true, cancelada: false, salida: 'ok', error: '', detalle: '', enVivo: false } });
  });

  it('si el comando falla (otra ejecución en curso), devuelve el error en texto', async () => {
    const invoke = vi.fn().mockRejectedValue('ya hay una ejecución en curso');
    expect(await local({ invoke, t }).ejecutar({ codigo: 'x' })).toEqual({ ok: false, error: 'ya hay una ejecución en curso' });
  });

  it('detener llama a runner_cancel y no falla si el comando falla', async () => {
    const invoke = vi.fn().mockRejectedValue('x');
    await expect(local({ invoke, t }).detener()).resolves.toBeUndefined();
    expect(invoke).toHaveBeenCalledWith('runner_cancel');
  });
});

const { playground } = window.DBVEjecutores;
const respuestaHttp = (status, json) => ({ ok: status >= 200 && status < 300, status, json: async () => json });

describe('playground', () => {
  it('sin permiso del alumno no se envía nada', async () => {
    const fetch = vi.fn();
    const r = await playground({ fetch, avisar: async () => false, t }).ejecutar({ codigo: 'x' });
    expect(fetch).not.toHaveBeenCalled();
    expect(r).toEqual({ ok: false, error: 'practica.envioCancelado' });
  });

  it('envía solo el código y la configuración, y traduce la respuesta', async () => {
    const fetch = vi.fn().mockResolvedValue(respuestaHttp(200, { success: true, stdout: 'hola\n', stderr: 'Compiling…', exitDetail: '' }));
    const r = await playground({ fetch, avisar: async () => true, t }).ejecutar({ codigo: 'fn main(){}', tests: true });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe('https://play.rust-lang.org/execute');
    expect(JSON.parse(init.body)).toEqual({ channel: 'stable', mode: 'debug', edition: '2024', crateType: 'bin', tests: true, backtrace: false, code: 'fn main(){}' });
    expect(r).toEqual({ ok: true, value: { exito: true, salida: 'hola\n', error: 'Compiling…', detalle: '' } });
  });

  it('un programa que falla es un resultado, no un error del servicio', async () => {
    const fetch = vi.fn().mockResolvedValue(respuestaHttp(200, { success: false, stdout: '', stderr: 'error[E0382]' }));
    expect((await playground({ fetch, avisar: async () => true, t }).ejecutar({ codigo: 'x' })).value.exito).toBe(false);
  });

  it('el tiempo agotado del servidor (HTTP 500) se explica como tal', async () => {
    const fetch = vi.fn().mockResolvedValue(respuestaHttp(500, { error: 'The operation timed out after 10s' }));
    const r = await playground({ fetch, avisar: async () => true, t }).ejecutar({ codigo: 'x' });
    expect(r.value.detalle).toBe('practica.tiempoAgotado{"s":10}');
  });

  it('otro error HTTP y la falta de red dan mensajes distintos', async () => {
    const e = (fetch) => playground({ fetch, avisar: async () => true, t }).ejecutar({ codigo: 'x' });
    expect(await e(vi.fn().mockResolvedValue(respuestaHttp(503, null)))).toEqual({ ok: false, error: 'practica.playgroundError{"codigo":503}' });
    expect(await e(vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))).toEqual({ ok: false, error: 'practica.sinRed' });
  });

  it('detener aborta la petición en curso', async () => {
    let senal;
    const fetch = vi.fn((url, init) => { senal = init.signal; return new Promise((_, rechazar) => init.signal.addEventListener('abort', () => rechazar(new Error('abort')))); });
    const e = playground({ fetch, avisar: async () => true, t });
    const pendiente = e.ejecutar({ codigo: 'x' });
    await new Promise((r) => setTimeout(r, 0));
    await e.detener();
    expect(senal.aborted).toBe(true);
    expect((await pendiente).ok).toBe(false);
  });
});

describe('entrada por teclado y crates (REQ-22, REQ-23)', () => {
  const dep = { name: 'rand', version: '0.10' };

  it('con alSalida escucha el evento runner-output y deja de escuchar al terminar', async () => {
    const dejar = vi.fn();
    let recibir;
    const listen = vi.fn(async (_evento, cb) => { recibir = cb; return dejar; });
    const invoke = vi.fn(async () => { recibir({ payload: { stream: 'stdout', text: 'hola ' } }); return { ...base, live: true }; });
    const salidas = [];
    const r = await local({ invoke, t, listen }).ejecutar({ codigo: 'x', alSalida: (e) => salidas.push(e.text) });
    expect(listen).toHaveBeenCalledWith('runner-output', expect.any(Function));
    expect(salidas).toEqual(['hola ']);
    expect(r.value.enVivo).toBe(true);
    expect(dejar).toHaveBeenCalled();
  });

  it('enviar y cerrarEntrada llaman a los comandos de Rust', async () => {
    const invoke = vi.fn().mockResolvedValue(undefined);
    const e = local({ invoke, t });
    await e.enviar('42');
    await e.cerrarEntrada();
    expect(invoke).toHaveBeenCalledWith('runner_send_input', { text: '42' });
    expect(invoke).toHaveBeenCalledWith('runner_close_input');
  });

  it('con crates pide permiso nombrándolos, usa cargo y no vuelve a preguntar por los mismos', async () => {
    const invoke = vi.fn(async (orden) => (orden === 'runner_detect' ? { path: '/x', version: '1' } : orden === 'runner_has_cargo' ? true : { ...base, stdout: 'ok' }));
    const avisarCrates = vi.fn(async () => true);
    const e = local({ invoke, t, avisarCrates });
    await e.detectar();
    const r = await e.ejecutar({ codigo: 'x', dependencias: [dep] });
    expect(avisarCrates).toHaveBeenCalledWith([dep]);
    expect(invoke).toHaveBeenCalledWith('runner_run_cargo', { code: 'x', dependencies: [dep] });
    expect(r.ok).toBe(true);
    await e.ejecutar({ codigo: 'x', dependencias: [dep] });
    expect(avisarCrates).toHaveBeenCalledTimes(1);
  });

  it('si el alumno no acepta, no se ejecuta nada y no se descarga', async () => {
    const invoke = vi.fn(async (orden) => (orden === 'runner_detect' ? { path: '/x', version: '1' } : orden === 'runner_has_cargo' ? true : { ...base }));
    const e = local({ invoke, t, avisarCrates: async () => false });
    await e.detectar();
    const r = await e.ejecutar({ codigo: 'x', dependencias: [dep] });
    expect(r).toEqual({ ok: false, error: 'practica.crateRechazado' });
    expect(invoke).not.toHaveBeenCalledWith('runner_run_cargo', expect.anything());
  });

  it('sin cargo en el equipo lo dice antes de preguntar', async () => {
    const invoke = vi.fn(async (orden) => (orden === 'runner_detect' ? { path: '/x', version: '1' } : orden === 'runner_has_cargo' ? false : { ...base }));
    const avisarCrates = vi.fn(async () => true);
    const e = local({ invoke, t, avisarCrates });
    await e.detectar();
    expect(await e.ejecutar({ codigo: 'x', dependencias: [dep] })).toEqual({ ok: false, error: 'practica.sinCargo' });
    expect(avisarCrates).not.toHaveBeenCalled();
  });

  it('el Playground no ejecuta crates y avisa de que no admite teclado', async () => {
    const fetch = vi.fn().mockResolvedValue(respuestaHttp(200, { success: true, stdout: '', stderr: '' }));
    const p = playground({ fetch, avisar: async () => true, t });
    expect(await p.ejecutar({ codigo: 'x', dependencias: [dep] })).toEqual({ ok: false, error: 'practica.necesitaLocal' });
    expect(fetch).not.toHaveBeenCalled();
    const r = await p.ejecutar({ codigo: 'use std::io::stdin;' });
    expect(r.value.detalle).toBe('practica.playgroundSinEntrada');
  });
});
