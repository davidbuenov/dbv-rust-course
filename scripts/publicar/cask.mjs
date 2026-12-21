#!/usr/bin/env node
// =============================================================================
// dbv-rust-course — Genera el cask de Homebrew para macOS
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// Uso: node scripts/publicar/cask.mjs --dmg <ruta al .dmg universal> --repo <usuario/repo> [--salida dbv-rust-course.rb]
//
// Lee la versión y el nombre de producto de `src-tauri/tauri.conf.json`, calcula el SHA-256 del `.dmg` real y escribe el
// cask. El cask va al repositorio `homebrew-<tap>` del autor (docs/PUBLICACION.md §3). SIN COMPROBAR: el nombre exacto del
// asset que GitHub asigna al `.dmg` (los espacios se cambian por puntos) y el `postflight` no se han probado con una
// Release real.
//
// @spec REQ-28

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ok = (value) => ({ ok: true, value });
const err = (error) => ({ ok: false, error });

export const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex');

/** Nombre que GitHub da a un asset subido: los espacios pasan a ser puntos. */
export const nombreAsset = (nombreFichero) => nombreFichero.replaceAll(' ', '.');

/** Texto del cask. `plantillaUrl` usa `#{version}`, que Homebrew expande, para no repetir la versión. */
export function generarCask({ token, nombre, version, sha, repo, fichero, identificador }) {
  const asset = nombreAsset(fichero).replaceAll(version, '#{version}');
  return `# Generado por scripts/publicar/cask.mjs. No lo edites a mano: vuelve a generarlo en cada versión.
cask "${token}" do
  version "${version}"
  sha256 "${sha}"

  url "https://github.com/${repo}/releases/download/v#{version}/${asset}"
  name "${nombre}"
  desc "Curso interactivo de Rust en español"
  homepage "https://github.com/${repo}"

  depends_on macos: ">= :big_sur"

  app "${nombre}.app"

  # La app no está firmada con un certificado de Apple Developer ni notarizada: macOS la pondría en cuarentena
  # y Gatekeeper la bloquearía. Este cask de un tap propio quita la marca de cuarentena tras instalar.
  postflight do
    system_command "/usr/bin/xattr",
                   args: ["-dr", "com.apple.quarantine", "#{appdir}/${nombre}.app"]
  end

  zap trash: [
    "~/Library/Application Support/${identificador}",
    "~/Library/WebKit/${identificador}",
    "~/Library/Caches/${identificador}",
  ]

  caveats <<~EOS
    ${nombre} no está firmada ni notarizada por Apple. Si macOS la bloquea al abrirla:
      xattr -cr "#{appdir}/${nombre}.app"
  EOS
end
`;
}

/** @spec REQ-28 */
export function crearCask({ dmg, repo, conf }) {
  let result = err(`no existe el .dmg: ${dmg}`);
  if (existsSync(dmg)) {
    result = /^[\w.-]+\/[\w.-]+$/.test(repo ?? '')
      ? ok(generarCask({
        token: 'dbv-rust-course', nombre: conf.productName, version: conf.version, repo,
        sha: sha256(readFileSync(dmg)), fichero: basename(dmg), identificador: conf.identifier,
      }))
      : err('--repo debe ser «usuario/repositorio»');
  }
  return result;
}

function principal(argv) {
  const opcion = (n, d) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : d);
  const conf = JSON.parse(readFileSync(resolve('src-tauri/tauri.conf.json'), 'utf8'));
  const hecho = crearCask({ dmg: resolve(opcion('--dmg', '')), repo: opcion('--repo', ''), conf });
  if (hecho.ok) writeFileSync(resolve(opcion('--salida', 'dbv-rust-course.rb')), hecho.value);
  console.log(hecho.ok ? 'cask: escrito' : `cask: ${hecho.error}`);
  return hecho.ok ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = principal(process.argv.slice(2));
