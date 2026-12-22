// =============================================================================
// dbv-rust-course — Tests del panel de práctica
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Con un editor falso (un objeto con `obtener`/`poner`): lo que se prueba es el flujo, no CodeMirror.
//
// @spec REQ-09, RNF-05

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

new Function('window', 'document', readFileSync(resolve(process.cwd(), 'src/practica/comparar.js'), 'utf8'))(window, document);
new Function('window', 'document', readFileSync(resolve(process.cwd(), 'src/practica/practica.js'), 'utf8'))(window, document);
const { create } = window.DBVPractica;

const traducciones = {
  'practica.termino': 'Terminó correctamente.', 'practica.fallo': 'Terminó con errores.', 'practica.noSePudo': 'No se pudo ejecutar.',
  'practica.detenida': 'Ejecución detenida.', 'practica.ejecutando': 'Ejecutando…', 'practica.sinEjecutor': 'No hay ejecutor.', 'practica.resuelto': 'Resuelto.',
  'practica.usaCrates': 'Usa los crates: {crates}.', 'practica.dondeEjecuta': 'Se ejecuta en: {donde}', 'practica.donde.local': 'tu equipo', 'practica.donde.playground': 'el Playground',
};
const t = (clave, vars = {}) => Object.entries(vars).reduce((texto, [k, v]) => texto.replace(`{${k}}`, v), traducciones[clave] ?? clave);

let alResolver; let panel; let practica; let doc; let ejecutor; let donde; let eleccion; let crearEditor;
const pendientes = [];

/** Un ejecutor que no termina hasta que el test lo decide. */
const ejecutorManual = () => vi.fn(() => new Promise((resolver) => pendientes.push(resolver)));
const esperar = () => new Promise((r) => setTimeout(r, 0));
const boton = (texto) => [...panel.querySelectorAll('button')].find((b) => b.textContent === texto);
const consola = () => panel.querySelector('.practica-consola').textContent;
const estado = () => panel.querySelector('.practica-estado').textContent;

beforeEach(() => {
  document.body.innerHTML = '<aside id="practica" class="hidden"></aside>';
  panel = document.querySelector('#practica');
  pendientes.length = 0;
  doc = '';
  donde = 'local';
  eleccion = 'ok';
  ejecutor = vi.fn(async () => ({ ok: true, value: { exito: true, salida: 'hola\n', error: '', detalle: '' } }));
  crearEditor = vi.fn(async (_host, opciones) => {
    doc = opciones.doc;
    return { obtener: () => doc, poner: (texto) => { doc = texto; }, enfocar: vi.fn(), destruir: vi.fn() };
  });
  alResolver = vi.fn();
  practica = create({ panel, alResolver, crearEditor, ejecutar: (p) => ejecutor(p), detener: vi.fn(async () => {}), donde: () => donde, confirmar: async () => eleccion, t });
});

describe('abrir', () => {
  it('muestra el panel con el código y dónde se ejecuta (REQ-09)', async () => {
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'fn main() {}' });
    expect(panel.classList.contains('hidden')).toBe(false);
    expect(panel.querySelector('h2').textContent).toBe('Uno');
    expect(doc).toBe('fn main() {}');
    expect(panel.querySelector('.practica-donde').textContent).toBe('Se ejecuta en: tu equipo');
  });

  it('al reabrir el mismo código conserva lo escrito y con otro lo sustituye', async () => {
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'A' });
    doc = 'A editado';
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'A' });
    expect(doc).toBe('A editado');
    await practica.abrir({ id: 'b', titulo: 'Dos', codigo: 'B' });
    expect(doc).toBe('B');
    expect(crearEditor).toHaveBeenCalledTimes(1);
  });

  it('sin dónde ejecutar, avisa y deja Ejecutar desactivado', async () => {
    donde = null;
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'A' });
    expect(panel.querySelector('.practica-donde').textContent).toBe('No hay ejecutor.');
    expect(boton('practica.ejecutar').disabled).toBe(true);
  });
});

