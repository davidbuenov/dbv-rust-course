// =============================================================================
// dbv-rust-course — Tests de lo que pasa mientras trabaja la IA
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Traído de dbv-unreal-ai 0.10.0: escribir a la IA mientras trabaja (RF-15), qué está haciendo (RF-16), un agente que
// sigue tras cerrar el turno o escribe un fallo como respuesta (RF-17) y el modelo que usa de verdad (RF-18).
// No es canónico: prueba el `aiApp.js` del starter, que cada app adapta.
//
// @spec RF-15, RF-16, RF-17, RF-18

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createActivityLog } from '../../src/ai/activityLog.js';
import { agentFailure } from '../../src/ai/agentFailure.js';
import { agentModelLabel, findAgentModel, isModelRefused, rememberAcceptedModels, sessionModel } from '../../src/ai/agentModels.js';
import { runAgent } from '../../src/ai/agentLoop.js';
import { createAiApp } from '../../src/ai/aiApp.js';
import { createConnectWizard } from '../../src/ai/connectWizard.js';
import { registerTranslations } from '../../src/ai/i18nBridge.js';
import { AI_TRANSLATIONS } from '../../src/ai/translations.js';

registerTranslations(AI_TRANSLATIONS);

beforeEach(() => {
  window.DBV_I18N.setLang('es');
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
  document.body.innerHTML = '<div id="panel"></div><div id="connect"></div>';
});
afterEach(() => vi.useRealTimers());

const $ = (selector) => document.querySelector(`#panel ${selector}`);
const queued = () => [...document.querySelectorAll('#panel .ai-queue__text')].map((n) => n.textContent);
const users = () => [...document.querySelectorAll('#panel .ai-msg--user')].map((n) => n.textContent);
const lines = () => [...document.querySelectorAll('.ai-act__summary')].map((n) => n.textContent);
const panelText = () => document.getElementById('panel').textContent;
const button = (text) => [...document.querySelectorAll('#panel button')].find((b) => b.textContent === text);
/** Escribe y pulsa «Enviar», como la persona. */
function type(text) {
  $('.ai-panel__input').value = text;
  $('.ai-panel__composer-actions .button--primary').click();
}

/** Lo que el starter pide al host, sin documento abierto. */
const host = (extra = {}) => ({
  elements: { panel: document.getElementById('panel'), connectBody: document.getElementById('connect') },
  renderMarkdown: (el, text) => { el.textContent = text; },
  toast: vi.fn(),
  confirm: vi.fn(async () => 'send'),
  showPanel: vi.fn(),
  getFolderName: () => 'Demo',
  getActive: () => null,
  getOutline: () => [],
  isOpenDocument: () => false,
  isDirty: () => false,
  ...extra,
});

const antigravity = (model = 'antigravity') => ({ id: 'a', name: 'Antigravity', provider: 'agent', baseUrl: 'acp:antigravity', model, reasoningEffort: 'high' });

/**
 * Una app con un agente cuyos turnos acaban cuando lo dice el test (o al cancelar).
 * `steering`: admite mensajes a mitad de turno; `configOptions`/`setModel`: lo que anuncia y si acepta el modelo.
 */
