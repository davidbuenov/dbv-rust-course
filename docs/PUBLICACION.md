# Publicación: GitHub Releases y Microsoft Store

Lista de comprobación de este proyecto para publicar el curso. Parte de la guía genérica
[MARKETPLACE_PUBLISHING.md](../dbv-specs-ops/docs/MARKETPLACE_PUBLISHING.md) (§7 y §8) y de
[NATIVE_APPS_RELEASE_CI.md](../dbv-specs-ops/docs/NATIVE_APPS_RELEASE_CI.md); aquí solo está lo que es propio del curso.
Lo que no se ha podido comprobar desde macOS va marcado como **pendiente** y no se da por hecho.

## 1. Antes de crear el tag

- [ ] `npm run curso` y `npm run verificar` sin errores (los workflows de release los ejecutan antes de empaquetar).
- [ ] `npm run test:e2e`, `npx vitest run` y `npm test` en verde.
- [ ] `npm run evals:tutor` pasado con el modelo local y el de nube que se recomienden, y el resultado anotado en `memory.md`.
- [ ] `CHANGELOG.md`: mover «Sin publicar» a la versión y subir `version` en `src-tauri/tauri.conf.json` y `package.json`.
- [ ] Tag de prueba (`v0.0.1-rc`) para ver que los tres workflows de release descargan Typst, construyen el curso y lo
      empaquetan. **Pendiente:** los workflows no se han ejecutado en GitHub Actions.

## 2. Microsoft Store (MSIX)

**Único canal de Windows** (decisión del autor, 2026-12-22): GitHub Releases no lleva instaladores de Windows y no hay workflow
que los genere. Tauri no genera MSIX: se empaqueta con `makeappx.exe` del SDK de
Windows (herramienta oficial de Microsoft, sin terceros). **Se genera en local**, con el mismo comando, carpeta y nombres que
las aplicaciones hermanas (dbv-unreal-ai, dbv-typst-editor):

```bash
npm run tauri:windows:build
```

Compila el curso (`curso:publicacion`: **solo entran los capítulos que no son borrador**, REQ-19), compila la app y deja en
`src-tauri/target/msix/` los paquetes con su número de versión, tomado de `tauri.conf.json`; los de versiones anteriores se conservan:

- `dbv-rust-course_X.Y.Z.0.msixbundle`: **el que se sube** a Partner Center.
- `dbv-rust-course_X.Y.Z.0_x64.msix`: el que va dentro.

La identidad está en `packaging/msix/identidad.json`. El workflow manual `release-windows-msix.yml` queda solo como alternativa
(usa las variables `MSIX_*` del repositorio).
**Estado: empaquetado comprobado y app probada con identidad de paquete; el `.msixbundle` firmado, SIN COMPROBAR.** El 2026-12-22, en Windows 11 con el SDK 10.0.26100, la
0.1.0 se compiló con `npx tauri build --no-bundle`, `npm run msix` preparó la carpeta con una identidad de prueba y
`makeappx pack` creó el paquete sin errores (manifiesto válido, versión `0.1.0.0`, unos 32 MB). El mismo día se generó
`dbv-rust-course_0.1.0.0.msixbundle` (30,5 MB) con la identidad real. Nadie ha instalado el
paquete (hace falta firmarlo o subirlo a la Store) ni pasado la certificación.

1. [x] Reservar el nombre en la consola de la Store: «DBV Rust desde Cero» (2026-12-22). Identidad de Partner Center:
   `MSIX_IDENTITY_NAME=davidbuenov.DBVRustdesdeCero`, `MSIX_PUBLISHER=CN=13EE2A5D-F49E-48C9-8873-941069B15D63`,
   `MSIX_PUBLISHER_DISPLAY_NAME=davidbuenov`. El `DisplayName` del manifiesto sale de `productName` y coincide con el
   nombre reservado (guía §7); identificador de Tauri `com.davidbuenov.dbv-rust-course`.
   [x] Copiados a las variables del repositorio en GitHub (2026-12-22).
2. [ ] Iconos: `node scripts/publicar/comprobar-iconos.mjs` (falla si alguno es de un solo color) **y** abrir cada icono
   de `src-tauri/icons/` con los ojos (guía §3). Desde 0.1.0 son la cara de Baby Rust (REQ-41), generados
   con `npx tauri icon src-tauri/icons/fuente/baby-cara.png` (ver [PERSONAJES.md](./PERSONAJES.md)).