describe('ejecutar', () => {
  it('manda el código del editor y muestra la salida (REQ-09)', async () => {
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'A' });
    doc = 'código del alumno';
    await practica.ejecutar();
    expect(ejecutor).toHaveBeenCalledWith({ codigo: 'código del alumno', tests: false, dependencias: [], alSalida: expect.any(Function) });
    expect(consola()).toBe('hola');
    expect(estado()).toBe('Terminó correctamente.');
  });

  it('un programa que falla enseña el error del compilador', async () => {
    ejecutor = vi.fn(async () => ({ ok: true, value: { exito: false, salida: '', error: 'error[E0382]: borrow of moved value', detalle: '' } }));
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'A' });
    await practica.ejecutar();
    expect(consola()).toContain('E0382');
    expect(estado()).toBe('Terminó con errores.');
  });

  it('si el ejecutor falla o lanza una excepción, lo cuenta sin romper el panel', async () => {
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'A' });
    ejecutor = vi.fn(async () => { throw new Error('sin red'); });
    await practica.ejecutar();
    expect(consola()).toBe('sin red');
    expect(estado()).toBe('No se pudo ejecutar.');
    expect(boton('practica.ejecutar').disabled).toBe(false);
  });

  it('solo hay una ejecución a la vez (RNF-05)', async () => {
    ejecutor = ejecutorManual();
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'A' });
    const primera = practica.ejecutar();
    const segunda = await practica.ejecutar();
    expect(segunda).toBe(false);
    expect(ejecutor).toHaveBeenCalledTimes(1);
    expect(boton('practica.ejecutar').disabled).toBe(true);
    pendientes[0]({ ok: true, value: { exito: true, salida: 'fin' } });
    await primera;
    expect(boton('practica.ejecutar').disabled).toBe(false);
  });

  it('descarta el resultado de una ejecución detenida', async () => {
    ejecutor = ejecutorManual();
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'A' });
    const primera = practica.ejecutar();
    await practica.detener();
    expect(estado()).toBe('Ejecución detenida.');
    pendientes[0]({ ok: true, value: { exito: true, salida: 'tarde' } });
    await primera;
    expect(consola()).toBe('');
    expect(estado()).toBe('Ejecución detenida.');
  });

  it('descarta el resultado si se cierra el panel o se abre otro código', async () => {
    ejecutor = ejecutorManual();
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'A' });
    const primera = practica.ejecutar();
    await practica.abrir({ id: 'b', titulo: 'Dos', codigo: 'B' });
    pendientes[0]({ ok: true, value: { exito: true, salida: 'del código viejo' } });
    await primera;
    expect(consola()).toBe('');
    expect(doc).toBe('B');
  });
});

describe('reiniciar', () => {
  it('pide confirmación y vuelve al código inicial', async () => {
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'inicial' });
    doc = 'mío';
    eleccion = 'cancel';
    await practica.reiniciar();
    expect(doc).toBe('mío');
    eleccion = 'ok';
    await practica.reiniciar();
    expect(doc).toBe('inicial');
  });
});

