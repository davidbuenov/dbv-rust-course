// =============================================================================
// dbv-rust-course — Tests del detector de riesgos del código de la IA
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// @spec REQ-29, RNF-05

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

new Function('window', readFileSync(resolve(process.cwd(), 'src/practica/riesgos.js'), 'utf8'))(window);
const { detectar } = window.DBVRiesgos;

describe('detectar', () => {
  it('un programa corriente no tiene riesgos', () => {
    expect(detectar('fn main() {\n    let v = vec![1, 2, 3];\n    for x in &v { println!("{x}"); }\n}')).toEqual([]);
    expect(detectar('use std::collections::HashMap;\nfn main() { let mut m = HashMap::new(); m.insert(1, 2); }')).toEqual([]);
  });

  it('avisa de archivos, red, procesos, entorno y unsafe', () => {
    expect(detectar('fn main() { std::fs::remove_dir_all("/tmp/x").ok(); }')).toEqual(['archivos']);
    expect(detectar('use std::fs;\nfn main() {}')).toEqual(['archivos']);
    expect(detectar('use std::{io, fs};\nfn main() {}')).toEqual(['archivos']);
    expect(detectar('use std::fs::File;\nfn main() { let _ = File::open("x"); }')).toEqual(['archivos']);
    expect(detectar('use std::net::TcpStream;\nfn main() { let _ = TcpStream::connect("a:1"); }')).toEqual(['red']);
    expect(detectar('fn main() { std::process::Command::new("ls").status().ok(); }')).toEqual(['procesos']);
    expect(detectar('use std::process::exit;\nfn main() { exit(1); }')).toEqual(['procesos']);
    expect(detectar('fn main() { let _ = std::env::var("HOME"); }')).toEqual(['entorno']);
    expect(detectar('fn main() { unsafe { std::hint::unreachable_unchecked() } }')).toEqual(['unsafe']);
  });

  it('junta varios riesgos sin repetirlos, en orden fijo', () => {
    const codigo = 'use std::{fs, process::Command};\nfn main() { fs::read_to_string("a").ok(); Command::new("x"); unsafe {} unsafe {} }';
    expect(detectar(codigo)).toEqual(['archivos', 'procesos', 'unsafe']);
  });

  it('ignora lo que solo aparece en comentarios o en textos', () => {
    expect(detectar('// unsafe { } y std::fs::remove_file\nfn main() { println!("usa std::fs::File y unsafe"); }')).toEqual([]);
    expect(detectar('/* Command::new("rm") */ fn main() { let s = r#"std::env::var("X")"#; println!("{s}"); }')).toEqual([]);
  });

  it('no falla con entradas raras', () => {
    expect(detectar('')).toEqual([]);
    expect(detectar(null)).toEqual([]);
    expect(detectar(undefined)).toEqual([]);
  });
});