3. [x] App registrada como paquete (2026-12-22, por el autor, en Windows 11 con Rust instalado): compila y ejecuta con el `rustc`
   local, «Detener», límite de tiempo, tests, progreso tras reabrir, IA, icono y nombre, todo bien. Se registra con
   `Add-AppxPackage -Register src-tauri\target\appx\x64\AppxManifest.xml` (modo de desarrollador) y se quita con
   `Get-AppxPackage davidbuenov.DBVRustdesdeCero | Remove-AppxPackage`, antes de volver a empaquetar.
   [ ] Falta sin Rust instalado y desde la Store. Guion de la prueba, **con el MSIX instalado de verdad** (no `tauri dev`), preferiblemente en un equipo donde ya exista
   `AppData\Roaming\com.davidbuenov.dbv-rust-course` (guía §7.1). Es la prueba **P2** de `SPECIFICATIONS.md`:
   - El ejecutor local usa `%TEMP%` para compilar y se resuelve con `canonicalize` (sin el prefijo `\\?\`) antes de lanzar
     `rustc`, como pide la guía.
   - `rustc` se busca por `PATH`, `%USERPROFILE%\.cargo\bin` y `CARGO_HOME`. Con Rust instalado: ¿lo encuentra y compila
     un `Hola, mundo`? ¿Funcionan el límite de tiempo y «Detener»?
   - Sin Rust instalado: ¿el curso usa el Playground y lo dice? (`practica.donde.playground`).
   - Si la Store o el contenedor impiden lanzar `rustc`, esa versión se publica con el Playground como único ejecutor y
     se anota en `memory.md`.
4. [ ] Pasar el *Windows App Certification Kit* sobre el paquete antes de enviar.
5. [x] Ficha de la Store en [store/ficha.es.md](../store/ficha.es.md) y [store/ficha.en.md](../store/ficha.en.md): descripción,
   novedades, 20 características, descripción corta, palabras clave y las diez capturas con su pie (`docs/screenshots/`,
   1920×1080, `npm run capturas`). `node store/contar.mjs` comprueba los límites de Partner Center. **Lo revisa el autor**,
   igual que la categoría y el cuestionario de edad (IARC), que quedan anotados en la ficha.
6. [ ] Política de privacidad: escrita en `docs/privacidad.html` y `docs/privacy.html`. Falta **publicarla** (activar GitHub
   Pages en `master`, carpeta `docs/`, tras el push) para que https://davidbuenov.github.io/dbv-rust-course/privacidad.html
   responda, y enlazarla en Propiedades → Información de soporte.
7. [ ] **Información de pruebas adicional** (*Notes for certification*) y justificación de `runFullTrust`: pegar en **Opciones de
   envío** los dos textos en inglés del final de [store/ficha.en.md](../store/ficha.en.md). Credenciales, vacías. En cada versión,
   repasar que los pasos de la prueba sigan siendo ciertos.
8. [ ] Si se rechaza, leer la política citada literalmente y repetir la comprobación de iconos (guía §3).

## 3. GitHub Releases, macOS (Homebrew) y Linux

**macOS se publica con Homebrew** (decisión del autor, 2026-12-21): sin cuenta de Apple Developer ni notarización. Hace falta
un repositorio propio `homebrew-<nombre>` (un *tap*) con el cask dentro de `Casks/`:

1. Publicar la Release (el workflow `release-macos.yml` sube el `.dmg` universal).
2. `npm run cask -- --dmg "<ruta al .dmg descargado>" --repo davidbuenov/dbv-rust-course` genera `dbv-rust-course.rb` con la
   versión y el SHA-256 reales.
3. Copiarlo a `Casks/` del tap [davidbuenov/homebrew-dbv-rust-course](https://github.com/davidbuenov/homebrew-dbv-rust-course)
   (creado el 2026-12-22 con el cask de la 0.1.0) y subirlo. Los usuarios instalan con
   `brew install --cask davidbuenov/dbv-rust-course/dbv-rust-course`. El nombre del asset del `.dmg` (con puntos en vez
   de espacios) ya está comprobado con la Release 0.1.0.
4. **Sin comprobar:** el nombre exacto del asset en GitHub (el script supone que los espacios pasan a ser puntos), que el
   `postflight` quita la cuarentena y que `brew install` abre la app sin avisos de Gatekeeper.

- [ ] Los workflows `release-*.yml` crean un borrador por cada tag `vX.Y.Z`: revisarlo y publicarlo a mano.
- [ ] macOS: instalar el `.dmg` en un Mac **sin** Rust en el `PATH` del entorno gráfico y comprobar que el ejecutor local
      encuentra `rustc` en `~/.cargo/bin` o Homebrew (prueba T03) y que, si no hay Rust, el Playground responde.
- [ ] Linux: abrir el `.deb` y el `.AppImage` en una distribución con WebKitGTK 4.1 y repetir lo anterior.
- [ ] Sin firma ni notarización por ahora: avisar en la descripción de la Release de lo que verá el usuario al abrir la app
      por primera vez (Gatekeeper en macOS).

## 4. Política de privacidad (borrador para la ficha)

**DBV Rust desde Cero** no usa cuentas, no tiene telemetría y no envía estadísticas de uso.

- **Tu progreso** (capítulos visitados, retos resueltos, tus explicaciones y el último código que escribiste) se guarda
  solo en tu equipo, en el almacenamiento local de la aplicación. Puedes borrarlo entero con «Borrar mi progreso».
- **Ejecutar código.** Si tienes Rust instalado, el código se compila y se ejecuta en tu equipo y no sale de él. Si no,
  o si lo eliges, se envía al servicio público *Rust Playground* (`play.rust-lang.org`, del proyecto Rust) **solo cuando
  pulsas «Ejecutar»** y después de pedirte permiso la primera vez. Se envía únicamente el código del editor.
- **Asistente de IA (opcional).** Está desactivado hasta que conectes uno. Si lo conectas, lo que le envías (la pregunta,
  el texto del capítulo abierto, tu código y la salida del compilador) va al modelo que hayas elegido: uno local, que no
  sale de tu equipo, o uno de nube, con tu propia clave, guardada en el llavero del sistema. Antes del primer envío a la
  nube se te pide confirmación.
- No se venden ni se comparten datos con terceros.

Contacto: el de la ficha de la tienda. Revisar este texto con el autor antes de publicarlo.
