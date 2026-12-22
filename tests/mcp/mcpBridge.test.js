// =============================================================================
// dbv-rust-course — Tests de las herramientas MCP en la ventana
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Con un visor, un editor y un progreso falsos: lo que se prueba es qué hace cada herramienta con la interfaz y, sobre
// todo, lo que NO hace (ejecutar, pisar el código del alumno sin preguntar, abrir lo que no existe).
//
// @spec REQ-29

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

new Function('window', readFileSync(resolve(process.cwd(), 'src/mcp/mcpBridge.js'), 'utf8'))(window);
const { create } = window.DBVMcp;

const CAPITULOS = [{ id: 'ownership', titulo: 'Ownership', estado: 'borrador' }, { id: 'tipos', titulo: 'Tipos', estado: 'revisado' }];
let visor; let practica; let progreso; let confirmar; let paneles; let avisos; let puente;

beforeEach(() => {
  document.body.innerHTML = '';
  paneles = [];
  avisos = [];
  confirmar = vi.fn(async () => 'ok');
  visor = {
    capitulos: () => CAPITULOS,
    capituloAbierto: vi.fn(() => ({ id: 'tipos', titulo: 'Tipos' })),
    abrir: vi.fn(async () => true),
    buscarEnCurso: vi.fn(async () => [{ capitulo: 'ownership', titulo: 'Ownership', seccion: 'Reglas', extracto: '…' }]),
    buscarGlosario: vi.fn(async () => [{ termino: 'ownership', definicion: 'dueño', capitulo: 'ownership' }]),
    bloquePorId: vi.fn(async (id, tipo) => (id === 'o-e1' && tipo === 'ejercicio' ? { capitulo: CAPITULOS[0], bloque: { id: 'o-e1', titulo: 'Arregla', inicial: 'fn main() {}', tests: '#[test] fn t() {}' } } : id === 'o-r1' && tipo === 'reto' ? { capitulo: CAPITULOS[0], bloque: { id: 'o-r1' } } : null)),
  };
  practica = {
    estado: vi.fn(() => ({ id: 'x', titulo: 'Mío', codigo: 'fn main() { /* alumno */ }', consola: 'salida', tests: false })),
    hayCambios: vi.fn(() => false),
    cambiosSinGuardar: vi.fn(() => false),
    abrir: vi.fn(async () => 'id'),
    enfocarEjecutar: vi.fn(),
    ejecutar: vi.fn(),
  };
  progreso = { instantanea: () => ({ visitados: ['tipos'], resueltos: ['o-r1'] }) };
  puente = create({ visor, practica, progreso, confirmar, mostrarPanel: (id) => paneles.push(id), aviso: (texto) => avisos.push(texto), t: (clave, vars = {}) => `${clave}${JSON.stringify(vars)}` });
});

describe('navegar', () => {
  it('lista los capítulos con lo que el alumno ya visitó', async () => {
    const r = await puente.atender('listar_capitulos', {});
    expect(r.capitulos).toEqual([{ ...CAPITULOS[0], visitado: false }, { ...CAPITULOS[1], visitado: true }]);
  });

  it('abre un capítulo que existe y muestra el contenido', async () => {
    expect(await puente.atender('abrir_capitulo', { id: 'ownership' })).toEqual({ abierto: true, id: 'ownership' });
    expect(visor.abrir).toHaveBeenCalledWith('ownership');
    expect(paneles).toContain('contenido');
  });

  it('un identificador válido que no es un capítulo no abre nada y dice cuáles hay', async () => {
    const r = await puente.atender('abrir_capitulo', { id: 'inventado' });
    expect(r.abierto).toBe(false);
    expect(r.capitulos_validos).toEqual(['ownership', 'tipos']);
    expect(visor.abrir).not.toHaveBeenCalled();
  });

  it('busca en el curso y en el glosario', async () => {
    expect((await puente.atender('buscar_en_curso', { consulta: 'préstamos' })).resultados[0].capitulo).toBe('ownership');
    expect((await puente.atender('abrir_glosario', { termino: 'ownership' })).resultados[0].termino).toBe('ownership');
    expect(paneles).toContain('indice');
  });

  it('abre un ejercicio con su código inicial y sus tests, sin ejecutar nada', async () => {
    const r = await puente.atender('abrir_ejercicio', { id: 'o-e1' });
    expect(r.abierto).toBe(true);
    expect(practica.abrir).toHaveBeenCalledWith({ id: 'o-e1', titulo: 'Arregla', codigo: 'fn main() {}', tests: '#[test] fn t() {}' });
    expect(practica.ejecutar).not.toHaveBeenCalled();
    expect((await puente.atender('abrir_ejercicio', { id: 'nada' })).abierto).toBe(false);
  });

  it('abrir un ejercicio no pisa sin preguntar el código de la IA que el alumno ha editado', async () => {
    practica.cambiosSinGuardar.mockReturnValue(true);
    confirmar.mockResolvedValueOnce('cancel');
    expect((await puente.atender('abrir_ejercicio', { id: 'o-e1' })).abierto).toBe(false);
    expect(confirmar).toHaveBeenCalledTimes(1);
    expect(practica.abrir).not.toHaveBeenCalled();
    expect((await puente.atender('abrir_ejercicio', { id: 'o-e1' })).abierto).toBe(true);
  });

  it('abre el capítulo de un reto y lo deja a la vista', async () => {
    const tarjeta = document.createElement('section');
    tarjeta.dataset.id = 'o-r1';
    tarjeta.scrollIntoView = vi.fn();
    document.body.append(tarjeta);
    expect((await puente.atender('abrir_reto', { id: 'o-r1' })).abierto).toBe(true);
    expect(tarjeta.scrollIntoView).toHaveBeenCalled();
    expect((await puente.atender('abrir_reto', { id: 'o-e1' })).abierto).toBe(false);
  });
});

