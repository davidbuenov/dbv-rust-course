# Accesibilidad (WCAG 2.2 AA)

Estado a **2026-12-21**, versión sin publicar. Método y criterios: [ACCESSIBILITY.md](../dbv-specs-ops/docs/ACCESSIBILITY.md) de dbv-specs-ops.
Lo que no ha probado una persona está marcado **sin comprobar**; no se da por bueno.

## Qué se puede decir hoy

> Revisada con las pautas WCAG 2.2 AA mediante comprobación automática (axe-core 4.14 en Chromium, 12 pantallas y 10 temas
> de color, a 1280 px y a 320 px). La comprobación con lectores de pantalla y la lista manual **no se han hecho**.

No se afirma que el curso «cumpla» WCAG 2.2 AA hasta completar la lista manual de abajo.

## Parte automática (se ejecuta con `npm run test:e2e`)

| Qué | Dónde |
| --- | --- |
| axe-core con `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa` y `target-size`, en 10 temas (claro, oscuro, alto contraste…) | `scripts/e2e/a11y.e2e.mjs` |
| Pantallas: portada, ventana principal con el capítulo (teoría, retos, ejercicio, diagrama), «Acerca de» (con las fuentes), «¿Cerrar sin guardar?», editor de práctica, capítulo con retos respondidos, pistas y solución abiertas, aviso de envío al Playground, «Temas y colores», asistente de IA con conversación, «Conectar una IA» y su guía | ídem |
| Menús de la cabecera (Esc, flechas, foco que vuelve al botón), separadores de panel con flechas (`role="separator"` con `aria-valuenow`) y botones de zoom con nombre propio por panel | `tests/ui/`, `paneles.e2e.mjs` |
| Foco con pulsaciones reales: entra en el diálogo, no sale con Tab y vuelve al control que lo abrió con Escape | ídem |
| 320 px de ancho (una ventana de 1280 al 400 %, criterio 1.4.10): nada se sale por la derecha | ídem y `visor.e2e.mjs` |
| La teoría en SVG está oculta a los lectores de pantalla y su alternativa textual (generada del mismo `.typ`) está presente; el texto se amplía con una variante propia (16 pt, columna estrecha) sin desplazamiento horizontal | `visor.e2e.mjs`, `tests/visor/` |
| Los diagramas por pasos anuncian su leyenda al cambiar de paso (`aria-live`) | `visor.e2e.mjs` |
| Sin conexión: nada se pide fuera de la app y el curso sigue usable | `offline.e2e.mjs` |
| Comparaciones «Si vienes de…» (REQ-38): patrón de pestañas de ARIA (`tablist`, `aria-selected`, `aria-controls`, flechas, Inicio y Fin con pulsaciones reales) y la trampa en texto, no solo en el código | `tests/comparaciones/`, `visor.e2e.mjs` |
| «¿De qué lenguaje vienes?» en la portada: radios nativos en un `fieldset` con `legend`; en Preferencias, `menuitemradio` con su marca al día | `visor.e2e.mjs`, axe en la portada |
| Personajes (REQ-39): la escena es decoración (`aria-hidden`); lo que dicen sale en dos bocadillos `role="status"` / `aria-live="polite"` que no se solapan, y el segundo espera al primero; con la ventana por debajo de 760 px (o al 400 %) se ocultan | `personajes.e2e.mjs`, `tests/personajes/`, `a11y.e2e.mjs` (320 px) |
| Diálogos de la teoría (REQ-40): en la alternativa textual, «Nombre: texto» sin imágenes | `visor.e2e.mjs`, `tests/curso/` |

## Parte manual (hacer antes de publicar)

| Qué se comprueba | Criterios | Estado |
| --- | --- | --- |
| Todo se hace solo con el teclado, en orden lógico y con el foco siempre visible (índice, tarjetas de retos, editor de código, panel de práctica, diagramas, diálogos) | 2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11 | sin comprobar a mano (el foco de los diálogos sí está en el banco automático) |
| Con NVDA o Narrador (Windows) y VoiceOver (macOS) se entiende cada control, su estado y los avisos: resultado de un reto, «Paso 2 de 3», estado de la ejecución, consola | 1.1.1, 1.3.1, 4.1.2, 4.1.3 | **sin comprobar** |
| La alternativa textual de cada bloque de teoría se lee bien y en orden (código, tablas, énfasis) | 1.1.1, 1.3.1 | **sin comprobar** con un lector real |
| El editor de código (CodeMirror) con lector de pantalla: Tab sale del editor (comprobado) y las órdenes de edición se anuncian | 2.1.2, 4.1.2 | Tab sale: comprobado; el resto, **sin comprobar** |
| Al 200 % de texto no se pierde nada. `zoomHotkeysEnabled` está activo en la ventana | 1.4.4, 1.4.10 | zoom activo y 320 px comprobado; el 200 % a mano, **sin comprobar** |
| El color nunca es la única señal: lo resuelto dice «Resuelto» además del borde, las marcas del diagrama llevan texto («nuevo», «movido»), los enlaces del texto van subrayados | 1.4.1 | revisado en el código, **sin comprobar** a ojo en todos los temas |
| Los bordes de campos, iconos con significado y foco tienen 3:1 | 1.4.11 | axe no lo cubre del todo: **sin comprobar** |
| Los controles miden 24×24 px o tienen espacio alrededor | 2.5.8 | `target-size` de axe sin fallos |
| Los errores dicen qué pasó y cómo arreglarlo (sin Rust, sin red, error del Playground) | 3.3.1, 3.3.3 | comprobado en `offline.e2e.mjs` |
| Con «reducir movimiento» no hay animaciones que se repitan | 2.2.2 | los personajes empiezan quietos con `prefers-reduced-motion` (test de `elegirModo`) y se pueden parar u ocultar siempre (Preferencias y la × de la esquina, 2.2.2); **sin comprobar** a mano con la opción del sistema activada, ni las animaciones del asistente de IA |
| Las pestañas de las comparaciones y la elección «Vengo de…» con NVDA, Narrador y VoiceOver: se anuncia la pestaña, su posición y el panel | 1.3.1, 4.1.2 | **sin comprobar** con un lector real |
| Los bocadillos de los personajes no interrumpen al lector (`polite`) ni repiten lo que ya dice el resultado del reto | 4.1.3 | **sin comprobar** con un lector real |
| Las imágenes con información tienen alternativa textual: los diagramas por la leyenda, los SVG de teoría por su texto | 1.1.1 | comprobado en los bancos |

## Limitaciones conocidas

- Solo se ha probado en Chromium (Edge headless). La app real usa WebView2 (Windows), WKWebView (macOS) y WebKitGTK (Linux):
  el comportamiento de los lectores de pantalla y del zoom puede diferir. **Sin comprobar** en ninguno de los tres.
- El código fuente de los ejemplos dentro de los SVG de la teoría no es seleccionable; está duplicado como texto en la
  alternativa y se puede copiar con «Copiar».
- El asistente de IA es la parte de la plantilla `src/ai/`, revisada con axe pero no con un lector de pantalla.

## Cómo avisar de un problema

Abre una incidencia en el repositorio del proyecto describiendo la pantalla, la tecnología de apoyo que usas y qué ocurre.