describe('cambiar dónde se ejecuta', () => {
  function montar(opciones) {
    document.body.innerHTML = '<aside id="practica"></aside>';
    let actual = opciones.inicial;
    const cambiar = vi.fn((d) => { actual = d; });
    const p = create({
      panel: document.querySelector('#practica'),
      crearEditor: async () => ({ obtener: () => 'fn main(){}', poner() {}, enfocar() {}, destruir() {} }),
      ejecutar: async () => ({ ok: true, value: { exito: true } }), donde: () => actual,
      alternativas: () => opciones.alternativas, cambiar, confirmar: async () => 'ok',
      t: (c, v = {}) => (c === 'practica.cambiarA' ? `Ejecutar en ${v.donde}` : t(c, v)),
    });
    return { p, cambiar };
  }

  it('con dos sitios posibles ofrece el otro y lo cambia al pulsar', async () => {
    const { p, cambiar } = montar({ inicial: 'local', alternativas: ['local', 'playground'] });
    await p.abrir('fn main(){}');
    const boton = document.querySelector('.practica-cambiar');
    expect(boton.classList.contains('hidden')).toBe(false);
    expect(boton.textContent).toContain('el Playground');
    boton.click();
    expect(cambiar).toHaveBeenCalledWith('playground');
    expect(document.querySelector('.practica-donde').textContent).toContain('el Playground');
    expect(boton.textContent).toContain('tu equipo');
  });

  it('con un solo sitio no hay botón', async () => {
    const { p } = montar({ inicial: 'playground', alternativas: ['playground'] });
    await p.abrir('fn main(){}');
    expect(document.querySelector('.practica-cambiar').classList.contains('hidden')).toBe(true);
  });
});

