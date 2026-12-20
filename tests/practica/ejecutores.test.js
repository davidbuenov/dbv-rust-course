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
    expect(traducirResultado({ ...base, stdout: 'hola\n' }, t)).toEqual({ exito: true, cancelada: false, salida: 'hola\n', error: '', detalle: '' });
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
    expect(respuesta).toEqual({ ok: true, value: { exito: true, cancelada: false, salida: 'ok', error: '', detalle: '' } });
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