async function appWithAgent({ steering = false, steerOutcome = 'injected', model, configOptions, setModel, hostExtra } = {}) {
  const prompts = [];
  const steers = [];
  const responses = [];
  const turns = [];
  let emit = null;
  const backend = {
    on: vi.fn(async (event, fn) => {
      if (event === 'acp-message') emit = fn;
      return () => {};
    }),
    aiProviders: vi.fn(async () => ({ ok: true, value: [] })),
    aiProjectStateLoad: vi.fn(async () => ({ ok: true, value: { version: 1, conversations: [{ id: 'c', title: 'C', createdAt: 1, entries: [] }], activeId: 'c', consents: ['acp:antigravity'] } })),
    aiProjectStateSave: vi.fn(async () => ({ ok: true })),
    aiListFiles: vi.fn(async () => ({ ok: true, value: [] })),
    acpStop: vi.fn(async () => ({ ok: true })),
    acpStart: vi.fn(async () => ({ ok: true })),
    acpSnapshot: vi.fn(async () => ({ ok: true, value: 0 })),
    acpChanges: vi.fn(async () => ({ ok: true, value: [] })),
    acpRespond: vi.fn(async (_id, result) => responses.push(result)),
    acpNotify: vi.fn(async (method) => method === 'session/cancel' && turns.at(-1)('cancelled')),
    acpRequest: vi.fn(async (method, params) => {
      let value = {};
      if (method === 'initialize') value = steering ? { _meta: { steering: { supported: true } } } : {};
      if (method === 'session/new') value = { sessionId: 's', ...(configOptions ? { configOptions: configOptions() } : {}) };
      if (method === 'session/set_config_option' && params.configId === 'model' && setModel) return setModel(params.value);
      if (method === '_session/steering') {
        steers.push(params);
        value = { outcome: steerOutcome };
      }
      if (method === 'session/prompt') {
        prompts.push(params.prompt.map((block) => block.text).join('\n'));
        value = { stopReason: await new Promise((resolve) => turns.push(resolve)) };
      }
      return { ok: true, value };
    }),
  };
  const app = createAiApp({ backend, host: host(hostExtra), initialFile: { showAi: true, active: 'a', connections: [antigravity(model)] } });
  await app.onRootChanged('D:/Demo');
  const update = (body) => emit({ kind: 'notification', method: 'session/update', params: { sessionId: 's', update: body } });
  return {
    app, backend, prompts, steers, responses,
    emit: (m) => emit(m),
    end: (reason = 'end_turn') => turns.at(-1)(reason),
    say: (text) => update({ sessionUpdate: 'agent_message_chunk', content: { type: 'text', text } }),
    tool: (id, title = 'view_file') => update({ sessionUpdate: 'tool_call', toolCallId: id, title, kind: 'read' }),
    permission: (id) => emit({ kind: 'request', id, method: 'session/request_permission', params: { sessionId: 's', toolCall: { toolCallId: 't', title: 'x' }, options: [{ optionId: 'yes', kind: 'allow_once', name: 'Sí' }, { optionId: 'no', kind: 'reject_once', name: 'No' }] } }),
  };
}

/** Con un turno ya en marcha. */
async function working(options) {
  const ctx = await appWithAgent(options);
  ctx.done = ctx.app.ask('Resume el documento');
  await vi.waitFor(() => expect(ctx.prompts).toHaveLength(1));
  return ctx;
}