describe('editor', () => {
  it('muestra un programa como código de la IA y NO lo ejecuta (REQ-29)', async () => {
    const r = await puente.atender('mostrar_en_editor', { titulo: 'Primos', codigo: 'fn main() {}' });
    expect(r).toMatchObject({ mostrado: true, ejecutado: false });
    expect(practica.abrir).toHaveBeenCalledWith(expect.objectContaining({ titulo: 'Primos', codigo: 'fn main() {}', origen: 'ia' }));
    expect(practica.abrir.mock.calls[0][0].id).toMatch(/^ia-/);
    expect(practica.ejecutar).not.toHaveBeenCalled();
    expect(paneles).toContain('practica');
    expect(avisos).toHaveLength(1);
    expect(confirmar).not.toHaveBeenCalled();
  });

  it('proponer_ejercicio (ya comprobado por Rust) abre el código inicial con sus tests y la solución, sin ejecutar (REQ-37)', async () => {
    const r = await puente.atender('proponer_ejercicio', { titulo: 'Doble', enunciado: 'Escribe doble.', inicial: 'fn doble() { todo!() }', solucion: 'fn doble() {}', tests: 'mod tests {}' });
    expect(r).toMatchObject({ abierto: true, ejecutado: false });
    expect(practica.abrir).toHaveBeenCalledWith(expect.objectContaining({ titulo: 'Doble', codigo: 'fn doble() { todo!() }', tests: 'mod tests {}', solucion: 'fn doble() {}', enunciado: 'Escribe doble.', origen: 'ia' }));
    expect(practica.abrir.mock.calls[0][0].id).toMatch(/^ia-ej-/);
    expect(practica.ejecutar).not.toHaveBeenCalled();
  });

  it('proponer_ejercicio pregunta antes de sustituir el código del alumno', async () => {
    practica.hayCambios.mockReturnValue(true);
    confirmar.mockResolvedValue('cancel');
    const r = await puente.atender('proponer_ejercicio', { titulo: 'Doble', enunciado: 'e', inicial: 'i', solucion: 's', tests: 't' });
    expect(r.abierto).toBe(false);
    expect(practica.abrir).not.toHaveBeenCalled();
  });

  it('preparar_ejecucion deja el foco en «Ejecutar» pero sigue sin ejecutar', async () => {
    await puente.atender('preparar_ejecucion', { titulo: 'Primos', codigo: 'fn main() {}' });
    expect(practica.enfocarEjecutar).toHaveBeenCalled();
    expect(practica.ejecutar).not.toHaveBeenCalled();
  });

  it('si el alumno tiene cambios, le pregunta antes de sustituirlos', async () => {
    practica.hayCambios.mockReturnValue(true);
    await puente.atender('mostrar_en_editor', { titulo: 'Primos', codigo: 'fn main() {}' });
    expect(confirmar).toHaveBeenCalledTimes(1);
    expect(practica.abrir).toHaveBeenCalledTimes(1);
  });

  it('si el alumno prefiere conservar su código, no se toca', async () => {
    practica.hayCambios.mockReturnValue(true);
    confirmar.mockResolvedValue('cancel');
    const r = await puente.atender('mostrar_en_editor', { titulo: 'Primos', codigo: 'fn main() {}' });
    expect(r.mostrado).toBe(false);
    expect(practica.abrir).not.toHaveBeenCalled();
  });

  it('cada código de la IA tiene un id nuevo: no pisa el progreso de otro', async () => {
    await puente.atender('mostrar_en_editor', { titulo: 'A', codigo: 'a' });
    await puente.atender('mostrar_en_editor', { titulo: 'B', codigo: 'b' });
    const [a, b] = practica.abrir.mock.calls.map((c) => c[0].id);
    expect(a).not.toBe(b);
  });

  it('estado_editor devuelve el código y la salida, acotados', async () => {
    practica.estado.mockReturnValue({ titulo: 'Mío', codigo: 'x'.repeat(30000), consola: 'y'.repeat(9000), tests: true });
    const r = await puente.atender('estado_editor', {});
    expect(r.abierto).toBe(true);
    expect(r.codigo.length).toBeLessThanOrEqual(20001);
    expect(r.salida_ultima_ejecucion.length).toBeLessThanOrEqual(6001);
    expect(r.es_ejercicio).toBe(true);
    practica.estado.mockReturnValue(null);
    expect((await puente.atender('estado_editor', {})).abierto).toBe(false);
  });
});

