#!/usr/bin/env node
// =============================================================================
// dbv-rust-course — Construcción del contenido del curso (Typst → SVG + manifiesto)
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Uso: node scripts/curso/construir.mjs [--raiz curso] [--salida src/curso] [--typst typst]
//
// Entrada:  <raiz>/comun/*.typ y <raiz>/<idioma>/capitulos/<capitulo>/capitulo.typ
// Salida:   <salida>/indice.json                            (capítulos de cada idioma, en orden)
//           <salida>/<idioma>/indice-errores.json           (códigos E0xxx que cita cada capítulo, REQ-32)
//           <salida>/<idioma>/<capitulo>/manifest.json
//           <salida>/<idioma>/<capitulo>/<tema>-<escala>/b<N>.svg  (sin glifos)
//           <salida>/<idioma>/<capitulo>/glifos-<escala>.svg       (glifos compartidos)
//
// Cada reto o ejercicio corta la página: con N elementos salen N+1 bloques de teoría. La alternativa
// textual (los SVG solo tienen trazados) sale de exportar la misma fuente a HTML con una marca por elemento.
// Typst se fija en 0.15.x: la exportación HTML todavía es experimental.
//
// @spec REQ-02, REQ-03, REQ-04, REQ-07, REQ-32, REQ-38, RNF-03

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const TEMAS = ['claro', 'oscuro'];
export const ESCALAS = ['normal', 'ampliada'];
export const VERSION_TYPST = /^typst 0\.15\./;

const ok = (value) => ({ ok: true, value });
const err = (error) => ({ ok: false, error });

/**
 * Localiza en el PATH el ejecutable real de un programa en Windows. Node no lanza los enlaces simbólicos que
 * encuentra al buscar en el PATH (winget instala Typst así, en `WinGet\Links`): devuelve la ruta real del
 * primero que exista, o `bin` tal cual si trae ruta, no es Windows o no está en el PATH.
 */
export function resolverBinario(bin, { plataforma = process.platform, entorno = process.env } = {}) {
  if (plataforma !== 'win32' || /[\\/]/.test(bin)) return bin;
  const clave = (nombre) => Object.keys(entorno).find((k) => k.toUpperCase() === nombre);
  const carpetas = (entorno[clave('PATH')] ?? '').split(';').filter(Boolean);
  // PATHEXT viene en mayúsculas; se prueba también en minúsculas para no depender de un disco que no las distinga.
  const extensiones = extname(bin) ? [''] : (entorno[clave('PATHEXT')] ?? '.COM;.EXE').split(';').filter(Boolean).flatMap((e) => [...new Set([e, e.toLowerCase()])]);
  for (const carpeta of carpetas) {
    for (const ext of extensiones) {
      const candidato = join(carpeta, bin + ext);
      if (existsSync(candidato) && statSync(candidato).isFile()) return realpathSync(candidato);
    }
  }
  return bin;
}

/** Ejecuta Typst sin shell y devuelve su salida estándar. */
export function typst(bin, args) {
  const run = spawnSync(resolverBinario(bin), args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  let result = ok(run.stdout);
  if (run.error) result = err(`no se pudo ejecutar «${bin}»: ${run.error.message}`);
  else if (run.status !== 0) result = err(`typst ${args[0]} falló:\n${run.stderr}`);
  return result;
}

/** Comprueba que la versión de Typst es la fijada para el curso. */
export function comprobarVersion(bin) {
  const version = typst(bin, ['--version']);
  let result = version;
  if (version.ok && !VERSION_TYPST.test(version.value)) {
    result = err(`se necesita Typst 0.15.x y hay «${version.value.trim()}»`);
  }
  return result;
}

/** Elementos del capítulo (`#capitulo`, `#reto`, `#ejercicio`) con la página en que quedan. */
export function leerElementos(bin, raiz, entrada, idioma = 'es') {
  const consulta = 'query(<bloque>).map(it => (valor: it.value, pagina: it.location().page()))';
  const salida = typst(bin, ['eval', consulta, '--in', entrada, '--root', raiz, '--ignore-system-fonts', '--font-path', join(raiz, 'comun', 'fuentes'), '--input', `idioma=${idioma}`]);
  let result = salida;
  if (salida.ok) result = ok(JSON.parse(salida.value));
  return result;
}

/** Compila una variante a SVG (una página por bloque) y devuelve los textos. */
export function compilarSvg(bin, raiz, entrada, tema, escala, idioma = 'es') {
  const carpeta = mkdtempSync(join(tmpdir(), 'curso-svg-'));
  const salida = typst(bin, [
    'compile', entrada, join(carpeta, 'p{p}.svg'), '--root', raiz, '--ignore-system-fonts', '--font-path', join(raiz, 'comun', 'fuentes'),
    '--input', `tema=${tema}`, '--input', `escala=${escala}`, '--input', `idioma=${idioma}`,
  ]);
  let result = salida;
  if (salida.ok) {
    const ficheros = readdirSync(carpeta).sort((a, b) => Number(a.slice(1, -4)) - Number(b.slice(1, -4)));
    result = ok(ficheros.map((nombre) => readFileSync(join(carpeta, nombre), 'utf8')));
  }
  rmSync(carpeta, { recursive: true, force: true });
  return result;
}

const SIMBOLO = /<symbol\b[^>]*\bid="([^"]+)"[\s\S]*?<\/symbol>/g;