describe('escribir a un agente mientras trabaja (RF-15)', () => {
  it('sin mensajes a mitad de turno (Antigravity): queda en cola y se envía al acabar, dentro de la misma espera', async () => {
    const ctx = await working();
    type('Se me olvidaba: en inglés');
    type('y más corto');
    await vi.waitFor(() => expect(queued()).toEqual(['Se me olvidaba: en inglés', 'y más corto']));
    expect($('.ai-panel__input').value).toBe('');
    expect(ctx.prompts).toHaveLength(1);
    ctx.end();
    await vi.waitFor(() => expect(ctx.prompts).toHaveLength(2));
    expect(ctx.prompts[1]).toContain('Se me olvidaba: en inglés\n\ny más corto');
    expect(queued()).toEqual([]);
    expect(ctx.app.isBusy()).toBe(true);
    ctx.end();
    await ctx.done;
    expect(ctx.app.isBusy()).toBe(false);
  });

  it('«Enviar ahora» interrumpe el turno y envía el mensaje; «×» lo quita', async () => {
    const ctx = await working();
    type('Esto no');
    type('Para, es el otro documento');
    await vi.waitFor(() => expect(document.querySelectorAll('#panel .ai-queue__now')).toHaveLength(2));
    $('.ai-queue__item .ai-chip__remove').click();
    expect(queued()).toEqual(['Para, es el otro documento']);
    $('.ai-queue__now').click();
    await vi.waitFor(() => expect(ctx.prompts).toHaveLength(2));
    expect(ctx.prompts[1]).toContain('Para, es el otro documento');
    expect(ctx.prompts[1]).not.toContain('Esto no');
    expect(panelText()).toContain('Interrumpido para leer tu mensaje');
    ctx.end();
    await ctx.done;
  });

  it('«Detener» no envía la cola: el texto vuelve al cuadro', async () => {
    const ctx = await working();
    type('Otra cosa');
    await vi.waitFor(() => expect(document.querySelector('#panel .ai-queue__now')).not.toBeNull());
    button('Detener').click();
    await ctx.done;
    expect(ctx.prompts).toHaveLength(1);
    expect($('.ai-panel__input').value).toBe('Otra cosa');
    expect(queued()).toEqual([]);
  });

  it('con una pregunta abierta, lo escrito es la respuesta: se cierra la pregunta y se envía', async () => {
    const ctx = await working();
    ctx.emit({ kind: 'request', id: 7, method: 'session/request_permission', params: { sessionId: 's', toolCall: { toolCallId: 'interaction_1', title: '¿Qué tono?' }, options: [{ optionId: '1', kind: 'allow_once', name: 'Formal' }, { optionId: '2', kind: 'allow_once', name: 'Cercano' }] } });
    await vi.waitFor(() => expect($('.ai-permission')).not.toBeNull());
    expect($('.ai-permission strong').textContent).toBe('El agente te pregunta');
    expect([...document.querySelectorAll('#panel .ai-permission button')].map((b) => b.textContent)).toEqual(['Formal', 'Cercano']);
    type('Neutro, sin tutear');
    await vi.waitFor(() => expect(ctx.prompts).toHaveLength(2));
    expect(ctx.responses).toEqual([{ outcome: { outcome: 'cancelled' } }]);
    expect(ctx.prompts[1]).toContain('My answer to your question "¿Qué tono?": Neutro, sin tutear');
    expect(users().at(-1)).toBe('Neutro, sin tutear');
    ctx.end();
    await ctx.done;
  });

  it('con mensajes a mitad de turno (Claude Code, Codex) le llega ya, sin cortar ni abrir otro turno', async () => {
    const ctx = await working({ steering: true });
    type('Que sea en inglés');
    await vi.waitFor(() => expect(users()).toEqual(['Resume el documento', 'Que sea en inglés']));
    expect(ctx.steers).toHaveLength(1);
    expect(ctx.steers[0]).toMatchObject({ sessionId: 's', _meta: { steering: { idleBehavior: 'promptRequired' } } });
    expect(ctx.steers[0].prompt[0].text).toContain('Que sea en inglés');
    expect(queued()).toEqual([]);
    ctx.end();
    await ctx.done;
    expect(ctx.prompts).toHaveLength(1);
  });

  it('si el agente no pudo recibirlo a mitad de turno, no se pierde: va en el siguiente', async () => {
    const ctx = await working({ steering: true, steerOutcome: 'promptRequired' });
    type('Que sea en inglés');
    await vi.waitFor(() => expect(document.querySelector('#panel .ai-queue__now')).not.toBeNull());
    ctx.end();
    await vi.waitFor(() => expect(ctx.prompts).toHaveLength(2));
    ctx.end();
    await ctx.done;
    expect(users()).toEqual(['Resume el documento', 'Que sea en inglés']);
  });

  it('la app puede parar el turno de un agente antes de empezar, sin perder el texto', async () => {
    const ctx = await appWithAgent({ hostExtra: { beforeAgentTurn: async () => false } });
    await ctx.app.ask('Reescribe la introducción');
    expect(ctx.prompts).toHaveLength(0);
    expect($('.ai-panel__input').value).toBe('Reescribe la introducción');
  });
});

describe('escribir al asistente integrado mientras trabaja (RF-15)', () => {
  const tool = { name: 'look', description: '', parameters: {}, run: async () => 'ok' };
  const call = { text: '', toolCalls: [{ id: '1', name: 'look', arguments: '{}' }] };

  it('lo lee antes del siguiente paso, después de los resultados de las herramientas', async () => {
    const inbox = [[{ role: 'user', content: 'en inglés' }]];
    const seen = [];
    const callModel = vi.fn(async ({ messages }) => {
      seen.push(messages.map((m) => m.role));
      return seen.length === 1 ? call : { text: 'hecho', toolCalls: [] };
    });
    const result = await runAgent({ callModel, tools: [tool], messages: [{ role: 'user', content: 'a' }], takeMessages: async () => inbox.shift() ?? [] });
    expect(seen).toEqual([['user'], ['user', 'assistant', 'tool', 'user']]);
    expect(result.outcome).toBe('done');
  });

  it('si llega mientras escribe la respuesta final, sigue en vez de acabar y con sus propios pasos', async () => {
    let calls = 0;
    const inbox = [[{ role: 'user', content: 'y otra cosa' }]];
    const callModel = vi.fn(async () => ({ text: `respuesta ${(calls += 1)}`, toolCalls: [] }));
    const result = await runAgent({ callModel, tools: [], messages: [{ role: 'user', content: 'a' }], maxSteps: 1, takeMessages: async () => inbox.shift() ?? [] });
    expect(result.messages.filter((m) => m.role === 'assistant').map((m) => m.content)).toEqual(['respuesta 1', 'respuesta 2']);
    expect(result.outcome).toBe('done');
  });

  it('cada llamada avisa al empezar y al acabar con el mismo id', async () => {
    const starts = [];
    const ends = [];
    const callModel = vi.fn(async ({ messages }) => (messages.length === 1 ? call : { text: 'hecho', toolCalls: [] }));
    await runAgent({ callModel, tools: [tool], messages: [{ role: 'user', content: 'a' }], onStepStart: (s) => starts.push(s.id), onStep: (s) => ends.push(s.id) });
    expect(starts).toHaveLength(1);
    expect(ends).toEqual(starts);
  });
});

