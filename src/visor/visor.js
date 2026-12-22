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
  /** Por debajo de este ancho (px, sin zoom) la letra normal baja de unos 13 px: se pide la compilada para ancho estrecho. */
  const ANCHO_NORMAL_PX = 540;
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
   * @param {(codigo: {id: string, titulo: string, codigo: string, dependencias: {name: string, version: string}[]}) => void} [o.alAbrirCodigo]  lo abre en el editor
   * @param {{visitar: Function, visitado: Function, resumen: Function}} [o.progreso]  progreso local (REQ-14)
   * @param {boolean} [o.conPortada]  si es `true`, al arrancar (sin capítulo abierto) se muestra la portada del curso
   * @param {(clave: string, vars?: object) => string} o.t  traducción
   */
  function create(o) {
    const cache = new Map();
    let datos = { idiomas: {} };
    let idiomaContenido = 'es';
    let manifiesto = null;
    let variante = null;
    let observadores = [];
    let enPortada = false;

    const leerCacheado = (ruta) => {
      if (!cache.has(ruta)) cache.set(ruta, o.leer(ruta).catch((error) => { cache.delete(ruta); throw error; }));
      return cache.get(ruta);
    };

    /** Ancho sin el zoom del panel (`--z`): si contara, reducir el zoom pediría la variante de letra grande. */
    const ancho = () => {
      const zoom = parseFloat(getComputedStyle(o.articulo).getPropertyValue('--z')) || 1;
      return (o.articulo.clientWidth || o.articulo.parentElement?.clientWidth || 0) / zoom;
    };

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
        const marcas = [o.progreso?.visitado(c.id) ? o.t('visor.visitado') : null, c.estado === 'borrador' ? o.t('visor.borrador') : null, c.traduccion === 'traducido-por-ia' ? o.t('visor.traducidoIA') : null].filter(Boolean);
        boton.textContent = marcas.length ? `${c.titulo} (${marcas.join(', ')})` : c.titulo;
        boton.dataset.capitulo = c.id;
        if (c.id === actual) boton.setAttribute('aria-current', 'page');
        boton.addEventListener('click', () => abrir(c.id));
        item.append(boton);
        lista.append(item);
      }
      o.indice.replaceChildren(lista, buscadorGlosario());
      pintarNavegacion();
    }

    /** Botones «Anterior» y «Siguiente» de la barra del contenido; vacía en la portada. */
    function pintarNavegacion() {
      if (!o.navegacion) return;
      const capitulos = datos.idiomas[idiomaContenido] ?? [];
      const posicion = manifiesto ? capitulos.findIndex((c) => c.id === manifiesto.id) : -1;
      if (posicion < 0) {
        o.navegacion.replaceChildren();
        return;
      }
      const boton = (destino, texto, claveAria) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = texto;
        if (destino) {
          b.setAttribute('aria-label', o.t(claveAria, { titulo: destino.titulo }));
          b.addEventListener('click', async () => {
            await abrir(destino.id);
          });
        } else b.disabled = true;
        return b;
      };
      o.navegacion.replaceChildren(
        boton(capitulos[posicion - 1], `‹ ${o.t('visor.anterior')}`, 'visor.irAnterior'),
        boton(capitulos[posicion + 1], `${o.t('visor.siguiente')} ›`, 'visor.irSiguiente'),
      );
    }

    /** Texto sin mayúsculas ni tildes, para que «prestamo» encuentre «Préstamo». */
    const normalizar = (texto) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

    /** @spec REQ-20 Términos que contienen todas las palabras buscadas en su nombre, sus alias o su definición. */
    function buscarTerminos(terminos, consulta) {
      const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
      return palabras.length
        ? terminos.filter((t) => {
          const pajar = normalizar([t.nombre, ...(t.alias ?? []), t.definicion].join(' '));
          return palabras.every((p) => pajar.includes(p));
        })
        : [];
    }

    /** Buscador del glosario del idioma del contenido; carga `glosario.json` al primer uso. @spec REQ-20 */
    function buscadorGlosario() {
      const raiz = document.createElement('section');
      raiz.className = 'glosario';
      raiz.setAttribute('aria-labelledby', 'glosario-titulo');
      const titulo = document.createElement('p');
      titulo.className = 'glosario__titulo';
      titulo.id = 'glosario-titulo';
      titulo.textContent = o.t('glosario.titulo');
      const etiqueta = document.createElement('label');
      etiqueta.htmlFor = 'glosario-buscar';
      etiqueta.textContent = o.t('glosario.buscar');
      const campo = document.createElement('input');
      campo.type = 'search';
      campo.id = 'glosario-buscar';
      campo.autocomplete = 'off';
      const estado = document.createElement('p');
      estado.className = 'glosario__estado';
      estado.setAttribute('role', 'status');
      const resultados = document.createElement('ul');
      resultados.className = 'glosario__resultados';
      campo.addEventListener('input', async () => {
        let terminos = [];
        let fallo = false;
        try {
          terminos = JSON.parse(await leerCacheado(`curso/${idiomaContenido}/glosario.json`)).terminos ?? [];
        } catch {
          fallo = true;
        }
        const encontrados = buscarTerminos(terminos, campo.value);
        resultados.replaceChildren(...encontrados.map((t) => {
          const li = document.createElement('li');
          const nombre = document.createElement('strong');
          nombre.textContent = t.nombre;
          const definicion = document.createElement('span');
          definicion.textContent = ` ${t.definicion.replaceAll('`', '')}`;
          const ir = document.createElement('button');
          ir.type = 'button';
          ir.dataset.capitulo = t.capitulo;
          ir.textContent = o.t('glosario.ir', { titulo: t.capituloTitulo });
          ir.addEventListener('click', () => abrir(t.capitulo));
          li.append(nombre, definicion, ' ', ir);
          return li;
        }));
        if (fallo) estado.textContent = o.t('glosario.noDisponible');
        else if (!campo.value.trim()) estado.textContent = '';
        else estado.textContent = encontrados.length ? o.t('glosario.resultados', { n: encontrados.length }) : o.t('glosario.sinResultados');
      });
      raiz.append(titulo, etiqueta, campo, estado, resultados);
      return raiz;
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
        const boton = (clave, accion, clase) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `btn-chip ${clase ?? ''}`.trim();
          b.textContent = o.t(clave, vars);
          b.dataset.codigo = c.id;
          b.addEventListener('click', accion);
          grupo.append(b);
        };
        boton('visor.copiar', () => o.alCopiar?.(c.codigo));
        if (c.ejecutable) boton('visor.abrirEditor', () => o.alAbrirCodigo?.({ id: c.id, titulo: manifiesto?.titulo ?? '', codigo: c.codigo, dependencias: Object.entries(c.dependencias ?? {}).map(([name, version]) => ({ name, version })) }), 'btn-chip--primario');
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
      o.articulo.dataset.escala = escala;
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
      if (enPortada) o.articulo.replaceChildren(portada());
    }


    /** Iconos de la portada: trazo fino, color del texto. */
    const RASGOS = [
      ['teoria', '<path d="M5 3.5h8.5A1.5 1.5 0 0 1 15 5v11.5H6.5A1.5 1.5 0 0 1 5 15z"/><path d="M5 15a1.5 1.5 0 0 0 1.5 1.5"/><path d="M8 7.5h4M8 10.5h4"/>'],
      ['retos', '<path d="M7 6L3.5 10 7 14"/><path d="M13 6l3.5 4L13 14"/><path d="M11 4.5l-2 11"/>'],
      ['ejecuta', '<rect x="3" y="4" width="14" height="10" rx="1.6"/><path d="M7 17h6M10 14v3"/><path d="M8.5 7.5l3 1.5-3 1.5z" fill="currentColor"/>'],
      ['tutor', '<path d="M10 2.8l1.7 4.4 4.5 1.7-4.5 1.7L10 15l-1.7-4.4L3.8 8.9l4.5-1.7z"/>'],
    ];

    function iconoSvg(trazos) {
      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('viewBox', '0 0 20 20');
      svg.setAttribute('width', '22');
      svg.setAttribute('height', '22');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '1.5');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
      svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = trazos; // constante de este fichero, nunca texto del contenido
      return svg;
    }

    /** Dos barras en la portada: capítulos vistos y desafíos resueltos (sobre los que hay en el idioma actual). */
    function barrasProgreso(capitulos, el) {
      const instantanea = o.progreso?.instantanea?.() ?? { visitados: [], resueltos: [] };
      const vistos = capitulos.filter((c) => instantanea.visitados.includes(c.id)).length;
      const totalRetos = capitulos.reduce((n, c) => n + (c.retos ?? 0), 0);
      const resueltos = Math.min(instantanea.resueltos.length, totalRetos);
      const barra = (clave, valor, total) => {
        const fila = el('div', 'portada__barra');
        const etiqueta = el('span', 'portada__barra-texto', o.t(clave, { valor, total }));
        const pista = el('progress', 'portada__barra-pista');
        pista.max = Math.max(total, 1);
        pista.value = valor;
        pista.setAttribute('aria-label', o.t(clave, { valor, total }));
        fila.append(etiqueta, pista);
        return fila;
      };
      const bloque = el('div', 'portada__progreso');
      bloque.append(barra('portada.barraTemas', vistos, capitulos.length));
      if (totalRetos) bloque.append(barra('portada.barraRetos', resueltos, totalRetos));
      return bloque;
    }

    /** Abre el capítulo y lleva el foco al reto (lo usa «Repasar»). @spec REQ-36 */
    async function abrirReto(capitulo, id) {
      const abierto = await abrir(capitulo);
      const tarjeta = abierto ? [...o.articulo.querySelectorAll('[data-id]')].find((n) => n.dataset.id === id) : null;
      if (tarjeta) {
        tarjeta.scrollIntoView?.({ block: 'center' });
        const campo = tarjeta.querySelector('input, button');
        if (!campo) tarjeta.tabIndex = -1;
        (campo ?? tarjeta).focus?.();
      }
      return Boolean(tarjeta);
    }

    /**
     * «Repasar»: los retos fallados que toca repasar hoy, agrupados por capítulo. `null` si no hay ninguno.
     * @spec REQ-36
     */
    function repaso(capitulos, el) {
      const porCapitulo = new Map();
      for (const r of o.progreso?.paraRepasar?.() ?? []) {
        const capitulo = capitulos.find((c) => c.id === r.capitulo);
        if (capitulo) porCapitulo.set(capitulo, [...(porCapitulo.get(capitulo) ?? []), r.id]);
      }
      let seccion = null;
      if (porCapitulo.size) {
        const total = [...porCapitulo.values()].reduce((n, ids) => n + ids.length, 0);
        seccion = el('section', 'portada__repaso');
        seccion.setAttribute('aria-labelledby', 'portada-repaso');
        const titulo = el('h3', 'portada__sub', o.t('portada.repasar', { n: total }));
        titulo.id = 'portada-repaso';
        const lista = el('ul', 'portada__repaso-lista');
        for (const [capitulo, ids] of porCapitulo) {
          const b = el('button', 'btn-secundario', o.t('portada.repasarCapitulo', { titulo: capitulo.titulo, n: ids.length }));
          b.type = 'button';
          b.addEventListener('click', () => abrirReto(capitulo.id, ids[0]));
          const li = el('li');
          li.append(b);
          lista.append(li);
        }
        const vaciar = el('button', 'portada__repaso-vaciar', o.t('portada.vaciarRepaso'));
        vaciar.type = 'button';
        vaciar.addEventListener('click', () => o.progreso.vaciarRepaso());
        seccion.append(titulo, el('p', 'portada__repaso-texto', o.t('portada.repasarTexto')), lista, vaciar);
      }
      return seccion;
    }

    /** «¿De qué lenguaje vienes?» (REQ-38): elige qué pestaña abren primero las comparaciones. */
    function selectorVengoDe(el) {
      const v = o.vengoDe;
      const grupo = el('fieldset', 'portada__vengo');
      grupo.append(el('legend', 'portada__sub', o.t('portada.vengoDe')), el('p', 'portada__vengo-texto', o.t('portada.vengoDeTexto')));
      const opciones = el('div', 'portada__vengo-opciones');
      for (const lenguaje of ['', ...v.lenguajes]) {
        const etiqueta = el('label', 'portada__vengo-opcion');
        const radio = el('input');
        radio.type = 'radio';
        radio.name = 'vengo-de';
        radio.value = lenguaje;
        radio.checked = v.valor() === lenguaje;
        radio.addEventListener('change', () => { if (radio.checked) v.elegir(lenguaje); });
        etiqueta.append(radio, el('span', '', lenguaje ? v.nombres[lenguaje] : o.t('menu.vengoDe.ninguno')));
        opciones.append(etiqueta);
      }
      grupo.append(opciones);
      return grupo;
    }

    /** Portada: lo primero que ve el alumno. Poco texto, una acción clara y el mapa del curso. */
    function portada() {
      const capitulos = datos.idiomas[idiomaContenido] ?? [];
      const el = (etiqueta, clase, texto) => {
        const nodo = document.createElement(etiqueta);
        if (clase) nodo.className = clase;
        if (texto !== undefined) nodo.textContent = texto;
        return nodo;
      };
      const boton = (clase, texto, id) => {
        const b = el('button', clase, texto);
        b.type = 'button';
        b.addEventListener('click', () => abrir(id));
        return b;
      };
      const raiz = el('section', 'portada');
      raiz.setAttribute('aria-labelledby', 'portada-titulo');
      const titulo = el('h2', 'portada__titulo', o.t('portada.titulo'));
      titulo.id = 'portada-titulo';
      const mascota = el('img', 'portada__mascota');
      mascota.src = 'assets/portada-baby.webp';
      mascota.alt = '';
      raiz.append(mascota);
      raiz.append(el('p', 'portada__eyebrow', o.t('portada.eyebrow')), titulo, el('div', 'portada__regla'), el('p', 'portada__lead', o.t('portada.lead')), el('p', 'portada__adaptacion', o.t('portada.adaptacion')));

      if (capitulos.length) {
        const cta = el('div', 'portada__cta');
        const siguiente = capitulos.find((c) => !o.progreso?.visitado(c.id));
        const hay = capitulos.some((c) => o.progreso?.visitado(c.id));
        if (hay && siguiente) {
          cta.append(boton('btn-primario', o.t('portada.continuar', { titulo: siguiente.titulo }), siguiente.id), boton('btn-secundario', o.t('portada.desdeElPrincipio'), capitulos[0].id));
        } else cta.append(boton('btn-primario', o.t('portada.empezar'), capitulos[0].id));
        raiz.append(cta);
      }

      if (capitulos.length) raiz.append(barrasProgreso(capitulos, el));
      const repasar = capitulos.length ? repaso(capitulos, el) : null;
      if (repasar) raiz.append(repasar);
      if (o.vengoDe) raiz.append(selectorVengoDe(el));

      const rasgos = el('ul', 'portada__rasgos');
      for (const [clave, trazos] of RASGOS) {
        const li = el('li', 'portada__rasgo');
        const icono = el('span', 'portada__icono');
        icono.append(iconoSvg(trazos));
        li.append(icono, el('h3', '', o.t(`portada.rasgo.${clave}.titulo`)), el('p', '', o.t(`portada.rasgo.${clave}.texto`)));
        rasgos.append(li);
      }
      raiz.append(rasgos);

      if (capitulos.length) {
        raiz.append(el('h3', 'portada__sub', o.t('portada.capitulos')));
        const lista = el('ol', 'portada__capitulos');
        capitulos.forEach((c, i) => {
          const li = el('li');
          const b = boton('portada__capitulo', '', c.id);
          const visitado = o.progreso?.visitado(c.id);
          b.append(el('span', 'portada__num', String(i).padStart(2, '0')), el('span', 'portada__nombre', c.titulo));
          if (visitado) b.append(el('span', 'portada__marca', o.t('visor.visitado')));
          if (c.estado === 'borrador') b.append(el('span', 'portada__marca', o.t('visor.borrador')));
          if (c.traduccion === 'traducido-por-ia') b.append(el('span', 'portada__marca', o.t('visor.traducidoIA')));
          li.append(b);
          lista.append(li);
        });
        raiz.append(lista);
      }
      return raiz;
    }

    // ─── Lo que la IA puede consultar y abrir (herramientas MCP, REQ-29) ─────────────────────────────

    /** Los capítulos del idioma abierto: id, título y estado. */
    function capitulos() {
      return (datos.idiomas[idiomaContenido] ?? []).map((c) => ({ id: c.id, titulo: c.titulo, estado: c.estado ?? 'borrador' }));
    }

    /** El capítulo abierto, o `null` (portada o ninguno). */
    function capituloAbierto() {
      return manifiesto ? { id: manifiesto.id, titulo: manifiesto.titulo } : null;
    }

    /** Los manifiestos de todos los capítulos del idioma abierto (ya leídos al buscar: quedan en la caché). */
    async function manifiestos() {
      const leidos = await Promise.all(capitulos().map(async (c) => {
        try {
          return JSON.parse(await leerCacheado(`curso/${idiomaContenido}/${c.id}/manifest.json`));
        } catch {
          return null;
        }
      }));
      return leidos.filter(Boolean);
    }

    /** Texto plano de un bloque de teoría, partido en secciones por sus títulos `<h2>`: `[{seccion, texto}]`. */
    function seccionesDe(bloque) {
      const raiz = sanitizar(bloque.alternativa ?? '');
      const trozos = [];
      let actual = { seccion: '', texto: '' };
      for (const nodo of raiz.childNodes) {
        if (nodo.nodeName === 'H2' || nodo.nodeName === 'H1') {
          if (actual.texto.trim()) trozos.push(actual);
          actual = { seccion: nodo.textContent.trim(), texto: '' };
        } else actual.texto += `${nodo.textContent} `;
      }
      if (actual.texto.trim()) trozos.push(actual);
      return trozos;
    }

    /**
     * Busca en el texto de los capítulos (no solo en los títulos): cada palabra de la consulta debe aparecer en la
     * sección. Devuelve como mucho 8 resultados `{capitulo, titulo, seccion, extracto}`, los de más peso primero.
     * @spec REQ-29
     */
    async function buscarEnCurso(consulta) {
      const palabras = normalizar(String(consulta ?? '')).split(/\s+/).filter((p) => p.length > 1);
      const hallazgos = [];
      if (palabras.length) {
        for (const m of await manifiestos()) {
          for (const bloque of m.bloques.filter((b) => b.tipo === 'teoria')) {
            for (const trozo of seccionesDe(bloque)) {
              const texto = normalizar(trozo.texto);
              const titulo = normalizar(`${m.titulo} ${trozo.seccion}`);
              if (palabras.every((p) => texto.includes(p) || titulo.includes(p))) {
                const peso = palabras.reduce((suma, p) => suma + (titulo.includes(p) ? 5 : 0) + Math.min(texto.split(p).length - 1, 5), 0);
                const posicion = Math.max(0, texto.indexOf(palabras[0]) - 60);
                hallazgos.push({ capitulo: m.id, titulo: m.titulo, seccion: trozo.seccion, extracto: trozo.texto.replace(/\s+/g, ' ').trim().slice(posicion, posicion + 220), peso });
              }
            }
          }
        }
      }
      return hallazgos.sort((a, b) => b.peso - a.peso).slice(0, 8).map(({ peso, ...resto }) => resto);
    }

    /** El capítulo y el bloque (reto o ejercicio) con ese id, o `null`. @spec REQ-29 */
    async function bloquePorId(id, tipo) {
      let hallado = null;
      for (const m of await manifiestos()) {
        const bloque = m.bloques.find((b) => b.id === id && b.tipo === tipo);
        if (bloque && !hallado) hallado = { capitulo: { id: m.id, titulo: m.titulo }, bloque };
      }
      return hallado;
    }

    /** Escribe el término en el buscador del glosario y devuelve lo que encuentra. @spec REQ-29 */
    async function buscarGlosario(termino) {
      const campo = o.indice.querySelector('#glosario-buscar');
      if (campo) {
        campo.value = termino;
        campo.dispatchEvent(new Event('input'));
        campo.scrollIntoView?.({ block: 'center' });
      }
      let terminos = [];
      try {
        terminos = JSON.parse(await leerCacheado(`curso/${idiomaContenido}/glosario.json`)).terminos ?? [];
      } catch {
        terminos = [];
      }
      return buscarTerminos(terminos, termino).map((t) => ({ termino: t.nombre, definicion: t.definicion.replaceAll('`', ''), capitulo: t.capitulo }));
    }

    /** Muestra la portada en lugar de un capítulo. */
    function abrirPortada() {
      manifiesto = null;
      enPortada = true;
      o.articulo.replaceChildren(portada());
      pintarIndice(null);
      o.anuncio.textContent = o.t('portada.abierta');
    }

    async function abrir(id) {
      let abierto = false;
      const anterior = manifiesto?.id ?? null;
      try {
        const nuevo = JSON.parse(await leerCacheado(`curso/${idiomaContenido}/${id}/manifest.json`));
        manifiesto = nuevo;
        enPortada = false;
        await pintar();
        o.progreso?.visitar(id);
        pintarIndice(id);
        o.anuncio.textContent = o.t('visor.abierto', { titulo: nuevo.titulo });
        if (anterior !== id) o.articulo.closest('.panel-cuerpo')?.scrollTo?.(0, 0); // otro capítulo: se empieza arriba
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
      if (capitulos.length && o.conPortada && !abierto) abrirPortada();
      else if (capitulos.length) await abrir(capitulos.some((c) => c.id === abierto) ? abierto : capitulos[0].id);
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

    /** Retos y ejercicios resueltos del capítulo abierto ({id, hechos, total}) o null. @spec REQ-39 */
    function resumenAbierto() {
      return manifiesto && o.progreso ? { id: manifiesto.id, ...o.progreso.resumen(manifiesto.bloques) } : null;
    }

    /** Lo que sabe la IA del capítulo abierto: su texto plano (solo lectura). */
    function contexto() {
      let result = null;
      if (manifiesto) {
        const trozos = manifiesto.bloques.map((b) => {
          if (b.tipo === 'teoria') return sanitizar(b.alternativa).textContent.trim();
          if (b.tipo === 'diagrama') return `[diagrama] ${b.titulo}: ${b.pasos.map((p, i) => `${i + 1}. ${p.leyenda}`).join(' ')}`;
          if (b.tipo === 'comparacion') return `[comparación] ${b.titulo}\n\`\`\`rust\n${b.rust?.codigo ?? ''}\n\`\`\`\n${(b.lenguajes ?? []).map((l) => `\`\`\`${l.lenguaje}\n${l.codigo}\n\`\`\``).join('\n')}\n${b.trampa ?? ''}`;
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

    return { cargarIndice, abrir, abrirReto, abrirPortada, refrescar, observar, contexto, resumenAbierto, destruir, actualizarProgreso, capitulos, capituloAbierto, buscarEnCurso, bloquePorId, buscarGlosario };
  }

  window.DBVVisor = { create, sanitizar, varianteDe };
})();