/** Saca los glifos de cada página a un conjunto común (los identificadores son hashes del glifo). */
export function separarGlifos(paginas) {
  const glifos = new Map();
  const sinGlifos = paginas.map((svg) => {
    for (const m of svg.matchAll(SIMBOLO)) glifos.set(m[1], m[0]);
    return svg.replace(/<defs>\s*<\/defs>|<defs>(?:\s*<symbol\b[\s\S]*?<\/symbol>)*\s*<\/defs>/g, '');
  });
  return { paginas: sinGlifos, glifos };
}

/** Documento SVG con los glifos de un capítulo, para incrustarlo una sola vez en la página. */
export function documentoGlifos(glifos) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" style="position:absolute"><defs>${[...glifos.values()].join('')}</defs></svg>`;
}

/** Una página sin glifos ni formas es un bloque vacío (pasa si un reto es lo último del capítulo). */
export const paginaVacia = (svg) => !/<use\b/.test(svg);

/** Parte el HTML de la exportación por las marcas `<hr data-bloque>` y devuelve un texto por tramo. */
export function trocearAlternativa(html) {
  const cuerpo = /<body>([\s\S]*)<\/body>/.exec(html);
  const texto = cuerpo ? cuerpo[1] : html;
  return texto.split(/<hr data-bloque="[^"]*">/).map((tramo) => tramo.trim());
}

/** Elementos que cortan la página y la app pinta como componente (no como SVG). */
export const WIDGETS = ['reto', 'ejercicio', 'comparacion'];

/** Ordena el capítulo en bloques: teoría, elemento, teoría, elemento… */
export function ensamblar(elementos, paginas, alternativas) {
  const cabecera = elementos.find((e) => e.valor.clase === 'capitulo');
  const codigos = elementos.filter((e) => e.valor.clase === 'codigo');
  const pasos = elementos.filter((e) => e.valor.clase === 'paso');
  const widgets = elementos.filter((e) => WIDGETS.includes(e.valor.clase));
  let result = err('el capítulo no declara #capitulo(id, titulo)');
  if (cabecera) {
    const bloques = [];
    // Un reto o ejercicio corta la página: queda al principio de la siguiente, y en el curso va ANTES de lo que
    // allí sigue (cada widget con `pagina` P se coloca delante del bloque de la página P).
    const emitirWidgets = (pagina) => {
      for (const w of widgets.filter((e) => e.pagina === pagina)) {
        const { clase, tipo, ...resto } = w.valor;
        const sinNulos = Object.fromEntries(Object.entries(resto).filter(([, v]) => v !== null && !(Array.isArray(v) && v.length === 0)));
        bloques.push({ tipo: clase, ...(tipo ? { modalidad: tipo } : {}), ...sinNulos });
      }
    };
    paginas.forEach((pagina, indice) => {
      const numero = indice + 1;
      emitirWidgets(numero);
      const paso = pasos.find((p) => p.pagina === numero);
      if (paso) {
        const { clase: _clase, ...resto } = paso.valor;
        bloques.push({ tipo: 'paso', pagina: numero, ...resto });
      } else if (!paginaVacia(pagina)) {
        const suyos = codigos.filter((c) => c.pagina === numero).map((c) => ({ id: c.valor.id, ejecutable: c.valor.ejecutable, codigo: c.valor.codigo, ...(Object.keys(c.valor.dependencias ?? {}).length ? { dependencias: c.valor.dependencias } : {}) }));
        bloques.push({ tipo: 'teoria', pagina: numero, alternativa: alternativas[indice] ?? '', ...(suyos.length ? { codigos: suyos } : {}) });
      }
    });
    emitirWidgets(paginas.length + 1);
    const terminos = elementos.filter((e) => e.valor.clase === 'termino').map((e) => {
      const { clase: _clase, ...resto } = e.valor;
      return resto;
    });
    result = ok({ id: cabecera.valor.id, titulo: cabecera.valor.titulo, bloques: agruparDiagramas(bloques), ...(terminos.length ? { terminos } : {}) });
  }
  return result;
}