describe('el asistente integrado en la app (RF-15, RF-16)', () => {
  /** Una app con un modelo local; cada respuesta del modelo la da el test con `reply`. */
  async function appWithModel() {
    let stream = null;
    const requests = [];
    const backend = {
      on: vi.fn(async (event, fn) => {
        if (event === 'ai-stream') stream = fn;
        return () => {};
      }),
      aiProviders: vi.fn(async () => ({ ok: true, value: [] })),
      aiProjectStateLoad: vi.fn(async () => ({ ok: true, value: { version: 1, conversations: [{ id: 'c', title: 'C', createdAt: 1, entries: [] }], activeId: 'c', consents: [] } })),
      aiProjectStateSave: vi.fn(async () => ({ ok: true })),
      aiListFiles: vi.fn(async () => ({ ok: true, value: ['a.md', 'b.md'] })),
      aiReadFile: vi.fn(async () => ({ ok: true, value: '# Hola\n' })),
      aiModelInfo: vi.fn(async () => ({ ok: false })),
      aiChat: vi.fn(async (requestId, _id, request) => {
        requests.push({ requestId, messages: request.messages });
        return { ok: true };
      }),
      aiCancel: vi.fn(),
    };
    const app = createAiApp({ backend, host: host(), initialFile: { showAi: true, active: 'o', connections: [{ id: 'o', name: 'Ollama', provider: 'ollama', model: 'qwen3:8b', supportsTools: true }] } });
    await app.onRootChanged('D:/Demo');
    let answered = 0;
    const reply = async (events) => {
      await vi.waitFor(() => expect(requests.length).toBeGreaterThan(answered));
      answered = requests.length;
      const { requestId } = requests.at(-1);
      for (const event of [...events, { type: 'done', stopReason: 'stop' }]) stream({ requestId, ...event });
    };
    return { app, requests, reply };
  }

  it('lee lo que se escribe antes de su siguiente paso, y las consultas van en una sola línea', async () => {
    const ctx = await appWithModel();
    const done = ctx.app.ask('Revisa a.md y b.md');
    await ctx.reply([{ type: 'toolCall', id: '1', name: 'read_file', arguments: '{"path":"a.md"}' }, { type: 'toolCall', id: '2', name: 'read_file', arguments: '{"path":"b.md"}' }]);
    await vi.waitFor(() => expect(lines()).toEqual(['✓Consultar documentos · 2']));
    await vi.waitFor(() => expect(ctx.requests).toHaveLength(2));
    // Mientras el modelo escribe su respuesta, la persona escribe: espera, sin «Enviar ahora» (no hay agente que cortar).
    type('Solo la ortografía');
    expect(queued()).toEqual(['Solo la ortografía']);
    expect($('.ai-queue__now')).toBeNull();
    // Iba a acabar, pero lo lee y sigue con una llamada más.
    await ctx.reply([{ type: 'text', text: 'Listo.' }]);
    await ctx.reply([{ type: 'text', text: 'Corregida.' }]);
    await done;
    expect(ctx.requests).toHaveLength(3);
    expect(ctx.requests.at(-1).messages.at(-1)).toMatchObject({ role: 'user' });
    expect(ctx.requests.at(-1).messages.at(-1).content).toContain('# Message\nSolo la ortografía');
    expect(users()).toEqual(['Revisa a.md y b.md', 'Solo la ortografía']);
    expect(queued()).toEqual([]);
    expect(document.querySelector('#panel .ai-status').textContent).toContain('La IA ha terminado');
  });
});

