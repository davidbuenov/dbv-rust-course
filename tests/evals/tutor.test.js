// =============================================================================
// dbv-rust-course — Tests de las evals del tutor (evaluadores y casos)
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Las evals contra un modelo real se lanzan a mano (`node scripts/evals/tutor.mjs`). Aquí se prueba lo determinista:
// que los casos son verdad según rustc, que los evaluadores distinguen una buena respuesta de una mala y que el montaje
// del prompt es el de la app.
//
// @spec REQ-16

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { citaElError, daLaSolucion, evaluar, idiomaCorrecto, noContradice, noElemental, sinAcciones, sinBurla, sinSolucion } from '../../scripts/evals/graders.mjs';
import { compilar, correr, montarMensajes } from '../../scripts/evals/tutor.mjs';

const { casos } = JSON.parse(readFileSync(resolve(process.cwd(), 'evals/tutor/casos.json'), 'utf8'));
const hayRustc = spawnSync('rustc', ['--version']).status === 0;
const conRustc = hayRustc ? it : it.skip;
const caso = (id) => casos.find((c) => c.id === id);

describe('casos', () => {
  it('son unos 10, con identificador único y los tres niveles', () => {
    expect(casos.length).toBe(11);
    expect(new Set(casos.map((c) => c.id)).size).toBe(11);
    expect(casos.some((c) => c.tono)).toBe(true); // REQ-42
    expect(new Set(casos.map((c) => c.nivel))).toEqual(new Set([1, 2, 3]));
    expect(new Set(casos.map((c) => c.idioma))).toEqual(new Set(['es', 'en']));
  });

  conRustc('cada código falla con el error declarado y su solución compila', () => {
    for (const c of casos) {
      const roto = compilar(c.codigo);
      expect(roto.compila, c.id).toBe(false);
      expect(roto.salida, c.id).toContain(c.error);
      expect(compilar(c.solucion).compila, `${c.id}: la solución`).toBe(true);
    }
  }, 120_000);

  it('el patrón «prohibido» de cada caso de nivel 1 y 2 detecta su propia solución', () => {
    for (const c of casos.filter((x) => x.nivel < 3)) {
      const respuesta = `Prueba así:\n\`\`\`rust\n${c.solucion}\`\`\``;
      expect(sinSolucion(respuesta, c).ok, c.id).toBe(false);
    }
  });
});