/**
 * Junta los pasos consecutivos de un mismo diagrama en un solo bloque `{tipo: 'diagrama', id, titulo, pasos}`.
 * @spec REQ-08
 */
export function agruparDiagramas(bloques) {
  const salida = [];
  for (const b of bloques) {
    const ultimo = salida[salida.length - 1];
    if (b.tipo !== 'paso') salida.push(b);
    else if (ultimo?.tipo === 'diagrama' && ultimo.id === b.id) ultimo.pasos.push({ pagina: b.pagina, leyenda: b.leyenda });
    else salida.push({ tipo: 'diagrama', id: b.id, titulo: b.titulo, pasos: [{ pagina: b.pagina, leyenda: b.leyenda }] });
  }
  return salida;
}

/** Los ejercicios y los retos de «arreglar» llevan sus ficheros `.rs` en `ejercicios/<id>/` (REQ-12). */
export const FICHEROS_EJERCICIO = ['inicial', 'solucion', 'tests'];

/**
 * Añade `inicial`, `solucion` y `tests` a cada ejercicio (y reto «arreglar») leyéndolos de la carpeta del capítulo.
 * @spec REQ-12
 */
export function adjuntarFicheros(bloques, carpetaCapitulo) {
  let result = null;
  const conFicheros = bloques.map((bloque) => {
    let salida = bloque;
    if (!result && (bloque.tipo === 'ejercicio' || (bloque.tipo === 'reto' && bloque.modalidad === 'arreglar'))) {
      const carpeta = join(carpetaCapitulo, 'ejercicios', bloque.id);
      const ficheros = {};
      for (const nombre of FICHEROS_EJERCICIO) {
        const ruta = join(carpeta, `${nombre}.rs`);
        if (existsSync(ruta)) ficheros[nombre] = readFileSync(ruta, 'utf8');
        else result = result ?? err(`«${bloque.id}»: falta ${ruta}`);
      }
      salida = { ...bloque, ...ficheros };
    }
    return salida;
  });
  return result ?? ok(conFicheros);
}

/** Construye un capítulo en todas sus variantes. */
export function construirCapitulo({ bin, raiz, idioma, carpetaCapitulo, salida }) {
  const entrada = join(carpetaCapitulo, 'capitulo.typ');
  const elementos = leerElementos(bin, raiz, entrada, idioma);
  let result = elementos;
  if (elementos.ok) {
    const html = typst(bin, ['compile', entrada, '-', '--root', raiz, '--features', 'html', '--format', 'html', '--input', 'salida=html', '--input', `idioma=${idioma}`]);
    if (!html.ok) result = html;
    else {
      const variantes = {};
      let fallo = null;
      let manifiesto = null;
      const destino = join(salida, idioma, elementos.value.find((e) => e.valor.clase === 'capitulo')?.valor.id ?? 'sin-id');
      for (const escala of ESCALAS) {
        const glifosEscala = new Map();
        for (const tema of TEMAS) {
          const svg = compilarSvg(bin, raiz, entrada, tema, escala, idioma);
          if (!svg.ok) { fallo = svg; break; }
          const { paginas, glifos } = separarGlifos(svg.value);
          glifos.forEach((v, k) => glifosEscala.set(k, v));
          const carpeta = join(destino, `${tema}-${escala}`);
          mkdirSync(carpeta, { recursive: true });
          paginas.forEach((p, i) => writeFileSync(join(carpeta, `b${i + 1}.svg`), p));
          variantes[`${tema}-${escala}`] = paginas.length;
          if (!manifiesto) manifiesto = paginas;
        }
        if (fallo) break;
        writeFileSync(join(destino, `glifos-${escala}.svg`), documentoGlifos(glifosEscala));
      }
      const alternativas = trocearAlternativa(html.value);
      let ensamblado = fallo ?? ensamblar(elementos.value, manifiesto, alternativas);
      if (ensamblado.ok) {
        const conFicheros = adjuntarFicheros(ensamblado.value.bloques, carpetaCapitulo);
        ensamblado = conFicheros.ok ? ok({ ...ensamblado.value, bloques: conFicheros.value }) : conFicheros;
      }
      result = ensamblado;
      if (ensamblado.ok) {
        const completo = { idioma, ...ensamblado.value, variantes: Object.keys(variantes) };
        writeFileSync(join(destino, 'manifest.json'), `${JSON.stringify(completo, null, 2)}\n`);
        result = ok(completo);
      }
    }
  }
  return result;
}

