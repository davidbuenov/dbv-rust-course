// =============================================================================
// dbv-rust-course — Visor de capítulos
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Pinta un capítulo construido por `scripts/curso/construir.mjs`: la teoría como SVG (sin texto, solo trazados)
// con su alternativa textual oculta para los lectores de pantalla, y los retos y ejercicios como tarjetas.
// Elige la variante (tema claro u oscuro, texto normal o ampliado) según el tema de la app y el ancho disponible.
//
// IIFE y script clásico, como el resto de la app (NATIVE_DESKTOP_APPS.md §3). Expone `window.DBVVisor`.
//
// @spec REQ-03, REQ-04, REQ-15, RNF-03

(function () {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  /** Por debajo de este ancho (px) la teoría se pide ya compilada para ancho estrecho y letra grande. */
  const ANCHO_NORMAL_PX = 640;
  /** Etiquetas de la alternativa textual que se conservan; todo lo demás se aplana a su texto. */
  const PERMITIDAS = new Set(['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'PRE', 'CODE', 'STRONG', 'EM', 'UL', 'OL', 'LI', 'BR', 'DIV', 'SPAN', 'BLOCKQUOTE', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD']);

  /** Nombre de la variante compilada que corresponde a un tema y a un ancho. */
  function varianteDe(oscuro, ancho) {
    return `${oscuro ? 'oscuro' : 'claro'}-${ancho > 0 && ancho < ANCHO_NORMAL_PX ? 'ampliada' : 'normal'}`;
  }

  /** Copia solo las etiquetas permitidas y ningún atributo (la alternativa viene de nuestra propia construcción). */
  function sanitizar(html) {
    const origen = new DOMParser().parseFromString(String(html), 'text/html').body;
    const destino = document.createDocumentFragment();
    const copiar = (nodo, padre) => {
      for (const hijo of nodo.childNodes) {
        if (hijo.nodeType === Node.TEXT_NODE) padre.append(document.createTextNode(hijo.textContent));
        else if (hijo.nodeType === Node.ELEMENT_NODE && PERMITIDAS.has(hijo.tagName)) {
          const copia = document.createElement(hijo.tagName.toLowerCase());
          copiar(hijo, copia);
          padre.append(copia);
        } else if (hijo.nodeType === Node.ELEMENT_NODE && !['SCRIPT', 'STYLE'].includes(hijo.tagName)) copiar(hijo, padre);
      }
    };
    copiar(origen, destino);
    return destino;
  }

  /** Elemento SVG a partir de su texto, o `null` si no es un SVG válido. */
  function leerSvg(texto) {
    const doc = new DOMParser().parseFromString(texto, 'image/svg+xml');
    let result = null;
    if (!doc.querySelector('parsererror') && doc.documentElement.namespaceURI === SVG_NS) {
      result = document.importNode(doc.documentElement, true);
    }
    return result;
  }

  /**
   * @param {object} o
   * @param {HTMLElement} o.indice  contenedor del menú de capítulos
   * @param {HTMLElement} o.articulo  contenedor del capítulo
   * @param {HTMLElement} o.anuncio  región `role="status"` para avisar de lo que se abre
   * @param {(ruta: string) => Promise<string>} o.leer  lee un fichero del contenido por su ruta relativa
   * @param {() => boolean} o.esOscuro  si el tema activo es oscuro
   * @param {() => string} o.idioma  idioma de la interfaz (si no hay contenido en él se usa `es`)
   * @param {(texto: string) => void} [o.alCopiar]  copia un código al portapapeles
   * @param {(codigo: {id: string, titulo: string, codigo: string}) => void} [o.alAbrirCodigo]  lo abre en el editor
   * @param {{visitar: Function, visitado: Function, resumen: Function}} [o.progreso]  progreso local (REQ-14)
   * @param {(clave: string, vars?: object) => string} o.t  traducción
   */
  function create(o) {
    const cache = new Map();
    let datos = { idiomas: {} };
    let idiomaContenido = 'es';
    let manifiesto = null;
    let variante = null;
    let observadores = [];

    const leerCacheado = (ruta) => {
      if (!cache.has(ruta)) cache.set(ruta, o.leer(ruta).catch((error) => { cache.delete(ruta); throw error; }));
      return cache.get(ruta);
    };

    const ancho = () => o.articulo.clientWidth || o.articulo.parentElement?.clientWidth || 0;

    function mensaje(clave, rol) {
      const p = document.createElement('p');
      p.className = 'visor-mensaje';
      p.setAttribute('role', rol);
      p.textContent = o.t(clave);
      o.articulo.replaceChildren(p);
    }

    function pintarIndice(actual) {
      const capitulos = datos.idiomas[idiomaContenido] ?? [];
      const lista = document.createElement('ul');
      for (const c of capitulos) {
        const item = document.createElement('li');
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.textContent = o.progreso?.visitado(c.id) ? `${c.titulo} (${o.t('visor.visitado')})` : c.titulo;
        boton.dataset.capitulo = c.id;
        if (c.id === actual) boton.setAttribute('aria-current', 'page');
        boton.addEventListener('click', () => abrir(c.id));
        item.append(boton);
        lista.append(item);
      }
      o.indice.replaceChildren(lista);
    }

    function tarjeta(bloque) {
      const seccion = document.createElement('section');
      seccion.className = `bloque bloque-${bloque.tipo}`;
      seccion.dataset.id = bloque.id;
      const titulo = document.createElement('h3');
      titulo.textContent = bloque.tipo === 'ejercicio'
        ? `${o.t('visor.ejercicio')}: ${bloque.titulo}`
        : `${o.t('visor.reto')} · ${o.t(`visor.modalidad.${bloque.modalidad}`)}`;
      seccion.append(titulo);
      if (bloque.enunciado) {
        const texto = document.createElement('p');
        texto.textContent = bloque.enunciado;
        seccion.append(texto);
      }
      const pronto = document.createElement('p');
      pronto.className = 'visor-pronto';
      pronto.textContent = o.t('visor.pronto');
      seccion.append(pronto);
      return seccion;
    }

    /** Copiar (siempre) y abrir en el editor (si es ejecutable) para cada bloque de código de la teoría. */
    function accionesDeCodigo(codigos) {
      const grupo = document.createElement('div');
      grupo.className = 'bloque-codigos';
      codigos.forEach((c, i) => {
        const vars = { n: i + 1, total: codigos.length };
        const boton = (clave, accion) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = o.t(clave, vars);
          b.dataset.codigo = c.id;
          b.addEventListener('click', accion);
          grupo.append(b);
        };
        boton('visor.copiar', () => o.alCopiar?.(c.codigo));
        if (c.ejecutable) boton('visor.abrirEditor', () => o.alAbrirCodigo?.({ id: c.id, titulo: manifiesto?.titulo ?? '', codigo: c.codigo }));
      });
      return grupo;
    }

    /**
     * Diagrama de memoria paso a paso (REQ-08): un SVG por paso, con su leyenda como texto visible y anunciado.
     * @spec REQ-08
     */
    function diagrama(bloque, svgs) {
      const seccion = document.createElement('section');
      seccion.className = 'bloque bloque-diagrama';
      seccion.dataset.id = bloque.id;
      seccion.setAttribute('role', 'group');
      const titulo = document.createElement('h3');
      titulo.id = `diagrama-${bloque.id}`;
      titulo.textContent = bloque.titulo;
      seccion.setAttribute('aria-labelledby', titulo.id);
      const dibujo = document.createElement('div');
      dibujo.className = 'bloque-svg';
      dibujo.setAttribute('aria-hidden', 'true'); // lo que se ve lo dice la leyenda
      const leyenda = document.createElement('p');
      leyenda.className = 'diagrama-leyenda';
      leyenda.setAttribute('aria-live', 'polite');
      const barra = document.createElement('div');
      barra.className = 'diagrama-barra';
      const boton = (clave) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = o.t(clave);
        return b;
      };
      const anterior = boton('visor.pasoAnterior');
      const siguiente = boton('visor.pasoSiguiente');
      const cuenta = document.createElement('span');
      cuenta.className = 'diagrama-cuenta';
      let paso = 0;
      const mostrar = (n) => {
        paso = Math.max(0, Math.min(bloque.pasos.length - 1, n));
        const svg = leerSvg(svgs.get(bloque.pasos[paso].pagina));
        dibujo.replaceChildren(...(svg ? [svg] : []));
        leyenda.textContent = bloque.pasos[paso].leyenda;
        cuenta.textContent = o.t('visor.pasoDe', { n: paso + 1, total: bloque.pasos.length });
        anterior.disabled = paso === 0;
        siguiente.disabled = paso === bloque.pasos.length - 1;
      };
      anterior.addEventListener('click', () => mostrar(paso - 1));
      siguiente.addEventListener('click', () => mostrar(paso + 1));
      barra.append(anterior, cuenta, siguiente);
      mostrar(0);
      seccion.append(titulo, dibujo, leyenda, barra);
      return seccion;
    }

    async function pintar() {
      const actual = manifiesto;
      const nombre = varianteDe(o.esOscuro(), ancho());
      const escala = nombre.split('-')[1];
      const carpeta = `curso/${actual.idioma}/${actual.id}`;
      // Cada página de teoría y cada paso de un diagrama es un SVG.
      const numeros = actual.bloques.flatMap((b) => (b.tipo === 'teoria' ? [b.pagina] : b.tipo === 'diagrama' ? b.pasos.map((p) => p.pagina) : []));
      const [glifos, ...leidas] = await Promise.all([
        leerCacheado(`${carpeta}/glifos-${escala}.svg`),
        ...numeros.map((n) => leerCacheado(`${carpeta}/${nombre}/b${n}.svg`)),
      ]);
      const svgs = new Map(numeros.map((n, i) => [n, leidas[i]]));
      if (actual !== manifiesto) return; // se abrió otro capítulo mientras se leía este
      const fragmento = document.createDocumentFragment();
      const sprite = leerSvg(glifos);
      if (sprite) fragmento.append(sprite);
      const resumen = document.createElement('p');
      resumen.className = 'visor-progreso';
      fragmento.append(resumen);
      for (const bloque of actual.bloques) {
        if (bloque.tipo === 'teoria') {
          const seccion = document.createElement('section');
          seccion.className = 'bloque bloque-teoria';
          const dibujo = document.createElement('div');
          dibujo.className = 'bloque-svg';
          dibujo.setAttribute('aria-hidden', 'true');
          const svg = leerSvg(svgs.get(bloque.pagina));
          if (svg) dibujo.append(svg);
          const alternativa = document.createElement('div');
          alternativa.className = 'solo-lectores';
          alternativa.append(sanitizar(bloque.alternativa));
          seccion.append(dibujo, alternativa);
          if (bloque.codigos?.length) seccion.append(accionesDeCodigo(bloque.codigos));
          fragmento.append(seccion);
        } else if (bloque.tipo === 'diagrama') fragmento.append(diagrama(bloque, svgs));
        else fragmento.append(o.tarjeta ? o.tarjeta(bloque, actual) : tarjeta(bloque));
      }
      o.articulo.replaceChildren(fragmento);
      variante = nombre;
      textoResumen();
    }

    /** «Resueltos: 2 de 5» al principio del capítulo abierto. */
    function textoResumen() {
      const nodo = o.articulo.querySelector('.visor-progreso');
      if (nodo && manifiesto && o.progreso) {
        const { hechos, total } = o.progreso.resumen(manifiesto.bloques);
        nodo.textContent = total ? o.t('visor.resueltos', { hechos, total }) : '';
      }
    }

    /** Vuelve a pintar las marcas de progreso (índice y resumen) sin recargar el capítulo. */
    function actualizarProgreso() {
      pintarIndice(manifiesto?.id ?? null);
      textoResumen();
    }

    async function abrir(id) {
      let abierto = false;
      try {
        const nuevo = JSON.parse(await leerCacheado(`curso/${idiomaContenido}/${id}/manifest.json`));
        manifiesto = nuevo;
        await pintar();
        o.progreso?.visitar(id);
        pintarIndice(id);
        o.anuncio.textContent = o.t('visor.abierto', { titulo: nuevo.titulo });
        abierto = true;
      } catch (error) {
        console.error('[visor]', error);
        manifiesto = null;
        mensaje('visor.noCargo', 'alert');
      }
      return abierto;
    }

    /** Vuelve a pintar si el tema o el ancho piden otra variante. */
    function refrescar() {
      if (manifiesto && varianteDe(o.esOscuro(), ancho()) !== variante) {
        pintar().catch((error) => console.error('[visor]', error));
      }
    }

    async function cargarIndice() {
      let capitulos = [];
      const abierto = manifiesto?.id ?? null; // al cambiar de idioma se sigue en el mismo capítulo si existe en el nuevo
      try {
        datos = JSON.parse(await o.leer('curso/indice.json'));
        const pedido = o.idioma();
        idiomaContenido = datos.idiomas[pedido]?.length ? pedido : 'es';
        capitulos = datos.idiomas[idiomaContenido] ?? [];
      } catch (error) {
        console.error('[visor]', error);
      }
      pintarIndice(null);
      if (capitulos.length) await abrir(capitulos.some((c) => c.id === abierto) ? abierto : capitulos[0].id);
      else mensaje('visor.sinContenido', 'status');
      return capitulos.length;
    }

    function observar() {
      if (typeof ResizeObserver === 'function') {
        const tamano = new ResizeObserver(refrescar);
        tamano.observe(o.articulo);
        observadores.push(() => tamano.disconnect());
      }
      const tema = new MutationObserver(refrescar);
      tema.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'style', 'class'] });
      observadores.push(() => tema.disconnect());
    }

    /** Lo que sabe la IA del capítulo abierto: su texto plano (solo lectura). */
    function contexto() {
      let result = null;
      if (manifiesto) {
        const trozos = manifiesto.bloques.map((b) => {
          if (b.tipo === 'teoria') return sanitizar(b.alternativa).textContent.trim();
          if (b.tipo === 'diagrama') return `[diagrama] ${b.titulo}: ${b.pasos.map((p, i) => `${i + 1}. ${p.leyenda}`).join(' ')}`;
          return `[${b.tipo}${b.modalidad ? ` ${b.modalidad}` : ''}] ${b.enunciado ?? b.titulo ?? ''}`.trim();
        });
        result = { id: manifiesto.id, titulo: manifiesto.titulo, texto: `# ${manifiesto.titulo}\n\n${trozos.join('\n\n')}\n` };
      }
      return result;
    }

    function destruir() {
      observadores.forEach((parar) => parar());
      observadores = [];
    }

    return { cargarIndice, abrir, refrescar, observar, contexto, destruir, actualizarProgreso };
  }

  window.DBVVisor = { create, sanitizar, varianteDe };
})();
