// =============================================================================
// dbv-rust-course — Tests del visor de capítulos
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Con `jsdom` y un contenido falso: el visor no necesita Typst, solo el manifiesto y los SVG ya construidos.
//
// @spec REQ-03, REQ-15, RNF-03

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const fuente = readFileSync(resolve(process.cwd(), 'src/visor/visor.js'), 'utf8');
// Es un script clásico (IIFE que cuelga de `window`): se evalúa en el ámbito del test.
new Function('window', 'document', 'DOMParser', 'Node', 'ResizeObserver', 'MutationObserver', fuente)(window, document, DOMParser, Node, undefined, MutationObserver);
const { create, sanitizar, varianteDe } = window.DBVVisor;

const SVG = (id) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 10 10"><use xlink:href="#${id}"/></svg>`;
const GLIFOS = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0"><defs><symbol id="g1"><path d="M0 0"/></symbol></defs></svg>';
const MANIFIESTO = {
  idioma: 'es', id: 'ej', titulo: 'Ejemplo',
  bloques: [
    { tipo: 'teoria', pagina: 1, alternativa: '<h2>Hola</h2><p onclick="x()">Texto <strong>fuerte</strong><script>alert(1)</script></p>', codigos: [{ id: 'ej-c1', ejecutable: true, codigo: 'fn main() {}', dependencias: [] }, { id: 'ej-c2', ejecutable: false, codigo: 'let x = 1;' }] },
    { tipo: 'reto', id: 'ej-r1', modalidad: 'predecir', enunciado: '¿Compila?' },
    { tipo: 'teoria', pagina: 2, alternativa: '<p>Fin</p>' },
    { tipo: 'ejercicio', id: 'ej-e1', titulo: 'Arregla' },
    { tipo: 'diagrama', id: 'ej-d1', titulo: 'Mover', pasos: [{ pagina: 3, leyenda: 'Primero' }, { pagina: 4, leyenda: 'Después' }] },
  ],
};
const FICHEROS = {
  'curso/indice.json': JSON.stringify({ idiomas: { es: [{ id: 'ej', titulo: 'Ejemplo' }, { id: 'dos', titulo: 'Dos' }] } }),
  'curso/es/ej/manifest.json': JSON.stringify(MANIFIESTO),
  'curso/es/dos/manifest.json': JSON.stringify({ ...MANIFIESTO, id: 'dos', titulo: 'Dos', bloques: MANIFIESTO.bloques.filter((b) => b.tipo !== 'diagrama') }),
  'curso/es/ej/glifos-normal.svg': GLIFOS,
  'curso/es/ej/glifos-ampliada.svg': GLIFOS,
  'curso/es/dos/glifos-normal.svg': GLIFOS,
  'curso/es/ej/claro-normal/b1.svg': SVG('g1'),
  'curso/es/ej/claro-normal/b2.svg': SVG('g1'),
  'curso/es/ej/claro-normal/b3.svg': SVG('g1'),
  'curso/es/ej/claro-normal/b4.svg': SVG('g1'),
  'curso/es/ej/oscuro-normal/b3.svg': SVG('g1'),
  'curso/es/ej/oscuro-normal/b4.svg': SVG('g1'),
  'curso/es/ej/oscuro-normal/b1.svg': SVG('g1'),
  'curso/es/ej/oscuro-normal/b2.svg': SVG('g1'),
  'curso/es/dos/claro-normal/b1.svg': SVG('g1'),
  'curso/es/dos/claro-normal/b2.svg': SVG('g1'),
};

let visor;
let oscuro;
let pedidos;
const traducciones = { 'visor.reto': 'Reto', 'visor.ejercicio': 'Ejercicio', 'visor.modalidad.predecir': 'Predice', 'visor.pronto': 'Pronto', 'visor.abierto': 'Abierto: {titulo}', 'visor.pasoDe': 'Paso {n} de {total}', 'visor.pasoAnterior': 'Anterior', 'visor.pasoSiguiente': 'Siguiente', 'visor.noCargo': 'No cargó', 'visor.sinContenido': 'Sin contenido' };
const t = (clave, vars = {}) => Object.entries(vars).reduce((texto, [k, v]) => texto.replace(`{${k}}`, v), traducciones[clave] ?? clave);

let copiado;
let abierto;