describe('ejercicios con tests', () => {
  it('ejecuta el código del alumno junto con los tests y avisa de que se resolvió (REQ-12)', async () => {
    await practica.abrir({ id: 'e1', titulo: 'Ejercicio', codigo: 'fn f() {}', tests: '#[cfg(test)] mod t {}' });
    await practica.ejecutar();
    expect(ejecutor).toHaveBeenCalledWith({ codigo: 'fn f() {}\n\n#[cfg(test)] mod t {}', tests: true, dependencias: [], alSalida: expect.any(Function) });
    expect(estado()).toBe('Resuelto.');
    expect(alResolver).toHaveBeenCalledWith('e1');
  });

  describe('clippy al resolver (REQ-33)', () => {
    const conClippy = (clippy) => create({ panel, alResolver, crearEditor, ejecutar: (p) => ejecutor(p), detener: vi.fn(async () => {}), donde: () => donde, confirmar: async () => eleccion, t, clippy });
    const oferta = () => document.querySelector('.practica-clippy');

    it('solo se ofrece al resolver y revisa el código del alumno, sin los tests', async () => {
      const clippy = vi.fn(async () => ({ ok: true, diagnostics: 'warning: the loop variable `i` is only used to index `v`\n  = help: clippy::needless_range_loop' }));
      const p = conClippy(clippy);
      await p.abrir({ id: 'e1', titulo: 'Ejercicio', codigo: 'fn f() {}', tests: '#[cfg(test)] mod t {}' });
      expect(oferta().classList.contains('hidden')).toBe(true);
      await p.ejecutar();
      expect(oferta().classList.contains('hidden')).toBe(false);
      oferta().querySelector('button').click();
      await new Promise((r) => setTimeout(r, 0));
      expect(clippy).toHaveBeenCalledWith('fn f() {}');
      expect(oferta().querySelector('pre').textContent).toContain('needless_range_loop');
      expect(alResolver).toHaveBeenCalledTimes(1);
    });

    it('sin avisos lo celebra; sin clippy explica cómo instalarlo', async () => {
      let respuesta = async () => ({ ok: true, diagnostics: '' });
      const p = conClippy(() => respuesta());
      await p.abrir({ id: 'e1', titulo: 'Ejercicio', codigo: 'x', tests: 't' });
      await p.ejecutar();
      oferta().querySelector('button').click();
      await new Promise((r) => setTimeout(r, 0));
      expect(oferta().textContent).toContain('practica.clippyLimpio');
      respuesta = async () => { throw 'sin-clippy'; };
      oferta().querySelector('button').click();
      await new Promise((r) => setTimeout(r, 0));
      expect(oferta().textContent).toContain('practica.clippySin');
    });

    it('con la solución se puede comparar en paralelo y volver al editor sin perder el código (REQ-34)', async () => {
      const diferencias = vi.fn(async () => [{ type: 'change', id: 0, removed: ['mío'], added: ['suyo'], baseStart: 0 }]);
      const p = create({ panel, alResolver, crearEditor, ejecutar: (q) => ejecutor(q), detener: vi.fn(async () => {}), donde: () => donde, confirmar: async () => eleccion, t, diferencias });
      await p.abrir({ id: 'e1', titulo: 'Ejercicio', codigo: 'mío', tests: 't', solucion: 'suyo' });
      await p.ejecutar();
      const boton = [...document.querySelectorAll('.practica-clippy button')].find((b) => b.textContent === 'practica.comparar');
      expect(boton.classList.contains('hidden')).toBe(false);
      boton.click();
      await new Promise((r) => setTimeout(r, 0));
      expect(diferencias).toHaveBeenCalledWith('mío', 'suyo');
      const vista = document.querySelector('.practica-comparar');
      expect(vista.classList.contains('hidden')).toBe(false);
      expect(vista.querySelector('.comparar__puesta').textContent).toContain('suyo');
      [...vista.querySelectorAll('button')].find((b) => b.textContent === 'practica.volverEditor').click();
      expect(vista.classList.contains('hidden')).toBe(true);
      expect(p.codigo()).toBe('mío');
    });

    it('un ejercicio ya resuelto ofrece revisarlo al abrirlo; sin solución no se ofrece comparar', async () => {
      const p = create({ panel, alResolver, crearEditor, ejecutar: (q) => ejecutor(q), detener: vi.fn(async () => {}), donde: () => donde, confirmar: async () => eleccion, t, clippy: vi.fn(), diferencias: vi.fn(), yaResuelto: () => true });
      await p.abrir({ id: 'e2', titulo: 'Ejercicio', codigo: 'x', tests: 't' });
      expect(document.querySelector('.practica-clippy').classList.contains('hidden')).toBe(false);
      const comparar = [...document.querySelectorAll('.practica-clippy button')].find((b) => b.textContent === 'practica.comparar');
      expect(comparar.classList.contains('hidden')).toBe(true);
    });

    it('si los tests fallan no se ofrece', async () => {
      ejecutor = vi.fn(async () => ({ ok: true, value: { exito: false, salida: '', error: 'FAILED', detalle: '' } }));
      const p = conClippy(vi.fn());
      await p.abrir({ id: 'e1', titulo: 'Ejercicio', codigo: 'x', tests: 't' });
      await p.ejecutar();
      expect(oferta().classList.contains('hidden')).toBe(true);
    });
  });

  it('si los tests fallan no se marca como resuelto', async () => {
    ejecutor = vi.fn(async () => ({ ok: true, value: { exito: false, salida: '', error: 'FAILED', detalle: '' } }));
    await practica.abrir({ id: 'e1', titulo: 'Ejercicio', codigo: 'x', tests: 't' });
    await practica.ejecutar();
    expect(estado()).toBe('Terminó con errores.');
    expect(alResolver).not.toHaveBeenCalled();
  });

  it('un código sin tests no marca nada, aunque termine bien', async () => {
    await practica.abrir({ id: 'c1', titulo: 'Código', codigo: 'x' });
    await practica.ejecutar();
    expect(alResolver).not.toHaveBeenCalled();
  });
});

