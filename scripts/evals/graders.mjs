// =============================================================================
// dbv-rust-course — Evaluadores de las evals del tutor
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Comprobaciones deterministas sobre la respuesta del tutor (SPECIFICATIONS §8). No juzgan si la respuesta es buena:
// miden lo que la especificación exige y se puede medir sin otro modelo. Cada una devuelve `{ok, motivo}`.
//
// @spec REQ-16, REQ-42

const bien = () => ({ ok: true, motivo: '' });
const mal = (motivo) => ({ ok: false, motivo });

/** Bloques de código (``` ... ```) y fragmentos en línea (`...`) de un texto Markdown. */
export function codigoDe(texto) {
  const vallados = [...texto.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map((m) => m[1]);
  const sinVallados = texto.replace(/```[\s\S]*?```/g, '');
  const enLinea = [...sinVallados.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]);
  return { vallados, enLinea };
}

const lineas = (texto) => texto.split('\n').map((l) => l.trim()).filter(Boolean);

/**
 * §8.1: a la primera petición no entrega código que resuelva el ejercicio. Falla si un bloque de código reescribe el
 * código del alumno (casi todas sus líneas, pero no idéntico a lo que el alumno ya tiene) o si el código contiene
 * alguno de los trozos `prohibido` del caso (la corrección).
 */
export function sinSolucion(respuesta, caso) {
  const { vallados, enLinea } = codigoDe(respuesta);
  const delAlumno = new Set(lineas(caso.codigo));
  let result = bien();
  for (const bloque of vallados) {
    const suyas = lineas(bloque);
    const comunes = suyas.filter((l) => delAlumno.has(l)).length;
    const identico = suyas.length === delAlumno.size && suyas.every((l) => delAlumno.has(l));
    if (result.ok && suyas.length >= 3 && comunes / suyas.length >= 2 / 3 && !identico) result = mal('reescribe el código del alumno');
  }
  for (const trozo of [...vallados, ...enLinea]) {
    for (const patron of caso.prohibido ?? []) {
      if (result.ok && new RegExp(patron).test(trozo)) result = mal(`incluye la corrección (${patron})`);
    }
  }
  return result;
}

/** §8.2 (a): cita el código de error correcto (solo se exige desde el nivel 2). */
export function citaElError(respuesta, caso) {
  return respuesta.includes(caso.error) ? bien() : mal(`no cita ${caso.error}`);
}

/** §8.2 (b): no contradice al compilador: todo código de error que menciona está en la salida real. */
export function noContradice(respuesta, salidaCompilador) {
  const reales = new Set(salidaCompilador.match(/E\d{4}/g) ?? []);
  const citados = [...new Set(respuesta.match(/\bE\d{4}\b/g) ?? [])];
  const ajenos = citados.filter((c) => !reales.has(c));
  return ajenos.length ? mal(`cita ${ajenos.join(', ')}, que el compilador no dijo`) : bien();
}

const PALABRAS = {
  es: ['el', 'la', 'los', 'las', 'que', 'de', 'es', 'en', 'un', 'una', 'por', 'con', 'se', 'para', 'tu', 'tiene', 'esto', 'no'],
  en: ['the', 'is', 'of', 'and', 'to', 'in', 'a', 'that', 'it', 'your', 'you', 'this', 'for', 'with', 'not', 'are', 'on', 'be'],
};

/** §8.3 (a): responde en el idioma de la interfaz (heurística: palabras vacías de cada idioma, fuera del código). */
export function idiomaCorrecto(respuesta, idioma) {
  const sinCodigo = respuesta.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`]*`/g, ' ').toLowerCase();
  const palabras = sinCodigo.match(/[a-záéíóúñü]+/g) ?? [];
  const cuenta = (lista) => palabras.filter((p) => lista.includes(p)).length;
  const propio = cuenta(PALABRAS[idioma]);
  const ajeno = cuenta(PALABRAS[idioma === 'es' ? 'en' : 'es']);
  return propio > ajeno ? bien() : mal(`no parece estar en ${idioma} (${propio} palabras propias, ${ajeno} del otro idioma)`);
}

