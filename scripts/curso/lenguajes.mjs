// =============================================================================
// dbv-rust-course — Ejecutores de los otros lenguajes de las comparaciones
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Cada ejemplo de un bloque `#comparacion` lleva su salida esperada; aquí se ejecuta con el intérprete o el compilador
// oficial de su lenguaje para comprobarla (las comparaciones incorrectas son un riesgo del curso, SPECIFICATIONS §10).
// Si un programa no está instalado, se dice y el ejemplo se omite; el CI los instala todos.
//
// @spec REQ-38

import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolverBinario } from './construir.mjs';

const ESPERA_MS = 120_000;
const exe = (nombre) => (process.platform === 'win32' ? `${nombre}.exe` : nombre);

/** Lanza un programa sin shell. `null` si no se pudo lanzar (no está instalado). */
function lanzar(bin, args, opciones = {}) {
  const r = spawnSync(resolverBinario(bin), args, { encoding: 'utf8', timeout: ESPERA_MS, input: '', ...opciones });
  return r.error ? null : r;
}

/**
 * En Windows sin g++ ni clang++, el compilador de Visual Studio (`cl`), que ya está si se instaló Rust con MSVC. Solo
 * funciona dentro del entorno de `vcvars64.bat`, así que se lanza con `cmd /c` (las rutas son las de la carpeta temporal).
 */
function vcvars() {
  let result = null;
  if (process.platform === 'win32') {
    const vswhere = join(process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'Microsoft Visual Studio', 'Installer', 'vswhere.exe');
    const r = existsSync(vswhere) ? lanzar(vswhere, ['-latest', '-products', '*', '-requires', 'Microsoft.VisualStudio.Component.VC.Tools.x86.x64', '-property', 'installationPath'], { timeout: 30_000 }) : null;
    const ruta = r?.status === 0 ? join(r.stdout.trim(), 'VC', 'Auxiliary', 'Build', 'vcvars64.bat') : '';
    if (ruta && existsSync(ruta)) result = ruta;
  }
  return result;
}

/** Un candidato «responde» si `--version` termina bien; `msvc` es especial: basta con encontrar su entorno. */
const responde = (bin) => (bin === 'msvc' ? Boolean(vcvars()) : lanzar(bin, ['--version'], { timeout: 30_000 })?.status === 0);

const pasosCpp = (bin, { dir, fichero }) => {
  const programa = join(dir, exe('programa'));
  const compilar = bin === 'msvc'
    ? ['cmd.exe', ['/d', '/s', '/c', `""${vcvars()}" >nul && cl /nologo /std:c++20 /EHsc /Fe:"${programa}" "${fichero}" >nul"`], { windowsVerbatimArguments: true }]
    : [bin, ['-std=c++20', '-O0', '-pthread', '-o', programa, fichero]];
  return [compilar, [programa, []]];
};

/**
 * Cómo se ejecuta cada lenguaje: los candidatos a programa (el primero que responda) y los pasos, cada uno
 * `[programa, args, opciones?]`; el último es el que imprime la salida. `{dir, fichero}` son la carpeta temporal y la
 * ruta del fuente.
 */
export const EJECUTORES = {
  python: { candidatos: ['python3', 'python'], fichero: 'main.py', pasos: (bin, { fichero }) => [[bin, ['-I', fichero]]], entorno: { PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' } },
  javascript: { candidatos: ['node'], fichero: 'main.js', pasos: (bin, { fichero }) => [[bin, [fichero]]] },
  // Script de C# de un solo fichero (.NET 10 o posterior): `dotnet run main.cs`.
  csharp: { candidatos: ['dotnet'], fichero: 'main.cs', pasos: (bin, { fichero }) => [[bin, ['run', fichero]]], entorno: { DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1', DOTNET_SYSTEM_GLOBALIZATION_INVARIANT: '1' } }, // sin invariante, «3,5» en un Windows en español
  // Lanzador de un fichero de Java (11 o posterior): la clase pública puede llamarse como sea.
  java: { candidatos: ['java'], fichero: 'Main.java', pasos: (bin, { fichero }) => [[bin, ['-Dstdout.encoding=UTF-8', '-Duser.language=en', fichero]]] },
  cpp: { candidatos: ['g++', 'clang++', 'msvc'], fichero: 'main.cpp', pasos: pasosCpp },
};

/** Programa disponible para un lenguaje (el primer candidato que responde), o `null`. Se recuerda por proceso. */
const encontrados = new Map();
export function programaDe(lenguaje) {
  if (!encontrados.has(lenguaje)) {
    const e = EJECUTORES[lenguaje];
    encontrados.set(lenguaje, e?.candidatos.find(responde) ?? null);
  }
  return encontrados.get(lenguaje);
}

/** Misma normalización que los retos de «predecir»: saltos de Windows y espacios al final de cada línea fuera. */
export const normalizar = (texto) => String(texto).replace(/\r\n/g, '\n').split('\n').map((l) => l.trimEnd()).join('\n').trim();

/**
 * Ejecuta un ejemplo y compara su salida con la esperada.
 * @returns {{estado: 'ok'|'omitido'|'fallo', motivo?: string}}
 */
const hechos = new Map();
export function ejecutarEjemplo(ejemplo) {
  // Los ejemplos de cada idioma suelen tener el mismo código: se ejecuta una vez por proceso.
  const clave = JSON.stringify([ejemplo.lenguaje, ejemplo.codigo, ejemplo.salida]);
  if (!hechos.has(clave)) hechos.set(clave, ejecutarUnaVez(ejemplo));
  return hechos.get(clave);
}

function ejecutarUnaVez({ lenguaje, codigo, salida }) {
  const e = EJECUTORES[lenguaje];
  const bin = e ? programaDe(lenguaje) : null;
  let result;
  if (!e) result = { estado: 'fallo', motivo: `lenguaje desconocido «${lenguaje}»` };
  else if (!bin) result = { estado: 'omitido', motivo: `no está instalado (${e.candidatos.join(' o ')})` };
  else {
    const dir = mkdtempSync(join(tmpdir(), `curso-${lenguaje}-`));
    try {
      const fichero = join(dir, e.fichero);
      writeFileSync(fichero, codigo);
      const pasos = e.pasos(bin, { dir, fichero });
      let ultimo = null;
      for (const [programa, args, extra] of pasos) {
        if (ultimo && ultimo.status !== 0) break;
        ultimo = lanzar(programa, args, { cwd: dir, env: { ...process.env, ...(e.entorno ?? {}) }, ...extra }) ?? { status: -1, stdout: '', stderr: `no se pudo lanzar ${programa}` };
      }
      if (ultimo.status !== 0) result = { estado: 'fallo', motivo: `termina con error (${ultimo.status})\n${(ultimo.stderr || ultimo.stdout || '').slice(0, 500)}` };
      else if (normalizar(ultimo.stdout) !== normalizar(salida)) result = { estado: 'fallo', motivo: `imprime «${normalizar(ultimo.stdout)}» y el curso dice «${normalizar(salida)}»` };
      else result = { estado: 'ok' };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  return result;
}