describe('último código del alumno (REQ-14)', () => {
  function conGuardado(guardado) {
    const guardar = vi.fn();
    let cambiar;
    const p = create({
      panel, t, ejecutar: async () => ({ ok: true, value: {} }), donde: () => 'local', confirmar: async () => 'ok',
      crearEditor: async (_h, opciones) => { doc = opciones.doc; cambiar = opciones.alCambiar; return { obtener: () => doc, poner: (x) => { doc = x; }, enfocar() {}, destruir() {} }; },
      codigoGuardado: (id) => guardado[id] ?? null, guardarCodigo: guardar,
    });
    return { p, guardar, escribir: (x) => { doc = x; cambiar(x); } };
  }

  it('abre con lo último que escribió, no con el código inicial', async () => {
    const { p } = conGuardado({ e1: 'fn mio() {}' });
    await p.abrir({ id: 'e1', titulo: 'E', codigo: 'fn inicial() {}' });
    expect(doc).toBe('fn mio() {}');
  });

  it('guarda lo que escribe, salvo que sea igual al inicial', async () => {
    const { p, guardar, escribir } = conGuardado({});
    await p.abrir({ id: 'e1', titulo: 'E', codigo: 'fn inicial() {}' });
    escribir('fn otro() {}');
    expect(guardar).toHaveBeenCalledWith('e1', 'fn otro() {}');
    guardar.mockClear();
    escribir('fn inicial() {}');
    expect(guardar).not.toHaveBeenCalled();
  });

  it('reiniciar vuelve al inicial y olvida lo guardado', async () => {
    const { p, guardar } = conGuardado({ e1: 'fn mio() {}' });
    await p.abrir({ id: 'e1', titulo: 'E', codigo: 'fn inicial() {}' });
    await p.reiniciar();
    expect(doc).toBe('fn inicial() {}');
    expect(guardar).toHaveBeenCalledWith('e1', null);
  });
});

describe('estado para el tutor (REQ-16)', () => {
  it('sin código abierto no hay estado', () => {
    expect(practica.estado()).toBeNull();
  });

  it('da el código actual del editor y la consola, sin la solución', async () => {
    await practica.abrir({ id: 'e1', titulo: 'Ejercicio', codigo: 'fn inicial() {}', tests: 'mod t {}' });
    doc = 'fn editado() {}';
    await practica.ejecutar();
    expect(practica.estado()).toEqual({ id: 'e1', titulo: 'Ejercicio', codigo: 'fn editado() {}', consola: 'hola', tests: true });
  });

  it('el botón del tutor solo aparece si la app lo ofrece', async () => {
    await practica.abrir({ id: 'a', titulo: 'A', codigo: 'x' });
    expect(boton('practica.pedirAyuda')).toBeUndefined();
    const pedir = vi.fn();
    document.body.innerHTML = '<aside id="practica"></aside>';
    const otro = create({ panel: document.querySelector('#practica'), crearEditor, ejecutar: async () => ({ ok: true, value: {} }), donde: () => 'local', confirmar: async () => 'ok', pedirAyuda: pedir, t });
    await otro.abrir({ id: 'a', titulo: 'A', codigo: 'x' });
    [...document.querySelectorAll('#practica button')].find((b) => b.textContent === 'practica.pedirAyuda').click();
    expect(pedir).toHaveBeenCalled();
  });

  it('con un código que acaba de funcionar, pide que se lo explique; si se toca, vuelve a pedir una pista', async () => {
    const pedir = vi.fn();
    document.body.innerHTML = '<aside id="practica"></aside>';
    const otro = create({ panel: document.querySelector('#practica'), crearEditor, ejecutar: async () => ({ ok: true, value: { exito: true, salida: 'Demasiado grande' } }), donde: () => 'local', confirmar: async () => 'ok', pedirAyuda: pedir, t });
    await otro.abrir({ id: 'adivinanza', titulo: 'Adivinanza', codigo: 'fn main() {}' });
    const ayuda = document.querySelector('#practica .practica-ayuda');
    ayuda.click();
    expect(pedir).toHaveBeenLastCalledWith('pista');
    await otro.ejecutar();
    expect(ayuda.textContent).toBe('practica.pedirExplicacion');
    ayuda.click();
    expect(pedir).toHaveBeenLastCalledWith('explicar');
    doc = 'fn main() { println!("otro"); }';
    ayuda.click();
    expect(pedir).toHaveBeenLastCalledWith('pista');
  });

  it('el enunciado de un ejercicio de la IA pinta el `código` como código, nunca como HTML (REQ-37)', async () => {
    await practica.abrir({ id: 'ia-ej-1', titulo: 'Vocales', codigo: 'fn main() {}', origen: 'ia', enunciado: 'Completa `contar` sin crear un `String`. <b>no</b>' });
    const enunciado = panel.querySelector('.practica-enunciado');
    expect([...enunciado.querySelectorAll('code')].map((c) => c.textContent)).toEqual(['contar', 'String']);
    expect(enunciado.querySelector('b')).toBeNull();
    expect(enunciado.textContent).toBe('Completa contar sin crear un String. <b>no</b>');
  });

  it('si la ejecución falla, sigue ofreciendo una pista', async () => {
    const pedir = vi.fn();
    document.body.innerHTML = '<aside id="practica"></aside>';
    const otro = create({ panel: document.querySelector('#practica'), crearEditor, ejecutar: async () => ({ ok: true, value: { exito: false, error: 'error[E0308]: mismatched types' } }), donde: () => 'local', confirmar: async () => 'ok', pedirAyuda: pedir, t });
    await otro.abrir({ id: 'b', titulo: 'B', codigo: 'fn main() { let x: i32 = "a"; }' });
    await otro.ejecutar();
    const ayuda = document.querySelector('#practica .practica-ayuda');
    expect(ayuda.textContent).toBe('practica.pedirAyuda');
    ayuda.click();
    expect(pedir).toHaveBeenLastCalledWith('pista');
  });
});

