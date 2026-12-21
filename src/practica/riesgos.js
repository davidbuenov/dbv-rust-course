// =============================================================================
// dbv-rust-course — Riesgos del código que propone la IA
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Antes de ejecutar por primera vez un código que llegó de la IA (herramientas MCP, REQ-29) la app avisa si toca
// archivos, la red, otros procesos, el entorno o usa `unsafe`. Es un AVISO para que el alumno lo lea, no un aislamiento:
// el código se ejecuta con los permisos del usuario (RNF-05) y un detector de texto se esquiva con macros o nombres
// compuestos. Por eso la decisión final es siempre del alumno y nunca hay ejecución automática.
//
// IIFE y script clásico (NATIVE_DESKTOP_APPS.md §3). Expone `window.DBVRiesgos`.
//
// @spec REQ-29, RNF-05

(function () {
  'use strict';

  /** Cada riesgo: clave (para el texto de la interfaz) y lo que lo delata. */
  const REGLAS = [
    { clave: 'archivos', patron: /\b(?:fs|File|OpenOptions|remove_file|remove_dir|remove_dir_all|create_dir|create_dir_all|read_to_string|rename)\b\s*(?:::|\(|\{)|\buse\s+std::(?:fs|\{[^}]*\bfs\b)/ },
    { clave: 'red', patron: /\b(?:TcpStream|TcpListener|UdpSocket|ToSocketAddrs)\b|\bnet\s*::|\buse\s+std::\{[^}]*\bnet\b/ },
    { clave: 'procesos', patron: /\bCommand\b\s*::|\bprocess\s*::\s*(?:Command|exit|abort)|\buse\s+std::process\b|\buse\s+std::\{[^}]*\bprocess\b/ },
    { clave: 'entorno', patron: /\benv\s*::\s*(?:var|vars|args|set_var|remove_var|current_dir|set_current_dir)\b|\buse\s+std::env\b|\buse\s+std::\{[^}]*\benv\b/ },
    { clave: 'unsafe', patron: /\bunsafe\b|\bextern\s+"C"|\blibc\b/ },
  ];

  /** Quita comentarios y literales de cadena: un `// unsafe` o un `"fs::"` en un texto no es un riesgo. */
  function sinTextos(codigo) {
    return codigo
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/\/\/[^\n]*/g, ' ')
      .replace(/r#*"[\s\S]*?"#*/g, '""')
      .replace(/"(?:\\.|[^"\\])*"/g, '""');
  }

  /** Las claves de riesgo que aparecen en `codigo` (sin repetir, en orden fijo). */
  function detectar(codigo) {
    const limpio = sinTextos(String(codigo ?? ''));
    return REGLAS.filter((regla) => regla.patron.test(limpio)).map((regla) => regla.clave);
  }

  window.DBVRiesgos = { detectar };
})();
