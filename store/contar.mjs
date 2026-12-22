#!/usr/bin/env node
// =============================================================================
// dbv-rust-course — Cuenta los caracteres de la ficha de la Microsoft Store
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Uso: node store/contar.mjs
// Lee store/ficha.es.md y store/ficha.en.md y comprueba los límites de Partner Center: descripción 10.000, novedades
// 1.500, hasta 20 características de 200, descripción corta 270 visibles, título corto 50, pies de captura 200 y notas para la certificación 6.000. Sale con
// código 1 si alguno se pasa.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const largo = (t) => [...t].length; // caracteres, no bytes ni unidades UTF-16

/** Bloques ```text de cada sección `## Título`, en orden. */
function bloques(md) {
  const secciones = md.split(/\n(?=##+ )/);
  return secciones.map((s) => ({ titulo: s.split('\n')[0].replace(/^#+\s*/, ''), texto: (s.match(/```text\n([\s\S]*?)\n```/) ?? [])[1] ?? null, cuerpo: s }));
}

let fallos = 0;
const comprobar = (etiqueta, n, max) => {
  const ok = n <= max;
  if (!ok) fallos++;
  console.log(`  ${ok ? 'ok   ' : 'PASA '} ${etiqueta}: ${n} / ${max}`);
};

for (const idioma of ['es', 'en']) {
  const md = readFileSync(join(AQUI, `ficha.${idioma}.md`), 'utf8');
  const s = bloques(md);
  const conTexto = s.filter((b) => b.texto !== null);
  console.log(`Ficha ${idioma}:`);
  const [descripcion, novedades] = conTexto;
  const corta = s.find((b) => /Descripción corta|Short description/.test(b.titulo));
  const notas = s.find((b) => /Notas para la certificación|Notes for certification/.test(b.titulo));
  comprobar('descripción', largo(descripcion.texto), 10000);
  comprobar('novedades', largo(novedades.texto), 1500);
  comprobar('descripción corta (visible)', largo(corta.texto), 270);
  comprobar('notas para la certificación', largo(notas.texto), 6000);
  const caracteristicas = s.find((b) => /Características del producto|Product features/.test(b.titulo)).cuerpo.split('\n').filter((l) => /^\d+\. /.test(l)).map((l) => l.replace(/^\d+\. /, ''));
  comprobar('número de características', caracteristicas.length, 20);
  comprobar('característica más larga', Math.max(...caracteristicas.map(largo)), 200);
  const pies = md.split('\n').filter((l) => /^\| \d+ \|/.test(l)).map((l) => l.split('|')[3].trim());
  comprobar('número de capturas', pies.length, 10);
  comprobar('pie de captura más largo', Math.max(...pies.map(largo)), 200);
  const tituloCorto = s.find((b) => /Título corto|Short title/.test(b.titulo)).cuerpo.split('\n').filter((l) => l.trim() && !/^#|^\*/.test(l))[0].trim();
  comprobar('título corto', largo(tituloCorto), 50);
}
console.log(fallos ? `\n${fallos} campo(s) pasan del límite` : '\nTodo dentro de los límites');
process.exit(fallos ? 1 : 0);