describe('programa completo', () => {
  it('con tests, separa lo del alumno de lo que añade el curso, y es lo mismo que se compila', async () => {
    await practica.abrir({ id: 'e1', titulo: 'Uno', codigo: 'fn doble(x: i32) -> i32 { x }', tests: '#[cfg(test)]\nmod t {}\nfn main() {}' });
    expect(practica.alternarContexto()).toBe(true);
    const partes = [...panel.querySelectorAll('.practica-programa__parte')];
    expect(partes.map((p) => p.className.replace('practica-programa__parte ', ''))).toEqual(['es-tuyo', 'es-curso']);
    expect(partes[0].querySelector('code').textContent).toBe('fn doble(x: i32) -> i32 { x }');
    expect(partes[1].querySelector('code').textContent).toContain('fn main() {}');
    await practica.ejecutar();
    expect(ejecutor.mock.calls[0][0].codigo).toBe(practica.contexto());
    expect(practica.alternarContexto()).toBe(false);
  });

  it('sin tests es el código tal cual, y se pone al día mientras se escribe', async () => {
    await practica.abrir({ id: 'c1', titulo: 'Dos', codigo: 'fn main() {}' });
    practica.alternarContexto();
    expect(panel.querySelectorAll('.practica-programa__parte')).toHaveLength(1);
    expect(practica.contexto()).toBe('fn main() {}');
    expect(boton('practica.verContexto').getAttribute('aria-expanded')).toBe('true');
  });

  it('mostrar() sin código abierto enseña cómo abrir uno', () => {
    practica.mostrar();
    expect(panel.classList.contains('hidden')).toBe(false);
    expect(panel.querySelector('.practica-vacio').classList.contains('hidden')).toBe(false);
    expect(panel.querySelector('.practica-contenido').classList.contains('hidden')).toBe(true);
    expect(practica.contexto()).toBeNull();
  });
});