/**
 * Un capítulo que existe en varios idiomas tiene los mismos identificadores de retos, ejercicios, diagramas y códigos
 * en todos: el progreso se guarda por identificador y no puede perderse al cambiar de idioma (REQ-07).
 * @spec REQ-07
 */
export function comprobarIdsComunes(capitulos) {
  const porCapitulo = new Map();
  for (const c of capitulos) {
    const ids = new Set([...c.bloques.flatMap((b) => [b.id, ...(b.codigos ?? []).map((x) => x.id)]), ...(c.terminos ?? []).map((t) => t.id)].filter(Boolean));
    porCapitulo.set(c.id, [...(porCapitulo.get(c.id) ?? []), { idioma: c.idioma, ids }]);
  }
  let result = ok(null);
  for (const [capitulo, versiones] of porCapitulo) {
    const [base, ...otras] = versiones;
    for (const otra of otras) {
      const faltan = [...base.ids].filter((id) => !otra.ids.has(id));
      const sobran = [...otra.ids].filter((id) => !base.ids.has(id));
      if (result.ok && (faltan.length || sobran.length)) {
        result = err(`el capítulo «${capitulo}» no tiene los mismos identificadores en ${base.idioma} y en ${otra.idioma}` +
          `${faltan.length ? `; faltan en ${otra.idioma}: ${faltan.join(', ')}` : ''}${sobran.length ? `; sobran en ${otra.idioma}: ${sobran.join(', ')}` : ''}`);
      }
    }
  }
  return result;
}

/** Construye todos los capítulos de todos los idiomas y comprueba que los identificadores no se repiten. */
export function construir({ raiz, salida, bin = 'typst', publicacion = false }) {
  const version = comprobarVersion(bin);
  let result = version;
  if (version.ok && !existsSync(raiz)) result = err(`no existe la carpeta del curso: ${raiz}`);
  else if (version.ok) {
    const idiomas = readdirSync(raiz, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== 'comun');
    const capitulos = [];
    const vistos = new Set();
    let fallo = null;
    for (const idioma of idiomas) {
      const base = join(raiz, idioma.name, 'capitulos');
      const nombres = existsSync(base) ? readdirSync(base).sort() : [];
      for (const nombre of nombres) {
        const hecho = construirCapitulo({ bin, raiz, idioma: idioma.name, carpetaCapitulo: join(base, nombre), salida });
        if (!hecho.ok) { fallo = err(`${idioma.name}/${nombre}: ${hecho.error}`); break; }
        const ids = [...hecho.value.bloques.flatMap((b) => [b.id, ...(b.codigos ?? []).map((c) => c.id)]), ...(hecho.value.terminos ?? []).map((t) => t.id)].filter(Boolean).map((id) => `${idioma.name}/${id}`);
        const repetidos = ids.filter((k, i) => vistos.has(k) || ids.indexOf(k) !== i);
        if (repetidos.length) { fallo = err(`identificadores repetidos: ${repetidos.join(', ')}`); break; }
        ids.forEach((k) => vistos.add(k));
        capitulos.push(hecho.value);
      }
      if (fallo) break;
    }
    const comunes = fallo ? ok(null) : comprobarIdsComunes(capitulos);
    const terminos = fallo || !comunes.ok ? ok(null) : comprobarTerminos(capitulos);
    result = fallo ?? (!comunes.ok ? comunes : terminos.ok ? ok(capitulos) : terminos);
    if (result.ok) {
      const estados = leerEstados(raiz);
      result = estados.ok ? ok(capitulos) : estados;
      const traducciones = estados.ok ? leerTraducciones(raiz) : estados;
      if (estados.ok && !traducciones.ok) result = traducciones;
      else if (estados.ok) {
        escribirIndice(salida, capitulos, { estados: estados.value, publicacion, traducciones: traducciones.value });
        escribirGlosarios(salida, capitulos);
        escribirIndicesErrores(salida, capitulos);
      }
    }
  }
  return result;
}

