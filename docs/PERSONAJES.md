# Personajes: Profesor Rust y Baby Rust

Los dos personajes del curso (REQ-39 a REQ-41) son modelos 3D con esqueleto y animaciones. La app los dibuja con three.js en una esquina y reacciona con ellos a lo que hace el alumno. Este documento explica de dónde salen, qué hay en el repositorio y cómo se vuelven a generar.

## Licencia

David Bueno Vallejo generó los modelos, el esqueleto y las animaciones con [Tripo AI](https://www.tripo3d.ai/) con licencia **Pro**, que le permite usar lo generado como propio. Se distribuyen con la licencia MIT del curso (RNF-06) y se citan en el README («Fuentes»), en el diálogo «Acerca de», en `THIRD-PARTY-NOTICES.md` y en `curso_inicial/capitulos/referencias.typ`.

## Qué hay en el repositorio

| Ruta | Qué es | Se genera con |
| --- | --- | --- |
| `src/personajes/baby.glb`, `rust.glb` | Malla, esqueleto (78 huesos) y clips de cada personaje: Baby 35 y Rust 40 | `npm run personajes -- --origen <carpeta>` |
| `src/vendor/personajes.js` | three.js + GLTFLoader + motor (`scripts/personajes/entrada.js`) en un solo IIFE | `npm run vendor:personajes` |
| `src/personajes/personajes.js` | Reacciones, frases, bocadillo y preferencia animados/fijos/ocultos | a mano |
| `src/personajes/poses/*.webp` | Una imagen por reacción, para el modo «fijos» y para equipos sin WebGL | `npm run personajes:fotos` |
| `curso/comun/personajes/*.webp` | Caras (normal, contento, duda, serio, susto) para los diálogos de la teoría | `npm run personajes:fotos` |
| `src/assets/logo-baby.webp`, `portada-baby.webp` | Logo de la cabecera y mascota de la portada | `npm run personajes:fotos` |
| `src-tauri/icons/fuente/baby-cara.png`, `baby-cuerpo.png` | Fuente de los iconos de la app (1024 px) | `npm run personajes:fotos` |
| `src-tauri/icons/*` | Iconos de la app y de la Microsoft Store | `npx tauri icon src-tauri/icons/fuente/baby-cara.png` (después, borrar `android/` e `ios/`) |

Los GLB originales de Tripo (unos 100 MB con los lotes de clips) **no** se versionan. Están en la biblioteca del autor:

```text
<carpeta>/baby_rust_rig_v3-tripo/baby_rig_v3.glb      malla + esqueleto v3.0
<carpeta>/baby_rust_rig_v3-tripo/clips/lote*.glb      clips sin malla, mismo esqueleto
<carpeta>/baby_rust_rig_v3-tripo/tareas-tripo.jsonl   registro de las tareas de Tripo
<carpeta>/rust_rig_v3-tripo/...                       lo mismo para el Profesor Rust
```

## Cómo se hicieron (API v3 de Tripo)

La clave va en `TRIPO_API_KEY`, en el `.env` de la raíz (ignorado por git; nunca se sube). Base: `https://openapi.tripo3d.ai/v3`.

1. **Subir** el GLB sin esqueleto: `POST /files` (campo `file`), que devuelve un `file_token`.
2. **Importar**: `POST /models/import` con `input: <file_token>`, que devuelve una tarea.
3. **Comprobar** (gratis): `POST /animations/rig-check`.
4. **Esqueleto**: `POST /animations/rig` con `model: "v3.0-20260909"`, `rig_type: "biped"`, `spec: "tripo"`. El modelo v1.0 deformaba a Baby, que está sentado en el original. El v3.0 lo pone de pie, sin deformarlo, y añade dedos y ojos.
5. **Clips**: `POST /animations/retarget` con hasta 5 `animations` del tipo `preset:biped:<nombre>`, `export_with_geometry: false` y `animate_in_place: true`. Los presets de v1 funcionan sobre el esqueleto v3.

Tripo borra los ficheros de una tarea a los 7 días (error 2006). Para generar más clips después, hay que repetir los pasos 1, 2 y 4. Con Git Bash en Windows, `MSYS_NO_PATHCONV=1` evita que rutas como `/animations/rig` se conviertan en rutas de Windows.

Tareas usadas (a título de registro; caducadas a partir de 2026-12-29):

| Personaje | Importación | Esqueleto v3.0 |
| --- | --- | --- |
| Baby Rust | `0a739b44-4ab2-4699-a7ce-87ac8a0f6b25` | `0a26961d-6dda-4aa0-897d-747542740d09` |
| Profesor Rust | `368c982d-e58d-4fb5-8f4d-a7414c3571d7` | `0fe1bc4a-6f98-4ad5-8377-b7ea5728194a` |

Coste aproximado: unos 955 créditos (esqueletos 25 cada uno y retargets de 5 clips).

## Regenerar todo

```sh
npm run personajes -- --origen "<carpeta>"   # GLB de src/personajes/
npm run vendor:personajes                    # solo si cambia three.js o entrada.js
npm run personajes:fotos                     # poses, caras, logo, portada y fuente de iconos
npx tauri icon src-tauri/icons/fuente/baby-cara.png
node scripts/e2e/personajes.e2e.mjs          # comprueba que se cargan, reaccionan y se pueden ocultar
```

`preparar.mjs` une los clips con la malla, corrige la deriva del hueso `Hip` (en el espacio del mundo: los huesos raíz de Tripo vienen girados), quita fotogramas redundantes, guarda las rotaciones en enteros de 16 bits y reduce las texturas a 1024 px.

## Añadir una reacción

1. Añadir el evento a `GUION` en `src/personajes/guion.js`. Para cada personaje (`rust`, `baby`): `clips` (los gestos posibles; el primero es el de la imagen fija), `habla` (probabilidad de que diga algo, de 0 a 1) y las listas de frases `es` y `en`. Cuantas más frases, menos se repiten: el director no repite una frase ni un gesto hasta haber usado otros (las 4 últimas de cada lista).
2. Tono: el Profesor Rust es sabio, exigente y justo, con humor seco y cariño de padre; nunca humilla. Baby Rust es pícaro y un poco malvado: se ríe de los fallos y presume de saber más que el alumno y que su padre, en broma y sin insultos. Máximo 240 caracteres por frase (lo comprueba `tests/personajes/guion.test.js`).
3. Emitir el evento: `document.dispatchEvent(new CustomEvent('dbv-curso', { detail: { tipo: '<evento>' } }))`.
4. Volver a ejecutar `npm run personajes:fotos` para que el modo «fijos» tenga su pose.

Para añadir variaciones a una reacción que ya existe basta con el paso 1 (y el 4 si cambia el primer gesto).

## La IA y los personajes (REQ-43)

El servidor MCP tiene `conocer_personajes` (quiénes son, sus animaciones y el modo) y `animar_personaje` (`quien`: `rust` o `baby`; `animacion`: una de `CLIPS` en `personajes.js`; `frase` opcional). La app valida todo antes de moverlos y, si están ocultos, no hace nada.