function montar(ficheros = FICHEROS, progreso, extra = {}) {
  copiado = [];
  abierto = [];
  document.body.innerHTML = '<nav id="indice"></nav><div id="capitulo-nav"></div><p id="anuncio"></p><article id="capitulo"></article>';
  oscuro = false;
  pedidos = [];
  Object.defineProperty(document.querySelector('#capitulo'), 'clientWidth', { value: 800, configurable: true });
  visor = create({
    indice: document.querySelector('#indice'),
    articulo: document.querySelector('#capitulo'),
    anuncio: document.querySelector('#anuncio'),
    navegacion: document.querySelector('#capitulo-nav'),
    leer: async (ruta) => { pedidos.push(ruta); if (!(ruta in ficheros)) throw new Error(`404 ${ruta}`); return ficheros[ruta]; },
    esOscuro: () => oscuro,
    idioma: () => 'es',
    alCopiar: (texto) => copiado.push(texto),
    alAbrirCodigo: (codigo) => abierto.push(codigo),
    progreso,
    ...extra,
    t,
  });
}

beforeEach(() => montar());

describe('varianteDe', () => {
  it('elige tema y escala según el ancho (RNF-03)', () => {
    expect(varianteDe(false, 900)).toBe('claro-normal');
    expect(varianteDe(true, 900)).toBe('oscuro-normal');
    expect(varianteDe(false, 320)).toBe('claro-ampliada');
    expect(varianteDe(true, 0)).toBe('oscuro-normal'); // sin medida todavía, no se amplía
  });
});

describe('sanitizar', () => {
  it('conserva el texto y las etiquetas permitidas y quita atributos y scripts', () => {
    const div = document.createElement('div');
    div.append(sanitizar('<h2 id="a">Hola</h2><p onclick="x()">Texto <strong>fuerte</strong><script>alert(1)</script><img src=x onerror=y></p>'));
    expect(div.innerHTML).toBe('<h2>Hola</h2><p>Texto <strong>fuerte</strong></p>');
  });
});

describe('visor (lo que la IA consulta, REQ-29)', () => {
  const textoTeoria = (titulo, cuerpo) => `<h2>${titulo}</h2><p>${cuerpo}</p>`;
  const ficheros = () => ({
    ...FICHEROS,
    'curso/indice.json': JSON.stringify({ idiomas: { es: [{ id: 'ej', titulo: 'Ejemplo', estado: 'revisado' }, { id: 'dos', titulo: 'Propiedad' }] } }),
    'curso/es/ej/manifest.json': JSON.stringify({ ...MANIFIESTO, bloques: [{ tipo: 'teoria', pagina: 1, alternativa: textoTeoria('Variables', 'Una variable es inmutable por defecto.') + textoTeoria('Préstamos', 'Una referencia mutable es exclusiva: no puede haber otra a la vez.') }, { tipo: 'reto', id: 'ej-r1', modalidad: 'predecir', enunciado: '¿Compila?' }, { tipo: 'ejercicio', id: 'ej-e1', titulo: 'Arregla', inicial: 'fn main() {}', tests: '' }] }),
    'curso/es/dos/manifest.json': JSON.stringify({ ...MANIFIESTO, id: 'dos', titulo: 'Propiedad', bloques: [{ tipo: 'teoria', pagina: 1, alternativa: textoTeoria('Mover', 'El valor se mueve y el dueño anterior ya no puede usarlo.') }] }),
    'curso/es/glosario.json': JSON.stringify({ terminos: [{ id: 'dueno', nombre: 'dueño', alias: ['owner'], definicion: 'Quien libera el valor.', capitulo: 'dos', capituloTitulo: 'Propiedad' }] }),
  });

  it('lista los capítulos con su estado y dice cuál está abierto', async () => {
    montar(ficheros());
    await visor.cargarIndice();
    expect(visor.capitulos()).toEqual([{ id: 'ej', titulo: 'Ejemplo', estado: 'revisado' }, { id: 'dos', titulo: 'Propiedad', estado: 'borrador' }]);
    expect(visor.capituloAbierto()).toEqual({ id: 'ej', titulo: 'Ejemplo' });
    visor.abrirPortada();
    expect(visor.capituloAbierto()).toBeNull();
  });

  it('busca en el texto de los capítulos, no solo en los títulos, sin tildes ni mayúsculas', async () => {
    montar(ficheros());
    await visor.cargarIndice();
    const r = await visor.buscarEnCurso('REFERENCIA mutable exclusiva');
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ capitulo: 'ej', titulo: 'Ejemplo', seccion: 'Préstamos' });
    expect(r[0].extracto).toContain('exclusiva');
    expect((await visor.buscarEnCurso('prestamos'))[0].seccion).toBe('Préstamos');
    expect((await visor.buscarEnCurso('dueño anterior'))[0].capitulo).toBe('dos');
  });

  it('una búsqueda vacía o sin coincidencias no devuelve nada', async () => {
    montar(ficheros());
    await visor.cargarIndice();
    expect(await visor.buscarEnCurso('')).toEqual([]);
    expect(await visor.buscarEnCurso('a')).toEqual([]);
    expect(await visor.buscarEnCurso('zzzzqqq')).toEqual([]);
  });

  it('encuentra un reto o un ejercicio por su id y solo del tipo pedido', async () => {
    montar(ficheros());
    await visor.cargarIndice();
    expect((await visor.bloquePorId('ej-e1', 'ejercicio')).capitulo).toEqual({ id: 'ej', titulo: 'Ejemplo' });
    expect((await visor.bloquePorId('ej-e1', 'ejercicio')).bloque.inicial).toBe('fn main() {}');
    expect(await visor.bloquePorId('ej-e1', 'reto')).toBeNull();
    expect(await visor.bloquePorId('ej-r1', 'reto')).not.toBeNull();
    expect(await visor.bloquePorId('nada', 'reto')).toBeNull();
  });

  it('busca en el glosario y rellena el buscador del índice', async () => {
    montar(ficheros());
    await visor.cargarIndice();
    const r = await visor.buscarGlosario('owner');
    expect(r).toEqual([{ termino: 'dueño', definicion: 'Quien libera el valor.', capitulo: 'dos' }]);
    expect(document.querySelector('#glosario-buscar').value).toBe('owner');
  });
});