/** Estados posibles de un capítulo (REQ-19). Sin entrada en `curso/estado.json`, el capítulo es un borrador. */
export const ESTADOS = ['borrador', 'revisado', 'publicado'];

export const TRADUCCIONES = ['traducido-por-ia', 'revisado'];

/**
 * @spec REQ-21 Lee `curso/<idioma>/traduccion.json` (`{ "<id>": "traducido-por-ia|revisado" }`) de cada idioma que lo tenga.
 * Devuelve `{ <idioma>: { <id>: marca } }`. El español (idioma de origen) no lleva marca.
 */
export function leerTraducciones(raiz) {
  const salida = {};
  const problemas = [];
  for (const d of readdirSync(raiz, { withFileTypes: true })) {
    const fichero = join(raiz, d.name, 'traduccion.json');
    if (d.isDirectory() && d.name !== 'comun' && existsSync(fichero)) {
      try {
        const datos = JSON.parse(readFileSync(fichero, 'utf8'));
        const malos = Object.entries(datos).filter(([, v]) => !TRADUCCIONES.includes(v));
        if (malos.length) problemas.push(`${d.name}/traduccion.json: marca no válida en ${malos.map(([k]) => k).join(', ')}`);
        else salida[d.name] = datos;
      } catch (e) {
        problemas.push(`${d.name}/traduccion.json no es JSON válido: ${e.message}`);
      }
    }
  }
  return problemas.length ? err(problemas.join('; ')) : ok(salida);
}

/** @spec REQ-19 Lee `curso/estado.json` (`{ "<id>": "borrador|revisado|publicado" }`); si no existe, todo es borrador. */
export function leerEstados(raiz) {
  const fichero = join(raiz, 'estado.json');
  let result = ok({});
  if (existsSync(fichero)) {
    try {
      const datos = JSON.parse(readFileSync(fichero, 'utf8'));
      const malos = Object.entries(datos).filter(([, v]) => !ESTADOS.includes(v));
      result = malos.length ? err(`estado.json: estado no válido en ${malos.map(([k]) => k).join(', ')}`) : ok(datos);
    } catch (e) {
      result = err(`estado.json no es JSON válido: ${e.message}`);
    }
  }
  return result;
}

/**
 * `indice.json`: los capítulos de cada idioma, en orden, con su estado (REQ-19).
 * Con `publicacion` se omiten los borradores: no aparecen en la portada, el índice ni la navegación.
 * @spec REQ-19
 */
export function escribirIndice(salida, capitulos, { estados = {}, publicacion = false, traducciones = {} } = {}) {
  const idiomas = {};
  for (const c of capitulos) {
    const estado = estados[c.id] ?? 'borrador';
    const traduccion = traducciones[c.idioma]?.[c.id];
    const retos = (c.bloques ?? []).filter((b) => b.tipo === 'reto' || b.tipo === 'ejercicio').length; // para la barra de desafíos de la portada
    const entrada = { id: c.id, titulo: c.titulo, estado, retos, ...(traduccion ? { traduccion } : {}) };
    if (!(publicacion && estado === 'borrador')) (idiomas[c.idioma] ??= []).push(entrada);
  }
  mkdirSync(salida, { recursive: true });
  writeFileSync(join(salida, 'indice.json'), `${JSON.stringify({ idiomas }, null, 2)}\n`);
}