describe('entrada por teclado (REQ-22)', () => {
  const LEE = 'fn main() { let mut s = String::new(); std::io::stdin().read_line(&mut s); }';
  const fila = () => panel.querySelector('.practica-entrada');
  let entrada;

  beforeEach(() => {
    entrada = { soportada: () => true, enviar: vi.fn(async () => {}), cerrar: vi.fn(async () => {}) };
    practica = create({ panel, alResolver, crearEditor, ejecutar: (p) => ejecutor(p), detener: vi.fn(async () => {}), donde: () => donde, entrada, confirmar: async () => eleccion, t });
    ejecutor = ejecutorManual();
  });

  it('la fila de entrada solo aparece mientras se ejecuta un programa que lee del teclado', async () => {
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: LEE });
    expect(fila().classList.contains('hidden')).toBe(true);
    const corriendo = practica.ejecutar();
    await esperar();
    expect(fila().classList.contains('hidden')).toBe(false);
    pendientes[0]({ ok: true, value: { exito: true, salida: '', error: '', detalle: '', enVivo: true } });
    await corriendo;
    expect(fila().classList.contains('hidden')).toBe(true);
  });

  it('no aparece si el programa no nombra stdin, ni con un ejecutor que no la admite', async () => {
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: 'fn main() {}' });
    practica.ejecutar();
    await esperar();
    expect(fila().classList.contains('hidden')).toBe(true);
    pendientes[0]({ ok: true, value: { exito: true, salida: '', error: '', detalle: '' } });
    await esperar();
    entrada.soportada = () => false;
    await practica.abrir({ id: 'b', titulo: 'Dos', codigo: LEE });
    practica.ejecutar();
    await esperar();
    expect(fila().classList.contains('hidden')).toBe(true);
  });

  it('enviar manda la línea al programa, la deja en la consola y vacía el campo', async () => {
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: LEE });
    practica.ejecutar();
    await esperar();
    const campo = panel.querySelector('#practica-entrada-texto');
    campo.value = '42';
    fila().dispatchEvent(new Event('submit', { cancelable: true }));
    await esperar();
    expect(entrada.enviar).toHaveBeenCalledWith('42');
    expect(consola()).toBe('42\n');
    expect(campo.value).toBe('');
  });

  it('«Fin de entrada» cierra la entrada del programa', async () => {
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: LEE });
    practica.ejecutar();
    await esperar();
    boton('practica.finEntrada').click();
    await esperar();
    expect(entrada.cerrar).toHaveBeenCalled();
  });

  it('la salida en vivo va a la consola y el resultado final no la repite', async () => {
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: LEE });
    const corriendo = practica.ejecutar();
    await esperar();
    ejecutor.mock.calls[0][0].alSalida({ stream: 'stdout', text: 'nombre? ' });
    expect(consola()).toBe('nombre? ');
    pendientes[0]({ ok: true, value: { exito: true, salida: 'nombre? ', error: '', detalle: 'Se pasó de tiempo', enVivo: true } });
    await corriendo;
    expect(consola()).toBe('nombre? \nSe pasó de tiempo');
    expect(estado()).toBe('Terminó correctamente.');
  });

  it('una ejecución detenida ya no escribe en la consola', async () => {
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: LEE });
    practica.ejecutar();
    await esperar();
    const { alSalida } = ejecutor.mock.calls[0][0];
    await practica.detener();
    alSalida({ stream: 'stdout', text: 'tarde' });
    expect(consola()).toBe('');
  });

  it('un programa con crates dice cuáles usa', async () => {
    await practica.abrir({ id: 'a', titulo: 'Uno', codigo: LEE, dependencias: [{ name: 'rand', version: '0.10' }] });
    const aviso = panel.querySelector('.practica-crates');
    expect(aviso.classList.contains('hidden')).toBe(false);
    expect(aviso.textContent).toContain('rand 0.10');
    practica.ejecutar();
    await esperar();
    expect(ejecutor.mock.calls[0][0].dependencias).toEqual([{ name: 'rand', version: '0.10' }]);
  });
});

// ─── Código que propone la IA (REQ-29) ───