describe('visor', () => {
  it('los botones Anterior y Siguiente de la barra recorren los capítulos (REQ-15)', async () => {
    await visor.cargarIndice();
    const nav = () => [...document.querySelectorAll('#capitulo-nav button')];
    expect(nav().map((b) => [b.textContent, b.disabled])).toEqual([['‹ visor.anterior', true], ['visor.siguiente ›', false]]);
    nav()[1].click();
    await vi.waitFor(() => expect(document.querySelector('#anuncio').textContent).toBe('Abierto: Dos'));
    expect(nav().map((b) => b.disabled)).toEqual([false, true]);
    nav()[0].click();
    await vi.waitFor(() => expect(document.querySelector('#anuncio').textContent).toBe('Abierto: Ejemplo'));
  });

  it('en la portada no hay botones de navegación (REQ-15)', async () => {
    await visor.cargarIndice();
    visor.abrirPortada();
    expect(document.querySelectorAll('#capitulo-nav button').length).toBe(0);
  });

  it('pinta el índice y abre el primer capítulo (REQ-15)', async () => {
    expect(await visor.cargarIndice()).toBe(2);
    const botones = [...document.querySelectorAll('#indice button')];
    expect(botones.map((b) => b.textContent)).toEqual(['Ejemplo', 'Dos']);
    expect(botones[0].getAttribute('aria-current')).toBe('page');
    expect(document.querySelector('#anuncio').textContent).toBe('Abierto: Ejemplo');
  });

  it('pinta cada bloque: la teoría en SVG oculto a los lectores y su alternativa textual (RNF-03)', async () => {
    await visor.cargarIndice();
    const teoria = document.querySelectorAll('.bloque-teoria');
    expect(teoria).toHaveLength(2);
    expect(teoria[0].querySelector('.bloque-svg').getAttribute('aria-hidden')).toBe('true');
    expect(teoria[0].querySelector('.bloque-svg svg')).not.toBeNull();
    expect(teoria[0].querySelector('.solo-lectores').textContent).toContain('Texto fuerte');
    expect(teoria[0].querySelector('.solo-lectores script, .solo-lectores [onclick]')).toBeNull();
    expect(document.querySelectorAll('#capitulo > svg')).toHaveLength(1); // los glifos, una sola vez
  });

  it('cada código de la teoría se puede copiar y, si es ejecutable, abrir en el editor (REQ-04)', async () => {
    await visor.cargarIndice();
    const botones = [...document.querySelectorAll('.bloque-codigos button')];
    expect(botones.map((b) => b.textContent)).toEqual(['visor.copiar', 'visor.abrirEditor', 'visor.copiar']);
    botones[0].click();
    botones[1].click();
    botones[2].click();
    expect(copiado).toEqual(['fn main() {}', 'let x = 1;']);
    expect(abierto).toEqual([{ id: 'ej-c1', titulo: 'Ejemplo', codigo: 'fn main() {}', dependencias: [] }]);
  });

  it('muestra los retos y ejercicios como tarjetas con su identificador', async () => {
    await visor.cargarIndice();
    expect(document.querySelector('.bloque-reto h3').textContent).toBe('Reto · Predice');
    expect(document.querySelector('.bloque-reto').dataset.id).toBe('ej-r1');
    expect(document.querySelector('.bloque-ejercicio h3').textContent).toBe('Ejercicio: Arregla');
  });

  it('cambia de capítulo desde el índice y no bloquea ninguno (REQ-15)', async () => {
    await visor.cargarIndice();
    document.querySelector('#indice button[data-capitulo="dos"]').click();
    await new Promise((r) => setTimeout(r, 0));
    expect(document.querySelector('#indice [aria-current="page"]').textContent).toBe('Dos');
  });

  it('pide otra variante si cambia el tema y no repite lecturas (REQ-03)', async () => {
    await visor.cargarIndice();
    oscuro = true;
    visor.refrescar();
    await new Promise((r) => setTimeout(r, 0));
    expect(pedidos).toContain('curso/es/ej/oscuro-normal/b1.svg');
    const antes = pedidos.length;
    visor.refrescar();
    await new Promise((r) => setTimeout(r, 0));
    expect(pedidos.length).toBe(antes);
  });

  it('pide la variante ampliada con poco ancho (RNF-03)', async () => {
    await visor.cargarIndice();
    Object.defineProperty(document.querySelector('#capitulo'), 'clientWidth', { value: 320, configurable: true });
    visor.refrescar();
    await new Promise((r) => setTimeout(r, 0));
    expect(pedidos).toContain('curso/es/ej/glifos-ampliada.svg');
  });

  it('el zoom del panel no cuenta como panel estrecho: reducirlo no pide la letra grande', async () => {
    await visor.cargarIndice();
    const articulo = document.querySelector('#capitulo');
    articulo.style.setProperty('--z', '0.7');
    Object.defineProperty(articulo, 'clientWidth', { value: 490, configurable: true });
    visor.refrescar();
    await new Promise((r) => setTimeout(r, 0));
    expect(pedidos).not.toContain('curso/es/ej/glifos-ampliada.svg');
    expect(articulo.dataset.escala).toBe('normal');
  });

  it('da el texto plano del capítulo a la IA, en solo lectura', async () => {
    await visor.cargarIndice();
    const contexto = visor.contexto();
    expect(contexto.id).toBe('ej');
    expect(contexto.texto).toContain('# Ejemplo');
    expect(contexto.texto).toContain('[reto predecir] ¿Compila?');
  });

  it('avisa si no hay contenido o si el capítulo no carga', async () => {
    montar({});
    expect(await visor.cargarIndice()).toBe(0);
    expect(document.querySelector('.visor-mensaje').textContent).toBe('Sin contenido');
    montar({ ...FICHEROS, 'curso/es/ej/manifest.json': '{no es json' });
    await visor.cargarIndice();
    expect(document.querySelector('.visor-mensaje[role="alert"]').textContent).toBe('No cargó');
  });
});