describe('actividad agrupada (RF-16)', () => {
  const log = () => createActivityLog({ append: (node) => document.getElementById('panel').append(node) });
  const call = (id, key, status, extra = {}) => ({ id, key, label: { edit: 'Editar', read: 'Leer', build: 'Compilar' }[key], kind: key === 'edit' ? 'modify' : key === 'read' ? 'read' : 'other', status, ...extra });

  it('una línea por acción, que se actualiza, con los fallos a la vista', () => {
    const activity = log();
    for (let i = 0; i < 13; i += 1) activity.update(call(`e${i}`, 'edit', 'ok'));
    for (let i = 0; i < 6; i += 1) activity.update(call(`r${i}`, 'read', 'error', { target: 'falta.md', error: 'no existe' }));
    activity.update(call('r9', 'read', 'ok'));
    expect(document.querySelectorAll('.ai-act')[1].querySelector('li').className).toContain('error');
    activity.update(call('b', 'build', 'running', { target: 'docs' }));
    expect(lines()).toEqual(['✓Editar · 13', '⚠Leer · 7 · fallaron 6 de 7', '●Compilar · docs']);
    expect(document.querySelectorAll('.ai-act')[1].textContent).toContain('falta.md — no existe');
    activity.update({ id: 'b', status: 'ok' });
    expect(lines()[2]).toBe('✓Compilar · docs');
    expect(activity.summary()).toEqual({ changes: [{ key: 'edit', label: 'Editar', count: 13 }], errors: 6 });
  });

  it('tras un texto empieza otro bloque, y lo que acaba tarde se apunta en el suyo', () => {
    const activity = log();
    activity.mark();
    activity.update(call('1', 'edit', 'running'));
    document.getElementById('panel').append(document.createElement('p'));
    activity.mark();
    activity.update(call('2', 'edit', 'ok'));
    activity.update({ id: '1', status: 'ok' });
    expect([...document.getElementById('panel').children].map((n) => n.tagName)).toEqual(['DIV', 'P', 'DIV']);
    expect(lines()).toEqual(['✓Editar', '✓Editar']);
  });

  it('cuenta el tiempo de lo que tarda y deja de contar al acabar el turno', () => {
    vi.useFakeTimers();
    const activity = log();
    activity.update(call('1', 'build', 'running'));
    vi.advanceTimersByTime(8000);
    expect(lines()[0]).toBe('●Compilar · 8 s');
    activity.finish();
    expect(vi.getTimerCount()).toBe(0);
    expect(lines()[0]).toBe('·Compilar');
  });

  it('lo denegado se dice y no pasa a fallo; lo que no preguntó va en el detalle', () => {
    const activity = log();
    activity.update(call('1', 'edit', 'denied'));
    activity.update({ id: '1', status: 'error' });
    activity.auto('read');
    activity.update(call('2', 'read', 'ok'));
    expect(lines()).toEqual(['✗Editar · no se ha ejecutado', '✓Leer']);
    expect(document.querySelectorAll('.ai-act__auto')[1].textContent).toContain('Sin pedirte permiso');
    expect(activity.summary()).toEqual({ changes: [], errors: 0 });
  });
});