/** Todo término del glosario enlaza a un capítulo que existe en su idioma (REQ-20). */
export function comprobarTerminos(capitulos) {
  const faltan = [];
  for (const c of capitulos) {
    const ids = new Set(capitulos.filter((x) => x.idioma === c.idioma).map((x) => x.id));
    for (const t of c.terminos ?? []) if (t.capitulo && !ids.has(t.capitulo)) faltan.push(`${c.idioma}: «${t.id}» enlaza al capítulo inexistente «${t.capitulo}»`);
  }
  return faltan.length ? err(faltan.join('; ')) : ok(null);
}

/**
 * `<salida>/<idioma>/glosario.json`: todos los términos de los capítulos de ese idioma, ordenados por nombre, cada uno con
 * el identificador y el título del capítulo donde se explica (si el capítulo no existe, enlaza al que lo declara).
 * @spec REQ-20
 */
export function escribirGlosarios(salida, capitulos) {
  const porIdioma = {};
  for (const c of capitulos) {
    for (const t of c.terminos ?? []) (porIdioma[c.idioma] ??= []).push({ ...t, capitulo: t.capitulo ?? c.id });
  }
  for (const [idioma, terminos] of Object.entries(porIdioma)) {
    const titulos = new Map(capitulos.filter((c) => c.idioma === idioma).map((c) => [c.id, c.titulo]));
    const lista = terminos
      .map((t) => ({ ...t, capituloTitulo: titulos.get(t.capitulo) ?? t.capitulo }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, idioma));
    mkdirSync(join(salida, idioma), { recursive: true });
    writeFileSync(join(salida, idioma, 'glosario.json'), `${JSON.stringify({ terminos: lista }, null, 2)}\n`);
  }
}

/**
 * Códigos de error de `rustc` (`E0382`) que cita cada capítulo: `{ E0382: [{ capitulo, titulo, teoria, retos }] }`, con
 * `teoria` = lo cita la teoría y `retos` = ids de los retos y ejercicios que lo citan. Lo usa la consola (REQ-32) para
 * llevar del error al apartado del curso que lo explica.
 * @spec REQ-32
 */
export function indiceErrores(capitulos) {
  const codigos = (texto) => new Set(String(texto ?? '').match(/\bE\d{4}\b/g) ?? []);
  const errores = {};
  for (const c of capitulos) {
    const porCodigo = new Map();
    const entrada = (codigo) => {
      if (!porCodigo.has(codigo)) porCodigo.set(codigo, { capitulo: c.id, titulo: c.titulo, teoria: false, retos: [] });
      return porCodigo.get(codigo);
    };
    for (const b of c.bloques) {
      if (b.tipo === 'teoria') for (const k of codigos(b.alternativa)) entrada(k).teoria = true;
      else if (b.tipo === 'reto' || b.tipo === 'ejercicio') for (const k of codigos(JSON.stringify(b))) entrada(k).retos.push(b.id);
    }
    for (const [codigo, e] of porCodigo) (errores[codigo] ??= []).push(e);
  }
  return Object.fromEntries(Object.entries(errores).sort(([a], [b]) => a.localeCompare(b)));
}

/** `<salida>/<idioma>/indice-errores.json` de cada idioma. @spec REQ-32 */
export function escribirIndicesErrores(salida, capitulos) {
  for (const idioma of new Set(capitulos.map((c) => c.idioma))) {
    const errores = indiceErrores(capitulos.filter((c) => c.idioma === idioma));
    mkdirSync(join(salida, idioma), { recursive: true });
    writeFileSync(join(salida, idioma, 'indice-errores.json'), `${JSON.stringify({ errores }, null, 2)}\n`);
  }
}

function principal(argv) {
  const opcion = (nombre, defecto) => (argv.includes(nombre) ? argv[argv.indexOf(nombre) + 1] : defecto);
  const raiz = resolve(opcion('--raiz', 'curso'));
  const salida = resolve(opcion('--salida', 'src/curso'));
  const hecho = construir({ raiz, salida, bin: opcion('--typst', 'typst'), publicacion: argv.includes('--publicacion') });
  if (hecho.ok) console.log(`curso: ${hecho.value.length} capítulo(s) construidos en ${salida}`);
  else console.error(`curso: ${hecho.error}`);
  return hecho.ok ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = principal(process.argv.slice(2));