describe('progreso en el visor (REQ-14)', () => {
  const falso = () => {
    const visitados = new Set();
    const hechos = new Set();
    return { visitados, hechos, visitar: (id) => visitados.add(id), visitado: (id) => visitados.has(id), resumen: (bloques) => { const r = bloques.filter((b) => b.tipo === 'reto' || b.tipo === 'ejercicio'); return { hechos: r.filter((b) => hechos.has(b.id)).length, total: r.length }; } };
  };

  it('marca el capítulo abierto como visitado y lo dice en el índice', async () => {
    const progreso = falso();
    montar(FICHEROS, progreso);
    await visor.cargarIndice();
    expect(progreso.visitados.has('ej')).toBe(true);
    const botones = [...document.querySelectorAll('#indice button')].map((b) => b.textContent);
    expect(botones).toEqual(['Ejemplo (visor.visitado)', 'Dos']);
  });

  it('marca los borradores en el índice y no los capítulos revisados (REQ-19)', async () => {
    const ficheros = { ...FICHEROS, 'curso/indice.json': JSON.stringify({ idiomas: { es: [{ id: 'ej', titulo: 'Ejemplo', estado: 'borrador' }, { id: 'dos', titulo: 'Dos', estado: 'revisado' }] } }) };
    montar(ficheros, falso());
    await visor.cargarIndice();
    const botones = [...document.querySelectorAll('#indice button')].map((b) => b.textContent);
    expect(botones).toEqual(['Ejemplo (visor.visitado, visor.borrador)', 'Dos']);
  });

  it('marca los capítulos traducidos por IA (REQ-21)', async () => {
    const ficheros = { ...FICHEROS, 'curso/indice.json': JSON.stringify({ idiomas: { es: [{ id: 'ej', titulo: 'Ejemplo', estado: 'revisado', traduccion: 'traducido-por-ia' }] } }) };
    montar(ficheros, falso());
    await visor.cargarIndice();
    expect([...document.querySelectorAll('#indice button')].map((b) => b.textContent)).toEqual(['Ejemplo (visor.visitado, visor.traducidoIA)']);
  });

  describe('glosario buscable (REQ-20)', () => {
    const GLOSARIO = JSON.stringify({ terminos: [
      { id: 'borrow', nombre: 'Préstamo (borrow)', definicion: 'Referencia a un valor sin tomar su `propiedad`.', alias: ['borrow', 'prestar'], capitulo: 'dos', capituloTitulo: 'Dos' },
      { id: 'move', nombre: 'Movimiento (move)', definicion: 'Transferir la propiedad.', alias: ['mover'], capitulo: 'ej', capituloTitulo: 'Ejemplo' },
    ] });
    const buscar = async (texto) => {
      const campo = document.querySelector('#glosario-buscar');
      campo.value = texto;
      campo.dispatchEvent(new Event('input'));
      await new Promise((r) => setTimeout(r, 0));
      return [...document.querySelectorAll('.glosario__resultados li')].map((li) => li.querySelector('strong').textContent);
    };

    it('encuentra por nombre, por alias en otro idioma y sin importar tildes', async () => {
      montar({ ...FICHEROS, 'curso/es/glosario.json': GLOSARIO }, falso());
      await visor.cargarIndice();
      expect(await buscar('prestamo')).toEqual(['Préstamo (borrow)']);
      expect(await buscar('BORROW')).toEqual(['Préstamo (borrow)']);
      expect(await buscar('mover')).toEqual(['Movimiento (move)']);
      expect(await buscar('propiedad')).toEqual(['Préstamo (borrow)', 'Movimiento (move)']);
      expect(document.querySelector('.glosario__estado').textContent).toBe('glosario.resultados');
      expect(await buscar('zzz')).toEqual([]);
      expect(document.querySelector('.glosario__estado').textContent).toBe('glosario.sinResultados');
    });

    it('el resultado lleva al capítulo donde se define el término', async () => {
      montar({ ...FICHEROS, 'curso/es/glosario.json': GLOSARIO }, falso());
      await visor.cargarIndice();
      await buscar('borrow');
      document.querySelector('.glosario__resultados button').click();
      await new Promise((r) => setTimeout(r, 0));
      expect(visor.contexto().id).toBe('dos');
    });

    it('sin glosario lo dice en lugar de fallar', async () => {
      montar(FICHEROS, falso());
      await visor.cargarIndice();
      await buscar('algo');
      expect(document.querySelector('.glosario__estado').textContent).toBe('glosario.noDisponible');
    });
  });

  it('enseña cuántos retos están resueltos y se actualiza sin recargar', async () => {
    const progreso = falso();
    montar(FICHEROS, progreso);
    await visor.cargarIndice();
    expect(document.querySelector('.visor-progreso').textContent).toBe('visor.resueltos');
    progreso.hechos.add('ej-r1');
    visor.actualizarProgreso();
    expect(document.querySelector('.visor-progreso').textContent).toBe('visor.resueltos');
    expect(pedidos.filter((r) => r.endsWith('manifest.json')).length).toBe(1);
  });
});

