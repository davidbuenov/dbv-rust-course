// =============================================================================
// dbv-rust-course — Tests de la preparación de MSIX y del cask de Homebrew
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// No prueban que Windows instale el MSIX ni que Homebrew acepte el cask: solo que los ficheros que se generan
// están completos y coherentes. Lo demás es «sin comprobar» (docs/PUBLICACION.md).
//
// @spec REQ-28

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { crearCask, generarCask, nombreAsset, sha256 } from '../../scripts/publicar/cask.mjs';
import { buscarMakeappx, nombresPaquete } from '../../scripts/publicar/empaquetar-msix.mjs';
import { ICONOS, leerIdentidad, prepararMsix, rellenarManifiesto, versionMsix } from '../../scripts/publicar/msix.mjs';

const PLANTILLA = resolve('packaging/msix/AppxManifest.template.xml');
let carpeta;
afterEach(() => { if (carpeta) rmSync(carpeta, { recursive: true, force: true }); carpeta = undefined; });
const nueva = () => { carpeta = mkdtempSync(join(tmpdir(), 'emp-')); return carpeta; };

describe('MSIX', () => {
  const identidad = { IDENTITY_NAME: '12345Autor.CursoDeRust', PUBLISHER: 'CN=ABCDEF-1234', PUBLISHER_DISPLAY_NAME: 'Autor & Co' };

  it('la versión de 3 números pasa a 4', () => {
    expect(versionMsix('0.1.0')).toEqual({ ok: true, value: '0.1.0.0' });
    expect(versionMsix('1.2.3.4').value).toBe('1.2.3.4');
    expect(versionMsix('1.2').ok).toBe(false);
    expect(versionMsix('1.2.x').ok).toBe(false);
  });

  it('el nombre del paquete lleva la versión, como en las aplicaciones hermanas', () => {
    expect(nombresPaquete('0.1.0').value).toEqual({ msix: 'dbv-rust-course_0.1.0.0_x64.msix', bundle: 'dbv-rust-course_0.1.0.0.msixbundle' });
    expect(nombresPaquete('0.1').ok).toBe(false);
  });

  it('la identidad sale del fichero y las variables de entorno mandan', () => {
    const fichero = join(nueva(), 'identidad.json');
    writeFileSync(fichero, JSON.stringify({ IDENTITY_NAME: 'a', PUBLISHER: 'CN=b' }));
    expect(leerIdentidad(fichero, { MSIX_PUBLISHER: 'CN=c' })).toEqual({ IDENTITY_NAME: 'a', PUBLISHER: 'CN=c' });
  });

  it('elige el makeappx del SDK más reciente', () => {
    const raiz = nueva();
    for (const v of ['10.0.9000.0', '10.0.26100.0']) { mkdirSync(join(raiz, v, 'x64'), { recursive: true }); writeFileSync(join(raiz, v, 'x64', 'makeappx.exe'), ''); }
    expect(buscarMakeappx(raiz)).toContain('10.0.26100.0');
    expect(buscarMakeappx(join(raiz, 'no-existe'))).toBeUndefined();
  });

  it('no inventa la identidad: sin datos falla y nombra los que faltan', () => {
    const r = rellenarManifiesto(readFileSync(PLANTILLA, 'utf8'), { VERSION: '0.1.0.0', DISPLAY_NAME: 'X', EXECUTABLE: 'x.exe' });
    expect(r.ok).toBe(false);
    expect(r.error).toContain('IDENTITY_NAME');
  });

  it('rellena la plantilla, escapa el XML y no deja marcadores', () => {
    const r = rellenarManifiesto(readFileSync(PLANTILLA, 'utf8'), { ...identidad, VERSION: '0.1.0.0', DISPLAY_NAME: 'Curso de Rust', EXECUTABLE: 'a.exe' });
    expect(r.ok).toBe(true);
    expect(r.value).toContain('Name="12345Autor.CursoDeRust"');
    expect(r.value).toContain('Autor &amp; Co');
    expect(r.value).not.toMatch(/\{\{/);
    expect(r.value).toContain('Executable="a.exe"');
  });

  it('prepara la carpeta con el exe, los iconos y el manifiesto', () => {
    const base = nueva();
    const iconos = join(base, 'iconos');
    mkdirSync(iconos);
    for (const i of ICONOS) writeFileSync(join(iconos, i), 'png');
    writeFileSync(join(base, 'app.exe'), 'exe');
    const r = prepararMsix({ exe: join(base, 'app.exe'), salida: join(base, 'out'), iconos, plantilla: PLANTILLA, identidad, version: '0.1.0', nombre: 'Curso de Rust' });
    expect(r.ok, r.error).toBe(true);
    for (const f of ['app.exe', 'AppxManifest.xml', 'Assets/StoreLogo.png', 'Assets/Square44x44Logo.png']) expect(existsSync(join(base, 'out', f)), f).toBe(true);
  });

  it('falla sin ejecutable o con iconos que faltan, sin crear nada', () => {
    const base = nueva();
    expect(prepararMsix({ exe: join(base, 'no.exe'), salida: join(base, 'out'), iconos: base, plantilla: PLANTILLA, identidad, version: '0.1.0', nombre: 'X' }).ok).toBe(false);
    writeFileSync(join(base, 'a.exe'), 'x');
    const r = prepararMsix({ exe: join(base, 'a.exe'), salida: join(base, 'out'), iconos: base, plantilla: PLANTILLA, identidad, version: '0.1.0', nombre: 'X' });
    expect(r.ok).toBe(false);
    expect(existsSync(join(base, 'out'))).toBe(false);
  });

  it('los iconos que pide el manifiesto existen en la carpeta de iconos del proyecto', () => {
    for (const i of ICONOS) expect(existsSync(resolve('src-tauri/icons', i)), i).toBe(true);
  });
});

describe('cask de Homebrew', () => {
  const conf = { productName: 'Curso de Rust', version: '0.1.0', identifier: 'com.ejemplo.curso' };

  it('GitHub cambia los espacios del nombre del asset por puntos', () => {
    expect(nombreAsset('Curso de Rust_0.1.0_universal.dmg')).toBe('Curso.de.Rust_0.1.0_universal.dmg');
  });

  it('el cask lleva la versión parametrizada, el sha del dmg y la app', () => {
    const base = nueva();
    const dmg = join(base, 'Curso de Rust_0.1.0_universal.dmg');
    writeFileSync(dmg, 'contenido');
    const r = crearCask({ dmg, repo: 'autor/repo', conf });
    expect(r.ok, r.error).toBe(true);
    expect(r.value).toContain(`sha256 "${sha256(Buffer.from('contenido'))}"`);
    expect(r.value).toContain('releases/download/v#{version}/Curso.de.Rust_#{version}_universal.dmg');
    expect(r.value).toContain('app "Curso de Rust.app"');
    expect(r.value).toContain('com.apple.quarantine');
    expect(r.value).toContain('cask "dbv-rust-course" do');
  });

  it('rechaza un repo mal escrito o un dmg inexistente', () => {
    const base = nueva();
    writeFileSync(join(base, 'a.dmg'), 'x');
    expect(crearCask({ dmg: join(base, 'a.dmg'), repo: 'sin-barra', conf }).ok).toBe(false);
    expect(crearCask({ dmg: join(base, 'no.dmg'), repo: 'a/b', conf }).ok).toBe(false);
    expect(generarCask({ token: 't', nombre: 'N', version: '1.0.0', sha: 's', repo: 'a/b', fichero: 'N_1.0.0.dmg', identificador: 'i' })).toContain('N_#{version}.dmg');
  });
});
