// =============================================================================
// dbv-rust-course — Tarjetas de retos y ejercicios
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Pinta cada `reto` y `ejercicio` del manifiesto como una tarjeta que se puede resolver sin salir del capítulo.
// No hay nada bloqueante: se puede pedir pista, ver la respuesta o seguir leyendo sin resolver.
//   - ejercicio y reto «arreglar»: se abren en el editor, donde los tests deciden si está resuelto.
//   - predecir y señalar: se comprueban aquí contra la respuesta del manifiesto (que CI verifica con rustc).
//   - explicar: texto libre; el tutor puede opinar si la app lo ofrece.
//
// IIFE y script clásico (NATIVE_DESKTOP_APPS.md §3). Expone `window.DBVRetos`.
//
// @spec REQ-12, REQ-13, RNF-02

(function () {
  'use strict';

  const normalizar = (texto) => String(texto).replace(/\r\n/g, '\n').split('\n').map((l) => l.trimEnd()).join('\n').trim();

  /**
   * ¿Acierta la respuesta del alumno? `esperada` es la `respuesta` del manifiesto.
   * @spec REQ-13
   */
  function comprobar(esperada, dada) {
    let acierta = false;
    if (esperada && typeof esperada === 'object') {
      if ('compila' in esperada) acierta = dada === (esperada.compila ? 'compila' : 'no-compila');
      else if ('imprime' in esperada) acierta = normalizar(dada) === normalizar(esperada.imprime);
      else if ('linea' in esperada) acierta = Number(dada) === Number(esperada.linea);
    }
    return acierta;
  }

  /** Texto de la respuesta correcta, para quien decide verla. */
  function describir(esperada, t) {
    let texto = '';
    if ('compila' in esperada) texto = t(esperada.compila ? 'retos.respuesta.compila' : 'retos.respuesta.noCompila');
    else if ('imprime' in esperada) texto = esperada.imprime;
    else if ('linea' in esperada) texto = t('retos.respuesta.linea', { linea: esperada.linea });
    return t('retos.respuestaEs', { respuesta: texto });
  }

  /**
   * @param {object} o
   * @param {(clave: string, vars?: object) => string} o.t
   * @param {(codigo: {id: string, titulo: string, codigo: string, tests: string}) => void} o.abrirEjercicio
   * @param {(opciones: object) => Promise<string>} o.confirmar
   * @param {{resuelto: (id: string) => boolean, marcar: (id: string, dato?: object) => void, dato: (id: string) => any}} [o.progreso]
   * @param {() => string|null} [o.capitulo]  id del capítulo abierto: se guarda con el reto fallado (REQ-36)
   * @param {(bloque: object, texto: string) => void} [o.pedirTutor]  si existe, los retos «explicar» ofrecen pedir opinión
   */
  function create(o) {
    const el = (etiqueta, clase, texto) => {
      const nodo = document.createElement(etiqueta);
      if (clase) nodo.className = clase;
      if (texto !== undefined) nodo.textContent = texto;
      return nodo;
    };
    const boton = (clave, vars, clase) => {
      const b = el('button', clase ?? '', o.t(clave, vars));
      b.type = 'button';
      return b;
    };
    /** Texto con `código` entre comillas inversas: el código se pinta como tal (sin innerHTML). */
    const conCodigo = (nodo, texto) => {
      texto.split('`').forEach((trozo, i) => {
        if (trozo) nodo.append(i % 2 ? el('code', 'reto-enlinea', trozo) : document.createTextNode(trozo));
      });
      return nodo;
    };
    let contador = 0;
    const nuevoId = (base) => `${base}-${(contador += 1)}`;

    function codigoConLineas(texto) {
      const pre = el('pre', 'reto-codigo');
      pre.tabIndex = 0;
      pre.setAttribute('aria-label', o.t('retos.codigo'));
      const code = el('code');
      texto.replace(/\n$/, '').split('\n').forEach((linea, i, todas) => {
        const fila = el('span', 'linea');
        fila.append(el('span', 'num', String(i + 1).padStart(String(todas.length).length, ' ')), document.createTextNode(` ${linea}${i < todas.length - 1 ? '\n' : ''}`));
        code.append(fila);
      });
      pre.append(code);
      return pre;
    }

    function pistas(bloque, tarjeta) {
      const lista = bloque.pistas ?? [];
      let hechas = 0;
      const contenedor = el('div', 'reto-pistas');
      const lugar = el('ol');
      lugar.setAttribute('aria-live', 'polite');
      let b = null;
      if (lista.length) {
        b = boton('retos.pista', { n: 1, total: lista.length });
        b.addEventListener('click', () => {
          lugar.append(el('li', '', lista[hechas]));
          hechas += 1;
          if (hechas >= lista.length) b.disabled = true;
          else b.textContent = o.t('retos.pista', { n: hechas + 1, total: lista.length });
        });
        contenedor.append(b);
      }
      contenedor.append(lugar);
      tarjeta.append(contenedor);
      return b;
    }

    function estadoResuelto(tarjeta, id) {
      const marca = el('p', 'reto-estado');
      const poner = (si) => {
        const repasar = Boolean(o.progreso?.tocaRepasar?.(id)); // @spec REQ-36
        marca.textContent = o.t(repasar ? 'retos.repasar' : si ? 'retos.resuelto' : 'retos.pendiente');
        tarjeta.classList.toggle('resuelto', si && !repasar);
        tarjeta.classList.toggle('repasar', repasar);
      };
      poner(Boolean(o.progreso?.resuelto(id)));
      tarjeta.append(marca);
      tarjeta._poner = poner;
    }

    function conCodigoYSolucion(bloque, tarjeta) {
      const acciones = el('div', 'reto-acciones');
      const abrir = boton('retos.abrirEjercicio', undefined, 'btn-primario');
      abrir.addEventListener('click', () => o.abrirEjercicio({ id: bloque.id, titulo: bloque.titulo || bloque.enunciado, codigo: bloque.inicial, tests: bloque.tests, solucion: bloque.solucion ?? '' }));
      acciones.append(abrir);
      const ver = boton('retos.verSolucion');
      const solucion = el('div', 'reto-solucion');
      ver.addEventListener('click', async () => {
        const eleccion = await o.confirmar({
          title: o.t('retos.solucionTitulo'), text: o.t('retos.solucionTexto'),
          choices: [{ key: 'cancel', label: o.t('practica.cancelar') }, { key: 'ok', label: o.t('retos.verSolucion'), tone: 'primary' }],
        });
        if (eleccion === 'ok') {
          const pre = el('pre', 'reto-codigo');
          pre.tabIndex = 0;
          pre.append(el('code', '', bloque.solucion));
          solucion.replaceChildren(el('h4', '', o.t('retos.solucion')), pre);
          ver.disabled = true;
        }
      });
      acciones.append(ver);
      tarjeta.append(acciones);
      pistas(bloque, tarjeta);
      tarjeta.append(solucion);
    }

    function conRespuesta(bloque, tarjeta) {
      const id = nuevoId('reto');
      const campo = el('div', 'reto-campo');
      let leer;
      const lineas = (bloque.codigo || '').replace(/\n$/, '').split('\n').length;
      if (bloque.respuesta && 'compila' in bloque.respuesta) {
        const grupo = el('fieldset');
        grupo.append(el('legend', '', bloque.enunciado));
        for (const valor of ['compila', 'no-compila']) {
          const etiqueta = el('label');
          const radio = el('input');
          radio.type = 'radio';
          radio.name = id;
          radio.value = valor;
          etiqueta.append(radio, document.createTextNode(` ${o.t(valor === 'compila' ? 'retos.compila' : 'retos.noCompila')}`));
          grupo.append(etiqueta);
        }
        campo.append(grupo);
        leer = () => campo.querySelector('input:checked')?.value ?? '';
      } else {
        const etiqueta = el('label', '', o.t(bloque.respuesta && 'linea' in bloque.respuesta ? 'retos.numeroLinea' : 'retos.queImprime'));
        const entrada = el('input');
        entrada.id = `${id}-entrada`;
        etiqueta.htmlFor = entrada.id;
        if (bloque.respuesta && 'linea' in bloque.respuesta) { entrada.type = 'number'; entrada.min = '1'; entrada.max = String(lineas); } else entrada.type = 'text';
        campo.append(etiqueta, entrada);
        leer = () => entrada.value;
      }
      tarjeta.append(campo);
      const acciones = el('div', 'reto-acciones');
      const comprobarBtn = boton('retos.comprobar', undefined, 'btn-primario');
      const ver = boton('retos.verRespuesta');
      acciones.append(comprobarBtn, ver);
      const resultado = el('p', 'reto-resultado');
      resultado.setAttribute('role', 'status');
      const porque = el('p', 'reto-explicacion');
      const mostrarExplicacion = () => { if (bloque.explicacion) porque.textContent = bloque.explicacion; };
      comprobarBtn.addEventListener('click', () => {
        const bien = comprobar(bloque.respuesta, leer());
        resultado.textContent = o.t(bien ? 'retos.correcto' : 'retos.incorrecto');
        resultado.classList.toggle('ok', bien);
        let efecto = null;
        if (bien) { mostrarExplicacion(); o.progreso?.marcar(bloque.id); efecto = o.progreso?.acertar?.(bloque.id) ?? null; tarjeta._poner?.(true); } else o.progreso?.fallar?.(bloque.id, o.capitulo?.() ?? null);
        // Si con este acierto sale del repaso (REQ-36), es un hito: lo celebran los personajes.
        o.alEvento?.(bien ? (efecto === 'sale' ? 'hito' : 'reto-correcto') : 'reto-incorrecto');
      });
      ver.addEventListener('click', () => {
        resultado.textContent = describir(bloque.respuesta, o.t);
        mostrarExplicacion();
      });
      tarjeta.append(acciones);
      pistas(bloque, tarjeta);
      tarjeta.append(resultado, porque);
    }

    function explicar(bloque, tarjeta) {
      const id = nuevoId('explicar');
      const etiqueta = el('label', '', o.t('retos.tuRespuesta'));
      const area = el('textarea');
      area.id = id;
      area.rows = 5;
      etiqueta.htmlFor = id;
      area.value = o.progreso?.dato(bloque.id)?.texto ?? '';
      const acciones = el('div', 'reto-acciones');
      const guardar = boton('retos.guardar', undefined, 'btn-primario');
      const estado = el('p', 'reto-resultado');
      estado.setAttribute('role', 'status');
      guardar.addEventListener('click', () => {
        o.progreso?.marcar(bloque.id, { texto: area.value });
        estado.textContent = o.t('retos.guardada');
        tarjeta._poner?.(area.value.trim() !== '');
      });
      acciones.append(guardar);
      if (o.pedirTutor) {
        const tutor = boton('retos.pedirTutor');
        tutor.addEventListener('click', () => o.pedirTutor(bloque, area.value));
        acciones.append(tutor);
      }
      tarjeta.append(etiqueta, area, acciones, estado);
      pistas(bloque, tarjeta);
    }

    /** La tarjeta de un reto o un ejercicio. */
    function tarjeta(bloque) {
      const seccion = el('section', `bloque bloque-${bloque.tipo}`);
      seccion.dataset.id = bloque.id;
      const titulo = el('h3', '', bloque.tipo === 'ejercicio'
        ? `${o.t('visor.ejercicio')}: ${bloque.titulo}`
        : `${o.t('visor.reto')} · ${o.t(`visor.modalidad.${bloque.modalidad}`)}`);
      seccion.append(titulo);
      const esRespuesta = ['predecir', 'senalar'].includes(bloque.modalidad) && bloque.respuesta;
      // En predecir/compila el enunciado es la leyenda del grupo de opciones; en los demás, un párrafo.
      if (bloque.enunciado && !(esRespuesta && 'compila' in bloque.respuesta)) seccion.append(conCodigo(el('p'), bloque.enunciado));
      if (bloque.codigo) seccion.append(codigoConLineas(bloque.codigo));
      estadoResuelto(seccion, bloque.id);
      if (bloque.tipo === 'ejercicio' || (bloque.modalidad === 'arreglar' && bloque.tests)) conCodigoYSolucion(bloque, seccion);
      else if (esRespuesta) conRespuesta(bloque, seccion);
      else explicar(bloque, seccion);
      return seccion;
    }

    /** Marca un ejercicio como resuelto en su tarjeta (cuando pasan los tests en el editor). */
    function resuelto(id, raiz = document) {
      [...raiz.querySelectorAll('[data-id]')].filter((n) => n.dataset.id === id).forEach((n) => n._poner?.(true));
      o.progreso?.marcar(id);
    }

    return { tarjeta, resuelto };
  }

  window.DBVRetos = Object.freeze({ create, comprobar, describir });
})();