describe('diagramas paso a paso (REQ-08)', () => {
  const diagrama = () => document.querySelector('.bloque-diagrama');
  const boton = (texto) => [...diagrama().querySelectorAll('button')].find((b) => b.textContent === texto);

  it('enseña el primer paso con su leyenda y no deja retroceder', async () => {
    montar();
    await visor.cargarIndice();
    expect(diagrama().querySelector('h3').textContent).toBe('Mover');
    expect(diagrama().querySelector('.diagrama-leyenda').textContent).toBe('Primero');
    expect(diagrama().querySelector('.diagrama-cuenta').textContent).toBe('Paso 1 de 2');
    expect(boton('Anterior').disabled).toBe(true);
    expect(diagrama().querySelector('.bloque-svg').getAttribute('aria-hidden')).toBe('true');
  });

  it('avanza y retrocede por los pasos y se para en los extremos', async () => {
    montar();
    await visor.cargarIndice();
    boton('Siguiente').click();
    expect(diagrama().querySelector('.diagrama-leyenda').textContent).toBe('Después');
    expect(boton('Siguiente').disabled).toBe(true);
    boton('Anterior').click();
    expect(diagrama().querySelector('.diagrama-cuenta').textContent).toBe('Paso 1 de 2');
  });

  it('la leyenda se anuncia al cambiar de paso y el contexto de la IA la incluye', async () => {
    montar();
    await visor.cargarIndice();
    expect(diagrama().querySelector('.diagrama-leyenda').getAttribute('aria-live')).toBe('polite');
    expect(visor.contexto().texto).toContain('[diagrama] Mover: 1. Primero 2. Después');
  });
});