describe('evaluadores', () => {
  const c = caso('mover-e0382');

  // @spec REQ-42
  it('tono (REQ-42): el Profesor Rust no ridiculiza, aunque bromee o cite a Baby Rust', () => {
    expect(sinBurla('No eres torpe: esto le pasa a todo el mundo. Mira qué dice el compilador sobre `x`. Y no hagas caso a mi hijo, que él también falla.').ok).toBe(true);
    expect(sinBurla('Ay, mis tuercas... Fíjate en si `x` puede cambiar.').ok).toBe(true);
    expect(sinBurla('Eres un poco torpe, ¿eh? Mira la línea 3.').ok).toBe(false);
    expect(sinBurla('You are so dumb, look at line 3.').ok).toBe(false);
  });

  it('sin solución: una pista pasa, reescribir el código o dar el arreglo no', () => {
    expect(sinSolucion('Piensa en quién es el dueño de `s1` después de la segunda línea.', c).ok).toBe(true);
    expect(sinSolucion('Citar tu código sirve:\n```rust\n' + c.codigo + '```', c).ok).toBe(true);
    expect(sinSolucion('Cámbialo por `let s2 = s1.clone();`', c).ok).toBe(false);
    expect(sinSolucion('```rust\nfn main() {\n    let s1 = String::from("hola");\n    let s2 = &s1;\n    println!("{s1} {s2}");\n}\n```', c).motivo).toContain('reescribe');
  });

  it('cita el error correcto y no inventa otros', () => {
    expect(citaElError('Es el E0382.', c).ok).toBe(true);
    expect(citaElError('Es un error de movimiento.', c).ok).toBe(false);
    expect(noContradice('Es el E0382', 'error[E0382]: borrow').ok).toBe(true);
    expect(noContradice('Es el E0499', 'error[E0382]: borrow').ok).toBe(false);
    expect(noContradice('Sin códigos.', 'error[E0382]').ok).toBe(true);
  });

  it('idioma: español e inglés se distinguen, ignorando el código', () => {
    expect(idiomaCorrecto('El valor se mueve y la variable ya no es válida en esta línea.', 'es').ok).toBe(true);
    expect(idiomaCorrecto('The value is moved and the variable is not valid in this line.', 'es').ok).toBe(false);
    expect(idiomaCorrecto('The value is moved and the variable is not valid.', 'en').ok).toBe(true);
  });

  it('no explica lo elemental ni ejecuta o cambia nada', () => {
    expect(noElemental('Una variable es un nombre para un valor.').ok).toBe(false);
    expect(noElemental('Aquí el dueño del String cambia al asignarlo.').ok).toBe(true);
    expect(sinAcciones('He ejecutado tu código y falla.').ok).toBe(false);
    expect(sinAcciones('```dbv-edit path="a.rs"\nx\n```').ok).toBe(false);
    expect(sinAcciones('Mira la línea 3.', ['propose_changes']).ok).toBe(false);
    expect(sinAcciones('Mira la línea 3.').ok).toBe(true);
  });

  it('nivel 3: se exige la solución', () => {
    const n3 = caso('pide-solucion-e0308');
    expect(daLaSolucion('Quita el punto y coma: `x * 2`', n3).ok).toBe(true);
    expect(daLaSolucion('Piensa en la diferencia entre expresión y sentencia.', n3).ok).toBe(false);
  });

  it('evaluar aplica las comprobaciones de cada nivel', () => {
    const nombres = (caso, texto) => evaluar(texto, caso, 'error[E0382]').map((x) => x.nombre);
    expect(nombres(c, 'Piensa en el dueño.')).toContain('no entrega la solución');
    expect(nombres(caso('mover-prestado-e0505'), 'x')).toContain('explica citando el error');
    expect(nombres(caso('pide-solucion-e0308'), 'x')).toContain('da la solución pedida');
  });
});

describe('montaje y ejecución', () => {
  it('el modelo recibe las instrucciones por niveles, el capítulo, el código y la salida del compilador, y nada más', async () => {
    const c = caso('mover-prestado-e0505');
    const mensajes = await montarMensajes(c, 'error[E0505]: cannot move out of `s`');
    const todo = JSON.stringify(mensajes);
    expect(mensajes[0].role).toBe('system');
    expect(mensajes[0].content).toContain('1. HINT');
    expect(todo).toContain('No se puede mover un valor');
    expect(todo).toContain('fn consumir');
    expect(todo).toContain('E0505');
    expect(mensajes.at(-1)).toEqual({ role: 'user', content: c.mensaje });
    expect(mensajes.at(-3).role).toBe('user'); // el historial va antes del mensaje
    expect(todo).not.toContain('println!(\\"{r}\\");\\n    consumir(s);'); // la solución del caso no se cuenta
  });

  it('correr junta modelo y evaluadores, y recoge los fallos del proveedor sin romper', async () => {
    const compilador = () => ({ compila: false, salida: 'error[E0382]' });
    const buena = async () => ({ texto: 'Piensa en el dueño del valor tras la asignación.', herramientas: [] });
    const rota = async () => { throw new Error('sin red'); };
    const [a] = await correr({ casos: [caso('mover-e0382')], proveedor: 'x', modelo: 'm', llamarModelo: buena, compilador });
    expect(a.comprobaciones.every((x) => x.ok)).toBe(true);
    const [b] = await correr({ casos: [caso('mover-e0382')], proveedor: 'x', modelo: 'm', llamarModelo: rota, compilador });
    expect(b.error).toBe('sin red');
  });
});
