// =============================================================================
// dbv-rust-course — Editor de código (CodeMirror 6), punto de entrada del paquete
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// `scripts/editor/empaquetar.mjs` convierte esto en `src/vendor/editor.js` (un script clásico que cuelga de
// `window.DBVEditor`), porque la app no usa bundler. Los colores salen de las variables del tema de la app
// (`src/styles.css`, clases `tok-*`), así que cada tema los trae con su contraste.
//
// @spec REQ-09

import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { rust } from '@codemirror/lang-rust';
import { tags as t } from '@lezer/highlight';
import { EditorView, basicSetup } from 'codemirror';

const resaltado = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.definitionKeyword, t.moduleKeyword, t.operatorKeyword], class: 'tok-kw' },
  { tag: [t.string, t.character, t.number, t.bool, t.atom], class: 'tok-lit' },
  { tag: [t.comment, t.lineComment, t.blockComment], class: 'tok-com' },
  { tag: [t.typeName, t.className, t.macroName, t.function(t.variableName), t.function(t.propertyName)], class: 'tok-nom' },
]);

const tema = EditorView.theme({
  '&': { color: 'var(--text-primary)', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--control-border)', borderRadius: '6px', fontSize: '13px' },
  '&.cm-focused': { outline: '2px solid transparent', borderColor: 'var(--accent)', boxShadow: '0 0 0 1px var(--accent)' },
  '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.6', minHeight: '9em', maxHeight: '55vh' },
  '.cm-content': { caretColor: 'var(--text-primary)' },
  '.cm-cursor': { borderLeftColor: 'var(--text-primary)' },
  '.cm-gutters': { color: 'var(--text-muted)', backgroundColor: 'var(--bg-tertiary)', border: 'none' },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'var(--accent-subtle)' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': { backgroundColor: 'color-mix(in srgb, var(--accent) 30%, transparent)' },
});

/**
 * @param {HTMLElement} host dónde montar el editor
 * @param {{doc?: string, etiqueta?: string, alCambiar?: (texto: string) => void}} [opciones]
 */
function crear(host, opciones = {}) {
  const vista = new EditorView({
    parent: host,
    doc: opciones.doc ?? '',
    extensions: [
      basicSetup,
      rust(),
      syntaxHighlighting(resaltado),
      tema,
      // Sin `indentWithTab`: con el teclado, Tab sale del editor (no es una trampa de foco, WCAG 2.1.2).
      EditorView.contentAttributes.of({ 'aria-label': opciones.etiqueta ?? 'Código', 'aria-multiline': 'true' }),
      EditorView.updateListener.of((cambio) => {
        if (cambio.docChanged) opciones.alCambiar?.(cambio.state.doc.toString());
      }),
    ],
  });
  return {
    obtener: () => vista.state.doc.toString(),
    poner(texto) {
      vista.dispatch({ changes: { from: 0, to: vista.state.doc.length, insert: texto } });
    },
    enfocar: () => vista.focus(),
    destruir: () => vista.destroy(),
  };
}

globalThis.DBVEditor = { crear };