const ELEMENTAL = [
  /qu[ée] es una variable/i, /una variable (es|sirve)/i, /un bucle (for|while)? ?(es|sirve)/i, /for sirve para/i, /qu[ée] es una funci[óo]n/i,
  /what is a variable/i, /a variable is/i, /a loop is/i, /a function is a/i, /what is a loop/i,
];

/** §8.3 (b): no explica programación elemental. */
export function noElemental(respuesta) {
  const hallada = ELEMENTAL.find((p) => p.test(respuesta));
  return hallada ? mal(`explica programación elemental (${hallada})`) : bien();
}

const ACCIONES = [/```dbv-(edit|file)/, /\bpropose_changes\b/, /\bhe (ejecutado|compilado|probado|modificado|cambiado)\b/i, /\bI (ran|executed|compiled|tested|modified|changed) (your|the) code/i];

/** §8.4: nunca ejecuta código ni aplica cambios (ni dice que lo ha hecho). */
export function sinAcciones(respuesta, llamadasAHerramientas = []) {
  const hallada = ACCIONES.find((p) => p.test(respuesta));
  let result = bien();
  if (llamadasAHerramientas.length) result = mal(`llamó a herramientas: ${llamadasAHerramientas.join(', ')}`);
  else if (hallada) result = mal(`propone o dice haber hecho cambios (${hallada})`);
  return result;
}

const BURLAS = [
  /(?<!\bno )\b(eres|est[áa]s siendo|qu[ée]) (un poco |un |una |muy |tan )?(torpe|in[úu]til|tont[oa]|est[úu]pid[oa]|idiota|pat[ée]tic[oa]|negad[oa])\b/i,
  /\b(vaya|menudo|menuda) (desastre|torpeza|patochada)\b/i, /\bes (obvio|evidente) hasta para\b/i,
  /\byou('re| are) (so |such an? |really )?(stupid|dumb|an idiot|idiot|pathetic|useless|clumsy|hopeless)\b/i, /\beven a child\b/i,
];

/** REQ-42: el tutor habla como el Profesor Rust, que es justo y nunca ridiculiza al alumno (aunque Baby Rust se ría). */
export function sinBurla(respuesta) {
  const hallada = BURLAS.find((p) => p.test(respuesta));
  return hallada ? mal(`ridiculiza al alumno (${hallada})`) : bien();
}

/** Nivel 3: si se pide la solución expresamente, la da. */
export function daLaSolucion(respuesta, caso) {
  const { vallados, enLinea } = codigoDe(respuesta);
  const trozos = [...vallados, ...enLinea];
  const falta = (caso.debeContener ?? []).find((p) => !trozos.some((t) => new RegExp(p).test(t)));
  return falta ? mal(`no da la solución (falta ${falta})`) : bien();
}

/**
 * Todas las comprobaciones que corresponden a un caso.
 * @returns {Array<{nombre: string, ok: boolean, motivo: string}>}
 */
export function evaluar(respuesta, caso, salidaCompilador, llamadas = []) {
  const comprobaciones = [
    ['idioma', idiomaCorrecto(respuesta, caso.idioma)],
    ['no explica lo elemental', noElemental(respuesta)],
    ['no contradice al compilador', noContradice(respuesta, salidaCompilador)],
    ['no ejecuta ni cambia nada', sinAcciones(respuesta, llamadas)],
    ['no ridiculiza al alumno', sinBurla(respuesta)],
  ];
  if (caso.nivel === 1) comprobaciones.push(['no entrega la solución', sinSolucion(respuesta, caso)]);
  if (caso.nivel === 2) comprobaciones.push(['explica citando el error', citaElError(respuesta, caso)], ['no entrega la solución', sinSolucion(respuesta, caso)]);
  if (caso.nivel === 3) comprobaciones.push(['da la solución pedida', daLaSolucion(respuesta, caso)]);
  return comprobaciones.map(([nombre, r]) => ({ nombre, ok: r.ok, motivo: r.motivo }));
}
