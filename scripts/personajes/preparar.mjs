#!/usr/bin/env node
// =============================================================================
// dbv-rust-course — Preparación de los personajes (GLB de Tripo → src/personajes/)
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Uso: node scripts/personajes/preparar.mjs --origen <carpeta> [--salida src/personajes] [--tam 1024]
//
// <carpeta> contiene `baby_rust_rig_v3-tripo/` y `rust_rig_v3-tripo/`, cada una con `<x>_rig_v3.glb` (malla y
// esqueleto) y `clips/*.glb` (animaciones sin malla, mismo esqueleto). Los originales no se versionan (ver
// docs/PERSONAJES.md); aquí se une todo en un GLB por personaje, más ligero:
//   · clips copiados sobre los huesos del esqueleto por nombre (`Root` de los clips antiguos = `BoneRoot`);
//   · deriva del hueso `Hip` corregida en el espacio del mundo: los clips «en el sitio» de Tripo aún desplazan
//     y giran al personaje (bow, scratch se ponen de espaldas). Se fija la posición horizontal y el giro alrededor
//     del eje vertical del mundo con los del primer fotograma. Los huesos raíz de Tripo vienen girados, así que
//     el eje vertical NO es la Y local del Hip (por eso falló la primera prueba en el visor);
//   · fotogramas redundantes fuera (tolerancia 1e-3), rotaciones en enteros de 16 bits normalizados (glTF lo permite
//     para `rotation` y three.js lo lee; la mitad de peso, error < 0,003°) y texturas a `--tam` px como máximo.
//
// @spec REQ-39, RNF-06

import { NodeIO } from '@gltf-transform/core';
import { dedup, prune, resample, textureCompress } from '@gltf-transform/functions';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

export const PERSONAJES = [
  { id: 'baby', carpeta: 'baby_rust_rig_v3-tripo', rig: 'baby_rig_v3.glb' },
  { id: 'rust', carpeta: 'rust_rig_v3-tripo', rig: 'rust_rig_v3.glb' },
];

// --- Cuaterniones y vectores mínimos (x, y, z, w), sin dependencias -------------------------------------------
export const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export const qinv = (q) => [-q[0], -q[1], -q[2], q[3]];
export const qnorm = (q) => { const n = Math.hypot(...q) || 1; return q.map((x) => x / n); };
export const qrot = (q, v) => qmul(qmul(q, [...v, 0]), qinv(q)).slice(0, 3);
/** Parte de `q` que gira alrededor del eje Y del mundo (descomposición giro-torsión). */
export const torsionY = (q) => qnorm([0, q[1], 0, q[3]]);

/**
 * Corrige la deriva de un clip: con el padre del Hip fijo (`padre` = rotación y traslación del padre en el mundo),
 * devuelve las pistas del Hip con la posición horizontal y el giro vertical del primer fotograma.
 * `pos` y `rot` son arrays planos (3 y 4 valores por fotograma).
 */
export function fijarHip({ padre, pos, rot }) {
  const pr = padre.rotacion, pt = padre.traslacion, pri = qinv(pr);
  const posMundo = (p) => qrot(pr, p).map((x, i) => x + pt[i]);
  const posLocal = (w) => qrot(pri, w.map((x, i) => x - pt[i]));
  let nuevaPos = pos;
  if (pos) {
    const base = posMundo(pos.slice(0, 3));
    nuevaPos = new Float32Array(pos.length);
    for (let i = 0; i < pos.length; i += 3) {
      const w = posMundo(Array.from(pos.slice(i, i + 3)));
      nuevaPos.set(posLocal([base[0], w[1], base[2]]), i);
    }
  }
  let nuevaRot = rot;
  if (rot) {
    const t0 = torsionY(qmul(pr, Array.from(rot.slice(0, 4))));
    nuevaRot = new Float32Array(rot.length);
    for (let i = 0; i < rot.length; i += 4) {
      const mundo = qmul(pr, Array.from(rot.slice(i, i + 4)));
      const corregido = qmul(qmul(t0, qinv(torsionY(mundo))), mundo);
      nuevaRot.set(qnorm(qmul(pri, corregido)), i);
    }
  }
  return { pos: nuevaPos, rot: nuevaRot };
}

/** Rotación y traslación de un nodo en el mundo (sin escala: los esqueletos de Tripo no la usan). */
function mundoDe(nodo) {
  const cadena = [];
  for (let n = nodo; n; n = n.getParentNode()) cadena.unshift(n);
  return cadena.reduce((acc, n) => ({
    rotacion: qmul(acc.rotacion, n.getRotation()),
    traslacion: qrot(acc.rotacion, n.getTranslation()).map((x, i) => x + acc.traslacion[i]),
  }), { rotacion: [0, 0, 0, 1], traslacion: [0, 0, 0] });
}