describe('¿está trabajando? (RF-16)', () => {
  const status = () => document.querySelector('#panel .ai-status');

  it('lo dice siempre: pensando, qué hace, cuánto lleva callada y a qué hora acabó', async () => {
    vi.useFakeTimers();
    const ctx = await appWithAgent();
    expect(status().className).toContain('hidden');
    const done = ctx.app.ask('Hola');
    await vi.waitFor(() => expect(ctx.prompts).toHaveLength(1));
    expect(status().textContent).toContain('La IA está trabajando');
    await vi.advanceTimersByTimeAsync(75_000);
    expect(status().textContent).toMatch(/Pensando · 1 min 1\d s · sin señales desde hace 1 min 1\d s/);
    ctx.tool('t1');
    expect(status().textContent).toContain('view_file');
    expect(status().textContent).not.toContain('sin señales');
    expect(lines()).toEqual(['●view_file']);
    ctx.permission(5);
    await vi.advanceTimersByTimeAsync(10);
    expect(status().textContent).toContain('La IA espera tu respuesta');
    button('Detener').click();
    await done;
    expect(status().textContent).toContain('Detenida');
    expect(vi.getTimerCount()).toBeLessThanOrEqual(1);
  });

  it('si el turno acaba con un error del servicio no dice que ha terminado', async () => {
    vi.useFakeTimers();
    const ctx = await appWithAgent();
    for (const [text, expected] of [['Hecho', 'La IA ha terminado'], ['Request contains an invalid argument.', 'se ha parado por un error']]) {
      const before = ctx.prompts.length;
      const done = ctx.app.ask('x');
      await vi.waitFor(() => expect(ctx.prompts).toHaveLength(before + 1));
      ctx.say(text);
      ctx.end();
      await done;
      expect(status().textContent).toContain(expected);
    }
    await vi.advanceTimersByTimeAsync(5000);
    ctx.tool('t9');
    expect(status().textContent).toContain('La IA está trabajando');
  });

  it('el texto que sigue a un paso va en otra burbuja, después del paso', async () => {
    const ctx = await working();
    ctx.say('Leo el documento.');
    ctx.tool('t1');
    ctx.say('Ya está.');
    ctx.end();
    await ctx.done;
    const order = [...document.querySelectorAll('#panel .ai-msg--assistant:not(.hidden), #panel .ai-acts')].map((n) => (n.classList.contains('ai-acts') ? 'pasos' : n.textContent));
    expect(order).toEqual(['Leo el documento.', 'pasos', 'Ya está.']);
  });
});

describe('errores que el agente escribe como respuesta (RF-17)', () => {
  it('reconoce el error suelto y no una respuesta que hable de errores', () => {
    expect(agentFailure('Request contains an invalid argument.')).toBe('service');
    expect(agentFailure('Error: The stream was interrupted. Please continue the task.')).toBe('cut');
    expect(agentFailure('The model is overloaded.')).toBe('busy');
    for (const text of ['', 'He corregido el «Request contains an invalid argument».', `Internal error: ${'x'.repeat(400)}`]) expect(agentFailure(text)).toBeNull();
  });
});

describe('el agente sigue trabajando con el turno cerrado (RF-17)', () => {
  /** Un turno que Antigravity cierra con el error de su servicio. */
  async function failedTurn() {
    vi.useFakeTimers();
    const ctx = await appWithAgent();
    const done = ctx.app.ask('Capítulo 3');
    await vi.waitFor(() => expect(ctx.prompts).toHaveLength(1));
    ctx.say('Request contains an invalid argument.');
    ctx.end();
    await done;
    return ctx;
  }

  it('explica el error y «Continuar» sigue con la tarea', async () => {
    const ctx = await failedTurn();
    expect(ctx.app.isBusy()).toBe(false);
    expect(panelText()).toContain('El servicio del agente rechazó una petición suya');
    button('Continuar').click();
    await vi.waitFor(() => expect(ctx.prompts).toHaveLength(2));
    expect(ctx.prompts[1]).toContain('Continúa donde lo dejaste');
    expect(button('Continuar')).toBeUndefined();
  });

  it('si sigue por su cuenta, vuelve a estar ocupada, enseña lo que hace y lo que se escriba espera a que acabe', async () => {
    const ctx = await failedTurn();
    await vi.advanceTimersByTimeAsync(12_000);
    ctx.tool('t1');
    expect(ctx.app.isBusy()).toBe(true);
    expect(panelText()).toContain('El agente sigue trabajando');
    expect(button('Continuar')).toBeUndefined();
    expect(lines()).toEqual(['●view_file']);
    type('Y en inglés');
    await vi.advanceTimersByTimeAsync(3 * 60_000);
    ctx.say('Ya está el capítulo 3');
    await vi.advanceTimersByTimeAsync(3 * 60_000);
    expect(ctx.prompts).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(2 * 60_000);
    expect(panelText()).toContain('Ya está el capítulo 3');
    expect(ctx.prompts).toHaveLength(2);
    expect(ctx.prompts[1]).toContain('Y en inglés');
  });

  it('se puede detener, y si no hace caso se cierra su proceso', async () => {
    const ctx = await failedTurn();
    ctx.tool('t1');
    await vi.advanceTimersByTimeAsync(100);
    button('Detener').click();
    await vi.advanceTimersByTimeAsync(100);
    expect(ctx.backend.acpNotify).toHaveBeenCalledWith('session/cancel', { sessionId: 's' });
    expect(ctx.app.isBusy()).toBe(false);
    ctx.backend.acpStop.mockClear();
    ctx.tool('t2');
    expect(ctx.backend.acpStop).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(5000);
    ctx.permission(9);
    await vi.advanceTimersByTimeAsync(100);
    expect(ctx.responses.at(-1)).toEqual({ outcome: { outcome: 'cancelled' } });
    expect(ctx.backend.acpStop).toHaveBeenCalledTimes(1);
    expect(panelText()).toContain('seguía trabajando después de detenerlo');
  });

  it('la cola de un turno que acaba bien no lo reabre', async () => {
    vi.useFakeTimers();
    const ctx = await appWithAgent();
    const done = ctx.app.ask('Hola');
    await vi.waitFor(() => expect(ctx.prompts).toHaveLength(1));
    ctx.say('Hecho');
    ctx.end();
    await done;
    ctx.say(' del todo');
    expect(ctx.app.isBusy()).toBe(false);
    expect(panelText()).not.toContain('sigue trabajando');
  });
});