describe('código de la IA', () => {
  beforeEach(() => {
    new Function('window', readFileSync(resolve(process.cwd(), 'src/practica/riesgos.js'), 'utf8'))(window);
  });

  const conConfirmacion = () => {
    const confirmar = vi.fn(async () => eleccion);
    practica = create({ panel, crearEditor, ejecutar: (p) => ejecutor(p), detener: vi.fn(async () => {}), donde: () => donde, confirmar, t });
    return confirmar;
  };

  it('lo marca como propuesto por la IA y no lo guarda en el progreso (REQ-29)', async () => {
    const guardarCodigo = vi.fn();
    practica = create({ panel, crearEditor, ejecutar: (p) => ejecutor(p), detener: vi.fn(async () => {}), donde: () => donde, confirmar: async () => 'ok', guardarCodigo, codigoGuardado: () => 'viejo', t });
    await practica.abrir({ id: 'ia-1', titulo: 'Primos', codigo: 'fn main() {}', origen: 'ia' });
    expect(panel.querySelector('.practica-aviso-ia').classList.contains('hidden')).toBe(false);
    expect(doc).toBe('fn main() {}');
    doc = 'fn main() { /* mío */ }';
    await practica.abrir({ id: 'ejercicio', titulo: 'Otro', codigo: 'X' });
    expect(panel.querySelector('.practica-aviso-ia').classList.contains('hidden')).toBe(true);
    expect(guardarCodigo).not.toHaveBeenCalledWith('ia-1', expect.anything());
  });

  it('hayCambios distingue lo que escribió el alumno de lo que puso la IA', async () => {
    await practica.abrir({ id: 'ia-1', titulo: 'Primos', codigo: 'A', origen: 'ia' });
    expect(practica.hayCambios()).toBe(false);
    doc = 'A + cambios del alumno';
    expect(practica.hayCambios()).toBe(true);
  });

  it('un programa corriente se ejecuta sin preguntar', async () => {
    const confirmar = conConfirmacion();
    await practica.abrir({ id: 'ia-1', titulo: 'Primos', codigo: 'fn main() { println!("2"); }', origen: 'ia' });
    boton('practica.ejecutar').click();
    await esperar();
    expect(confirmar).not.toHaveBeenCalled();
    expect(ejecutor).toHaveBeenCalledTimes(1);
  });

  it('si toca archivos o procesos pide confirmación y no ejecuta si el alumno cancela', async () => {
    eleccion = 'cancel';
    const confirmar = conConfirmacion();
    await practica.abrir({ id: 'ia-1', titulo: 'Borra', codigo: 'use std::fs;\nfn main() { fs::remove_file("x").ok(); std::process::Command::new("ls"); }', origen: 'ia' });
    boton('practica.ejecutar').click();
    await esperar();
    expect(confirmar).toHaveBeenCalledTimes(1);
    expect(confirmar.mock.calls[0][0].text).toContain('practica.riesgo.archivos');
    expect(confirmar.mock.calls[0][0].text).toContain('practica.riesgo.procesos');
    expect(ejecutor).not.toHaveBeenCalled();
  });

  it('si el alumno acepta, ejecuta y no vuelve a preguntar por ese código', async () => {
    eleccion = 'ok';
    const confirmar = conConfirmacion();
    await practica.abrir({ id: 'ia-1', titulo: 'Archivos', codigo: 'use std::fs;\nfn main() { let _ = fs::read_to_string("x"); }', origen: 'ia' });
    boton('practica.ejecutar').click();
    await esperar();
    boton('practica.ejecutar').click();
    await esperar();
    expect(confirmar).toHaveBeenCalledTimes(1);
    expect(ejecutor).toHaveBeenCalledTimes(2);
  });

  it('el código del curso con los mismos usos no pregunta: solo el de la IA', async () => {
    const confirmar = conConfirmacion();
    await practica.abrir({ id: 'ej', titulo: 'Archivos del curso', codigo: 'use std::fs;\nfn main() { let _ = fs::read_to_string("x"); }' });
    boton('practica.ejecutar').click();
    await esperar();
    expect(confirmar).not.toHaveBeenCalled();
    expect(ejecutor).toHaveBeenCalledTimes(1);
  });
});