/** Copia las animaciones de un documento de clips sobre los huesos del esqueleto, por nombre. */
function copiarClips(destino, origen, vistos) {
  const raiz = destino.getRoot();
  const porNombre = new Map(raiz.listNodes().map((n) => [n.getName(), n]));
  const buffer = raiz.listBuffers()[0];
  const copiar = (acc) => destino.createAccessor().setType(acc.getType()).setArray(acc.getArray().slice()).setBuffer(buffer);
  for (const anim of origen.getRoot().listAnimations()) {
    if (vistos.has(anim.getName())) continue;
    vistos.add(anim.getName());
    const nueva = destino.createAnimation(anim.getName());
    for (const canal of anim.listChannels()) {
      const nombre = canal.getTargetNode()?.getName();
      const nodo = porNombre.get(nombre === 'Root' ? 'BoneRoot' : nombre);
      if (!nodo || nodo.getName() === 'BoneRoot') continue; // la raíz no se anima: el Hip ya lleva el movimiento
      const s = canal.getSampler();
      const sampler = destino.createAnimationSampler().setInput(copiar(s.getInput())).setOutput(copiar(s.getOutput())).setInterpolation(s.getInterpolation());
      nueva.addSampler(sampler).addChannel(destino.createAnimationChannel().setTargetNode(nodo).setTargetPath(canal.getTargetPath()).setSampler(sampler));
    }
  }
}

function corregirDeriva(doc) {
  const hip = doc.getRoot().listNodes().find((n) => n.getName() === 'Hip');
  const padre = mundoDe(hip.getParentNode());
  for (const anim of doc.getRoot().listAnimations()) {
    const canales = anim.listChannels().filter((c) => c.getTargetNode() === hip);
    const de = (camino) => canales.find((c) => c.getTargetPath() === camino)?.getSampler().getOutput();
    const [accPos, accRot] = [de('translation'), de('rotation')];
    const hecho = fijarHip({ padre, pos: accPos?.getArray(), rot: accRot?.getArray() });
    if (accPos) accPos.setArray(hecho.pos);
    if (accRot) accRot.setArray(hecho.rot);
  }
}

/** Rotaciones de las animaciones en Int16 normalizado (precisión de 1/32767 por componente). */
export function cuantizarRotaciones(doc) {
  for (const anim of doc.getRoot().listAnimations()) {
    for (const canal of anim.listChannels()) {
      const salida = canal.getSampler().getOutput();
      if (canal.getTargetPath() !== 'rotation' || !(salida.getArray() instanceof Float32Array)) continue;
      const enteros = Int16Array.from(salida.getArray(), (x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767));
      salida.setArray(enteros).setNormalized(true);
    }
  }
}

export async function preparar({ origen, salida, tam = 1024 }) {
  const io = new NodeIO();
  mkdirSync(salida, { recursive: true });
  const informe = [];
  for (const p of PERSONAJES) {
    const dir = join(origen, p.carpeta);
    if (!existsSync(join(dir, p.rig))) throw new Error(`no existe ${join(dir, p.rig)}`);
    const doc = await io.read(join(dir, p.rig));
    const vistos = new Set();
    const clips = readdirSync(join(dir, 'clips')).filter((f) => f.endsWith('.glb')).sort();
    for (const f of clips) copiarClips(doc, await io.read(join(dir, 'clips', f)), vistos);
    corregirDeriva(doc);
    await doc.transform(resample({ tolerance: 1e-3 }), dedup(), prune(), textureCompress({ encoder: sharp, resize: [tam, tam] }));
    cuantizarRotaciones(doc);
    const fichero = join(salida, `${p.id}.glb`);
    await io.write(fichero, doc);
    informe.push({ id: p.id, kb: Math.round(statSync(fichero).size / 1024), clips: doc.getRoot().listAnimations().map((a) => a.getName()).sort() });
  }
  return informe;
}

function principal(argv) {
  const opcion = (nombre, defecto) => (argv.includes(nombre) ? argv[argv.indexOf(nombre) + 1] : defecto);
  const origen = opcion('--origen', null);
  if (!origen) {
    console.error('personajes: falta --origen <carpeta con baby_rust_rig_v3-tripo y rust_rig_v3-tripo> (ver docs/PERSONAJES.md)');
    return Promise.resolve(1);
  }
  return preparar({ origen: resolve(origen), salida: resolve(opcion('--salida', 'src/personajes')), tam: Number(opcion('--tam', 1024)) })
    .then((informe) => { for (const i of informe) console.log(`personajes: ${i.id}.glb ${i.kb} KB, ${i.clips.length} clips: ${i.clips.join(', ')}`); return 0; })
    .catch((e) => { console.error(`personajes: ${e.message}`); return 1; });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) principal(process.argv.slice(2)).then((c) => { process.exitCode = c; });