// Lo que anuncia `agy_acp_server` (2026-12-13).
const OPTIONS = (current = 'gemini-4-neon') => [
  { id: 'model', category: 'model', currentValue: current, options: [{ value: 'gemini-4-neon', name: 'Gemini 4 Neon' }, { value: 'gemini-4-carbon', name: 'Gemini 4 Carbon' }] },
  { id: 'thinking_level', category: 'thought_level', currentValue: 'high', options: [{ value: 'high', name: 'High' }] },
];

describe('nombres y listas de modelos (RF-18)', () => {
  it('saca un nombre legible del id', () => {
    expect(['gemini-4-neon', 'gemini-3.8-flash', 'claude-opus-5-5', 'claude-haiku-4-5-20251001', 'gpt-6-luna', 'gpt-5.6-terra', 'qwen3:8b'].map(agentModelLabel)).toEqual(['Gemini 4 Neon', 'Gemini 3.8 Flash', 'Claude Opus 5.5', 'Claude Haiku 4.5 20251001', 'GPT-6-Luna', 'GPT-5.6-Terra', 'qwen3:8b']);
  });

  it('reconoce el esfuerzo al final del id sin confundir dos modelos que empiezan igual', () => {
    const models = [{ id: 'gemini-pro-orchestrator' }, { id: 'gemini-pro-orchestrator-neon' }];
    expect(findAgentModel(models, 'gemini-pro-orchestrator-neon').id).toBe('gemini-pro-orchestrator-neon');
    expect(findAgentModel(models, 'gemini-pro-orchestrator-high').id).toBe('gemini-pro-orchestrator');
    expect(findAgentModel(models, 'gemini-pro-orchestrator-argon')).toBeNull();
  });

  it('solo da por rechazado un modelo si el agente anunció los suyos con los mismos ids', () => {
    expect(isModelRefused('antigravity', 'claude-opus-5-5')).toBe(false);
    rememberAcceptedModels('antigravity', sessionModel(OPTIONS()).accepted);
    rememberAcceptedModels('claude', ['opus', 'sonnet']);
    expect(isModelRefused('antigravity', 'claude-opus-5-5')).toBe(true);
    expect(isModelRefused('antigravity', 'gemini-4-carbon-low')).toBe(false);
    expect(isModelRefused('claude', 'claude-opus-5-5')).toBe(false);
  });
});

