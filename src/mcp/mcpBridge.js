// =============================================================================
// dbv-rust-course — Herramientas MCP en la ventana (REQ-29)
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// El servidor MCP de la app (Rust, `mcp.rs`) le pasa a la ventana lo que el agente de IA pide por el evento
// `mcp-request {id, tool, args}`; este módulo lo hace sobre el visor, el editor y el progreso y contesta con el comando
// `mcp_reply`. Rust ya validó la herramienta y los argumentos (identificadores, texto y código con tope), pero aquí se
// vuelve a comprobar que lo pedido existe: un identificador válido no es un capítulo real.
//
// Reglas (REQ-29):
//   · Nada de aquí ejecuta código: mostrar o preparar un programa solo lo deja en el editor. Ejecuta el alumno.
//   · El código del alumno no se pisa sin preguntarle (`practica.hayCambios`).
//   · Las peticiones se atienden de una en una: dos diálogos a la vez no tienen sentido.
//   · Todo lo que se devuelve al agente va acotado (salida del programa, extractos).
//
// IIFE y script clásico (NATIVE_DESKTOP_APPS.md §3). Expone `window.DBVMcp`.
//
// @spec REQ-29, REQ-37, REQ-43

(function () {
  'use strict';

  const MAX_SALIDA = 6000;
  const MAX_CODIGO = 20000;

  const final = (texto, max) => (texto.length > max ? `…${texto.slice(texto.length - max)}` : texto);
  const inicio = (texto, max) => (texto.length > max ? `${texto.slice(0, max)}…` : texto);

  /**
   * @param {object} o
   * @param {{capitulos: Function, capituloAbierto: Function, abrir: Function, buscarEnCurso: Function, bloquePorId: Function, buscarGlosario: Function}} o.visor
   * @param {{estado: Function, hayCambios: Function, abrir: Function, mostrar: Function, enfocarEjecutar?: Function}} o.practica
   * @param {{instantanea: Function}} o.progreso
   * @param {() => ({modo: Function, actuar: Function}|null)} [o.personajes]  el Profesor Rust y Baby Rust (REQ-43)
   * @param {{guardar: Function}} [o.ejerciciosIA]  lista propia de los ejercicios que propone la IA (REQ-37)
   * @param {(opciones: object) => Promise<string>} o.confirmar  diálogo con botones (resuelve con la `key` elegida)
   * @param {(id: string) => void} o.mostrarPanel  hace visible un panel (`indice`, `contenido`, `practica`)
   * @param {(texto: string) => void} o.aviso
   * @param {(clave: string, vars?: object) => string} o.t
   */
  function create(o) {
    let contador = 0;
    const ids = () => o.visor.capitulos().map((c) => c.id);

    /** Pide permiso al alumno antes de sustituir lo que tiene en el editor (si `hay` cambios que se perderían). */
    async function permitirSustituir(hay, titulo) {
      if (!hay) return true;
      const eleccion = await o.confirmar({
        title: o.t('mcp.sustituirTitulo'),
        text: o.t('mcp.sustituirTexto', { titulo }),
        choices: [
          { key: 'cancel', label: o.t('mcp.conservar') },
          { key: 'ok', label: o.t('mcp.sustituir'), tone: 'danger' },
        ],
      });
      return eleccion === 'ok';
    }

    async function mostrarCodigo(titulo, codigo, preparar) {
      let resultado;
      if (await permitirSustituir(o.practica.hayCambios(), titulo)) {
        contador += 1;
        await o.practica.abrir({ id: `ia-${contador}-${Date.now().toString(36)}`, titulo, codigo, origen: 'ia' });
        o.mostrarPanel('practica');
        if (preparar) o.practica.enfocarEjecutar?.();
        o.aviso(o.t('mcp.codigoRecibido', { titulo }));
        resultado = { mostrado: true, ejecutado: false, nota: 'El programa está en el editor del alumno. NO se ha ejecutado: solo el alumno pulsa «Ejecutar» después de revisarlo.' };
      } else resultado = { mostrado: false, motivo: 'El alumno prefirió conservar su código actual.' };
      return resultado;
    }

    async function abrirCapitulo(id) {
      const abierto = ids().includes(id) ? await o.visor.abrir(id) : false;
      if (abierto) o.mostrarPanel('contenido');
      return abierto;
    }

    /** Cada herramienta de interfaz: recibe los argumentos ya validados por Rust y devuelve algo serializable. */
    const herramientas = {
      async listar_capitulos() {
        const { visitados } = o.progreso.instantanea();
        return { capitulos: o.visor.capitulos().map((c) => ({ ...c, visitado: visitados.includes(c.id) })) };
      },

      async buscar_en_curso({ consulta }) {
        return { resultados: await o.visor.buscarEnCurso(consulta) };
      },

      async abrir_capitulo({ id }) {
        const abierto = await abrirCapitulo(id);
        return abierto ? { abierto: true, id } : { abierto: false, motivo: 'No existe ese capítulo.', capitulos_validos: ids() };
      },

      async abrir_glosario({ termino }) {
        o.mostrarPanel('indice');
        return { resultados: (await o.visor.buscarGlosario(termino)).slice(0, 8) };
      },

      async abrir_ejercicio({ id }) {
        const hallado = await o.visor.bloquePorId(id, 'ejercicio');
        let resultado = { abierto: false, motivo: 'No existe ese ejercicio.' };
        const { bloque } = hallado ?? {};
        // El código propio de un ejercicio se guarda solo; el que propuso la IA no, y se perdería sin avisar.
        if (hallado && (await permitirSustituir(o.practica.cambiosSinGuardar?.(), bloque.titulo || bloque.id)) && (await abrirCapitulo(hallado.capitulo.id))) {
          await o.practica.abrir({ id: bloque.id, titulo: bloque.titulo || bloque.enunciado, codigo: bloque.inicial, tests: bloque.tests });
          o.mostrarPanel('practica');
          resultado = { abierto: true, capitulo: hallado.capitulo.id, titulo: bloque.titulo };
        }
        return resultado;
      },

      async abrir_reto({ id }) {
        const hallado = await o.visor.bloquePorId(id, 'reto');
        let resultado = { abierto: false, motivo: 'No existe ese reto.' };
        if (hallado && (await abrirCapitulo(hallado.capitulo.id))) {
          const tarjeta = [...document.querySelectorAll('[data-id]')].find((n) => n.dataset.id === id);
          tarjeta?.scrollIntoView?.({ block: 'center' });
          resultado = { abierto: true, capitulo: hallado.capitulo.id };
        }
        return resultado;
      },

      /**
       * Rust ya comprobó que la solución y el código inicial compilan con los tests (si no, esta petición no llega).
       * Se abre con el código inicial; los tests corren solo cuando el alumno pulsa «Ejecutar». @spec REQ-37
       */
      async proponer_ejercicio({ titulo, enunciado, inicial, solucion, tests }) {
        let resultado = { abierto: false, motivo: 'El alumno prefirió conservar su código actual.' };
        if (await permitirSustituir(o.practica.hayCambios(), titulo)) {
          const id = o.ejerciciosIA?.guardar({ titulo, enunciado, inicial, solucion, tests }) ?? `ia-ej-${Date.now().toString(36)}`;
          await o.practica.abrir({ id, titulo, codigo: inicial, tests, solucion, enunciado, origen: 'ia' });
          o.mostrarPanel('practica');
          o.aviso(o.t('mcp.ejercicioRecibido', { titulo }));
          resultado = { abierto: true, id, ejecutado: false, nota: 'Compila con sus tests (comprobado sin ejecutar). Está en el editor del alumno marcado «propuesto por la IA»; los tests solo corren cuando el alumno pulsa «Ejecutar». No cuenta en el progreso del curso.' };
        }
        return resultado;
      },
      /** Quiénes son los personajes y qué pueden hacer (REQ-43). */
      async conocer_personajes() {
        const p = o.personajes?.();
        return {
          visibles: p ? p.modo() !== 'ocultos' : false,
          modo: p?.modo() ?? 'no disponible',
          personajes: {
            rust: { nombre: 'Profesor Rust', quien: 'rust', personalidad: 'Robot viejo y oxidado, el profesor del curso. Sabio, exigente y JUSTO: nunca humilla al alumno; cuando falla, le anima y le dice dónde mirar. Humor seco, se queja de que le crujen las tuercas y tiene cariño de padre.', animaciones: window.DBVPersonajes?.CLIPS.rust ?? [] },
            baby: { nombre: 'Baby Rust', quien: 'baby', personalidad: 'Hijo pequeño del Profesor Rust y logo de la app. Pícaro y un poco malvado: se ríe de los fallos del alumno («¡jajaja! ¿cómo va a ser esa la respuesta?»), presume de programar Rust mejor que él (y que su padre) y le pica, siempre en broma y sin insultos de verdad. Cuando el alumno acierta, se lo reconoce a regañadientes.', animaciones: window.DBVPersonajes?.CLIPS.baby ?? [] },
          },
          reaccionan_solos_a: window.DBVGuion?.EVENTOS ?? [],
          nota: 'Ya reaccionan solos a lo que hace el alumno (aciertos, fallos, errores del compilador…). Usa `animar_personaje` con mesura, para acompañar una explicación, no en cada mensaje.',
        };
      },
      /** Una animación y, si se quiere, una frase en el bocadillo (REQ-43). */
      async animar_personaje({ quien, animacion, frase }) {
        const p = o.personajes?.();
        return p ? p.actuar(quien, animacion, frase ?? '') : { hecho: false, motivo: 'Los personajes no están disponibles.' };
      },
      mostrar_en_editor: ({ titulo, codigo }) => mostrarCodigo(titulo, codigo, false),
      preparar_ejecucion: ({ titulo, codigo }) => mostrarCodigo(titulo, codigo, true),

      async estado_editor() {
        const e = o.practica.estado();
        return e
          ? { abierto: true, titulo: e.titulo, es_ejercicio: e.tests, codigo: inicio(e.codigo, MAX_CODIGO), salida_ultima_ejecucion: final(e.consola, MAX_SALIDA) }
          : { abierto: false, nota: 'El alumno no tiene ningún código abierto en el editor.' };
      },

      async capitulo_abierto() {
        return o.visor.capituloAbierto() ?? { abierto: false, nota: 'El alumno está en la portada.' };
      },

      async mi_progreso() {
        const { visitados, resueltos } = o.progreso.instantanea();
        const capitulos = o.visor.capitulos();
        return {
          capitulos_visitados: capitulos.filter((c) => visitados.includes(c.id)).map((c) => c.id),
          capitulos_sin_visitar: capitulos.filter((c) => !visitados.includes(c.id)).map((c) => c.id),
          retos_y_ejercicios_resueltos: resueltos,
        };
      },
    };

    /** Atiende una petición: devuelve lo que se manda de vuelta a Rust. */
    async function atender(tool, args) {
      let respuesta;
      const herramienta = Object.hasOwn(herramientas, tool) ? herramientas[tool] : null;
      if (!herramienta) respuesta = { error: `herramienta no disponible en la ventana: ${tool}` };
      else {
        try {
          respuesta = await herramienta(args ?? {});
        } catch (error) {
          respuesta = { error: String(error?.message ?? error) };
        }
      }
      return respuesta;
    }

    let cola = Promise.resolve();

    /** Conecta con los eventos de Rust. @param {{escuchar: Function, responder: Function}} canal */
    function conectar(canal) {
      canal.escuchar('mcp-request', ({ payload }) => {
        const { id, tool, args } = payload ?? {};
        // De una en una: si un diálogo está abierto, la siguiente petición espera a que el alumno decida.
        cola = cola.then(async () => canal.responder(id, await atender(tool, args))).catch((error) => console.error('[mcp]', error));
      });
    }

    return { atender, conectar };
  }

  window.DBVMcp = { create };
})();