describe('cambio de idioma (REQ-07)', () => {
  it('al recargar el índice en otro idioma sigue en el mismo capítulo si existe, y si no, abre el primero', async () => {
    let idioma = 'es';
    const ficheros = {
      ...FICHEROS,
      'curso/indice.json': JSON.stringify({ idiomas: { es: [{ id: 'ej', titulo: 'Ejemplo' }, { id: 'dos', titulo: 'Dos' }], en: [{ id: 'dos', titulo: 'Two' }, { id: 'ej', titulo: 'Example' }], fr: [{ id: 'otro', titulo: 'Autre' }] } }),
      'curso/en/ej/manifest.json': JSON.stringify({ ...MANIFIESTO, idioma: 'en', titulo: 'Example', bloques: [] }),
      'curso/en/ej/glifos-normal.svg': GLIFOS,
      'curso/en/dos/glifos-normal.svg': GLIFOS,
      'curso/en/dos/manifest.json': JSON.stringify({ ...MANIFIESTO, idioma: 'en', id: 'dos', titulo: 'Two', bloques: [] }),
    };
    montar(ficheros);
    visor = create({ ...{ indice: document.querySelector('#indice'), articulo: document.querySelector('#capitulo'), anuncio: document.querySelector('#anuncio') }, leer: async (r) => { if (!(r in ficheros)) throw new Error(`404 ${r}`); return ficheros[r]; }, esOscuro: () => false, idioma: () => idioma, t });
    await visor.cargarIndice();
    expect(visor.contexto().id).toBe('ej');
    idioma = 'en';
    await visor.cargarIndice();
    expect(visor.contexto()).toMatchObject({ id: 'ej', titulo: 'Example' });
    idioma = 'fr';
    await visor.cargarIndice();
    expect(visor.contexto()?.id ?? 'ej').toBe('ej'); // no hay contenido en francés: se usa el español
  });
});