describe('la conversación dice el modelo que se usa (RF-18)', () => {
  async function askWith(model) {
    const ctx = await appWithAgent({
      model,
      configOptions: OPTIONS,
      setModel: (value) => (OPTIONS()[0].options.some((o) => o.value === value) ? { ok: true, value: { configOptions: OPTIONS(value) } } : { ok: false, error: { kind: 'badRequest', message: 'not available' } }),
    });
    const header = () => [...document.querySelectorAll('#panel option')].map((o) => o.textContent).find((text) => text.startsWith('Antigravity'));
    const before = header();
    const done = ctx.app.ask('Hola');
    await vi.waitFor(() => expect(ctx.prompts).toHaveLength(1));
    ctx.end();
    await done;
    return { before, after: header(), notes: [...document.querySelectorAll('#panel .ai-note')].map((n) => n.textContent).join('\n'), backend: ctx.backend };
  }

  it('si el agente rechaza el modelo guardado, avisa y enseña el que está usando', async () => {
    const { before, after, notes } = await askWith('gemini-3.8-flash');
    expect(before).toBe('Antigravity · Gemini 3.8 Flash');
    expect(after).toBe('Antigravity · Gemini 4 Neon (High)');
    expect(notes).toContain('no acepta el modelo elegido, Gemini 3.8 Flash. Está usando Gemini 4 Neon (High)');
  });

  it('si lo acepta, enseña el elegido y no avisa', async () => {
    const { after, notes } = await askWith('gemini-4-carbon');
    expect(after).toBe('Antigravity · Gemini 4 Carbon');
    expect(notes).not.toContain('no acepta');
  });

  it('sin modelo elegido no pide ninguno y enseña el que usa el agente', async () => {
    const { before, after, notes, backend } = await askWith('antigravity');
    expect(before).toBe('Antigravity');
    expect(after).toBe('Antigravity · Gemini 4 Neon (High)');
    expect(notes).not.toContain('no acepta');
    expect(backend.acpRequest.mock.calls.some(([method, params]) => method === 'session/set_config_option' && params.configId === 'model')).toBe(false);
  });
});

describe('Ajustes no enseña un modelo que no está guardado (RF-18)', () => {
  async function settings(model, list) {
    document.body.innerHTML = '<div id="host"></div>';
    const root = document.getElementById('host');
    const backend = {
      aiDetect: async () => ({ ok: true, value: { servers: [], tools: [{ name: 'agy_acp_server', path: 'C:/a.exe' }, { name: 'node', path: 'C:/n.exe' }] } }),
      aiProviders: async () => ({ ok: true, value: [] }),
      aiConnections: async () => ({ ok: true, value: { connections: [antigravity(model)], active: 'a', showAi: true } }),
      aiListAgentModels: vi.fn(async () => ({ ok: true, value: list })),
      aiSetPreferences: vi.fn(),
      openExternalUrl: vi.fn(),
    };
    await createConnectWizard({ host: root, backend, onChanged: vi.fn(), onAgent: vi.fn(), notify: vi.fn() }).open();
    await vi.waitFor(() => expect(root.querySelector('.ai-agent-gear')).toBeTruthy());
    root.querySelector('.ai-agent-gear').click();
    await vi.waitFor(() => expect(root.querySelector('.ai-agent-settings select option')?.textContent).not.toBe('…'));
    const select = root.querySelector('.ai-agent-settings select');
    return { summary: root.querySelector('[data-agent-summary="antigravity"]').textContent, select, options: [...select.options] };
  }
  const LIST = [{ id: 'gemini-4-neon', label: 'Gemini 4 Neon' }, { id: 'claude-opus-5-5', label: 'Claude Opus 5.5' }];

  it('un modelo retirado sale como «ya no está disponible», no como el primero de la lista', async () => {
    const { summary, select } = await settings('gemini-3.8-flash', LIST);
    expect(summary).toBe('Gemini 3.8 Flash (ya no está disponible)');
    expect(select.selectedOptions[0].textContent).toBe('Gemini 3.8 Flash (ya no está disponible)');
    expect(select.value).toBe('gemini-3.8-flash');
  });

  it('los que el agente rechaza no se pueden elegir', async () => {
    rememberAcceptedModels('antigravity', ['gemini-4-neon']);
    const { options } = await settings('gemini-4-neon', LIST);
    expect(options.map((o) => [o.textContent, o.disabled])).toEqual([['Gemini 4 Neon', false], ['Claude Opus 5.5 (este agente no lo acepta)', true]]);
  });

  it('si la CLI no da su lista, no dice que el modelo guardado haya desaparecido', async () => {
    const { summary, select } = await settings('gemini-4-neon', []);
    expect(summary).toBe('Gemini 4 Neon High');
    expect(select.selectedOptions[0].textContent).toBe('Gemini 4 Neon');
  });
});
