# 🎨 Sistema de Diseño: Curso de Rust

> **Fase:** `/spec` · **Estado:** Borrador · **Última Revisión:** 2026-12-20

La fuente de verdad de colores y tipografías es la de la plantilla, común a las apps DBV: `src/theme/theme.css` y `src/theme/themes.js`. No se duplican aquí ni se escriben colores sueltos en componentes.

## Visión
Un libro bonito en el que se puede tocar el código: la lectura manda y la práctica aparece al lado cuando hace falta.

## Pantalla
- **Izquierda:** índice de capítulos con el progreso (plegable).
- **Centro:** teoría en bloques SVG, con retos y diagramas intercalados.
- **Derecha:** editor y consola al abrir un ejercicio; en ventanas estrechas, pasa a pantalla completa.
- **Tutor:** el panel lateral de IA de la plantilla; no convive con el editor si no caben.

## Tipografía y color
- Interfaz: `--font-ui`. Código: `--font-mono`. Acento: `--accent`.
- La teoría usa la tipografía definida en el Typst del curso, con una variante clara y otra oscura; cada tema de la app usa la que corresponda por su luminosidad.

## Componentes propios
- **Nota del profe:** borde de acento y rótulo propio.
- **Reto:** tarjeta con su tipo, respuesta y resultado.
- **Indicador de ejecución:** «Local» o «Playground», siempre visible junto a Ejecutar.
- **Resultado:** correcto o incorrecto con icono y texto, nunca solo color.

## Movimiento
Transiciones de `--transition`; respetar `prefers-reduced-motion`.