describe('seguimiento', () => {
  it('dice qué capítulo está abierto y el progreso del alumno', async () => {
    expect(await puente.atender('capitulo_abierto', {})).toEqual({ id: 'tipos', titulo: 'Tipos' });
    visor.capituloAbierto.mockReturnValue(null);
    expect((await puente.atender('capitulo_abierto', {})).abierto).toBe(false);
    expect(await puente.atender('mi_progreso', {})).toEqual({ capitulos_visitados: ['tipos'], capitulos_sin_visitar: ['ownership'], retos_y_ejercicios_resueltos: ['o-r1'] });
  });
});

describe('seguridad', () => {
  it('no hay ninguna herramienta para ejecutar', async () => {
    for (const nombre of ['ejecutar', 'ejecutar_en_editor', 'run', 'constructor', '__proto__', 'toString']) {
      const r = await puente.atender(nombre, {});
      expect(r.error).toMatch(/no disponible/);
    }
    expect(practica.ejecutar).not.toHaveBeenCalled();
  });

  it('un fallo interno vuelve como error, no como excepción', async () => {
    visor.buscarEnCurso.mockRejectedValue(new Error('se rompió'));
    expect(await puente.atender('buscar_en_curso', { consulta: 'x' })).toEqual({ error: 'se rompió' });
  });

  it('atiende de una en una y contesta con el id de cada petición', async () => {
    const oyentes = {};
    const respuestas = [];
    puente.conectar({ escuchar: (evento, f) => { oyentes[evento] = f; }, responder: async (id, valor) => { respuestas.push([id, valor]); } });
    let soltar;
    confirmar.mockImplementation(() => new Promise((r) => { soltar = r; }));
    practica.hayCambios.mockReturnValue(true);
    oyentes['mcp-request']({ payload: { id: 1, tool: 'mostrar_en_editor', args: { titulo: 'A', codigo: 'a' } } });
    oyentes['mcp-request']({ payload: { id: 2, tool: 'listar_capitulos', args: {} } });
    await new Promise((r) => setTimeout(r, 0));
    expect(respuestas).toEqual([]); // la 2 espera a que el alumno decida sobre la 1
    soltar('ok');
    await vi.waitFor(() => expect(respuestas.map((r) => r[0])).toEqual([1, 2]));
  });
});

describe('personajes (REQ-43)', () => {
  it('sin personajes, lo dice en vez de fallar', async () => {
    expect((await puente.atender('conocer_personajes', {})).visibles).toBe(false);
    expect((await puente.atender('animar_personaje', { quien: 'baby', animacion: 'laugh_01' })).hecho).toBe(false);
  });

  it('presenta a los dos y pasa la animación a los personajes, con la frase opcional', async () => {
    const actuar = vi.fn(() => ({ hecho: true }));
    const p = { modo: () => 'animados', actuar };
    puente = create({ visor, practica, progreso, confirmar, personajes: () => p, mostrarPanel: () => {}, aviso: () => {}, t: (c) => c });
    const info = await puente.atender('conocer_personajes', {});
    expect(info.visibles).toBe(true);
    expect(info.personajes.rust.nombre).toBe('Profesor Rust');
    expect(info.personajes.baby.personalidad).toMatch(/malvado/);
    expect(await puente.atender('animar_personaje', { quien: 'baby', animacion: 'laugh_01' })).toEqual({ hecho: true });
    expect(actuar).toHaveBeenCalledWith('baby', 'laugh_01', '');
    await puente.atender('animar_personaje', { quien: 'rust', animacion: 'clap', frase: '¡Bien!' });
    expect(actuar).toHaveBeenLastCalledWith('rust', 'clap', '¡Bien!');
  });
});