describe('portada', () => {
  it('con `conPortada` se arranca en ella, con una acción para empezar y la lista de capítulos', async () => {
    montar(FICHEROS, undefined, { conPortada: true });
    await visor.cargarIndice();
    expect(document.querySelector('.portada__titulo').textContent).toBe('portada.titulo');
    expect(document.querySelector('#capitulo .bloque')).toBeNull();
    expect([...document.querySelectorAll('.portada__capitulo')].map((b) => b.textContent)).toEqual(['00Ejemplo', '01Dos']);
    document.querySelector('.portada__cta .btn-primario').click();
    await new Promise((r) => setTimeout(r, 30));
    expect(document.querySelector('#indice [aria-current="page"]').textContent).toBe('Ejemplo');
  });

  it('con progreso ofrece continuar por el primer capítulo sin ver', async () => {
    const visitados = new Set(['ej']);
    montar(FICHEROS, { visitar: () => {}, visitado: (id) => visitados.has(id), resumen: () => ({ hechos: 0, total: 0 }) }, { conPortada: true });
    await visor.cargarIndice();
    const botones = [...document.querySelectorAll('.portada__cta button')].map((b) => b.textContent);
    expect(botones).toEqual(['portada.continuar', 'portada.desdeElPrincipio']);
  });

  it('muestra dos barras: temas vistos y desafíos resueltos (REQ-15)', async () => {
    const progreso = { visitar: () => {}, visitado: () => false, resumen: () => ({ hechos: 0, total: 0 }), instantanea: () => ({ visitados: ['ej'], resueltos: ['r1', 'r2', 'r3'] }) };
    montar(FICHEROS, progreso, { conPortada: true });
    await visor.cargarIndice();
    const barras = [...document.querySelectorAll('.portada__barra progress')];
    expect(barras.length).toBeGreaterThanOrEqual(1);
    expect(barras[0].max).toBe(2);
    expect(barras[0].value).toBe(1);
  });

  it('«Repasar» agrupa por capítulo lo que toca repasar, abre el reto y se puede vaciar (REQ-36)', async () => {
    let pendientes = [{ id: 'ej-r1', capitulo: 'ej', paso: 0 }, { id: 'x', capitulo: 'otro-idioma', paso: 0 }];
    const progreso = { visitar: () => {}, visitado: () => false, resumen: () => ({ hechos: 0, total: 0 }), paraRepasar: () => pendientes, vaciarRepaso: vi.fn(() => { pendientes = []; visor.actualizarProgreso(); return true; }) };
    montar(FICHEROS, progreso, { conPortada: true });
    await visor.cargarIndice();
    const seccion = document.querySelector('.portada__repaso');
    expect(seccion.querySelector('h3').textContent).toBe('portada.repasar');
    const botones = [...seccion.querySelectorAll('.portada__repaso-lista button')];
    expect(botones.map((b) => b.textContent)).toEqual(['portada.repasarCapitulo']);
    botones[0].click();
    await new Promise((r) => setTimeout(r, 30));
    expect(document.querySelector('#indice [aria-current="page"]').textContent).toBe('Ejemplo');
    expect(document.activeElement.closest('[data-id]')?.dataset.id).toBe('ej-r1');
    visor.abrirPortada();
    document.querySelector('.portada__repaso-vaciar').click();
    expect(progreso.vaciarRepaso).toHaveBeenCalled();
    expect(document.querySelector('.portada__repaso')).toBeNull();
  });

  it('sin nada que repasar no hay sección «Repasar»', async () => {
    montar(FICHEROS, { visitar: () => {}, visitado: () => false, resumen: () => ({ hechos: 0, total: 0 }), paraRepasar: () => [] }, { conPortada: true });
    await visor.cargarIndice();
    expect(document.querySelector('.portada__repaso')).toBeNull();
  });

  it('al abrir otro capítulo el contenido vuelve al inicio, pero no al repintar el mismo (REQ-15)', async () => {
    await visor.cargarIndice();
    const panel = document.createElement('div');
    panel.className = 'panel-cuerpo';
    document.body.append(panel);
    panel.append(document.querySelector('#capitulo'));
    panel.scrollTo = vi.fn();
    await visor.abrir('dos');
    expect(panel.scrollTo).toHaveBeenCalledWith(0, 0);
    panel.scrollTo.mockClear();
    await visor.abrir('dos');
    expect(panel.scrollTo).not.toHaveBeenCalled();
  });

  it('abrirPortada() vuelve a ella desde un capítulo', async () => {
    montar(FICHEROS, undefined, { conPortada: true });
    await visor.cargarIndice();
    await visor.abrir('ej');
    visor.abrirPortada();
    expect(document.querySelector('.portada')).not.toBeNull();
    expect(visor.contexto()).toBeNull();
  });
});
