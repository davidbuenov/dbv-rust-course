// =============================================================================
// dbv-rust-course — Ejecutor local: compila y ejecuta el código del alumno con `rustc`
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// El código se escribe en una carpeta temporal propia, se compila con `rustc --edition 2024` y se ejecuta con el
// entorno vacío (para que un programa no vea las claves ni variables del usuario), un límite de tiempo y un límite de
// salida. Solo se ejecuta cuando el usuario pulsa Ejecutar (RNF-05).
//
// Entrada por teclado (REQ-22): un programa que nombra `stdin` se ejecuta en modo interactivo. Su salida se emite a
// medida que aparece (evento `runner-output`), el alumno le manda líneas con `runner_send_input` y puede cerrar la
// entrada. El límite de tiempo pasa a ser de INACTIVIDAD: se cuenta desde la última línea enviada (60 s) y hay un tope
// absoluto de 10 minutos. Un programa que no nombra `stdin` sigue sin entrada y con 10 s, como antes.
//
// Proyectos con crates (REQ-23): `run_cargo` escribe un `Cargo.toml` con las dependencias (nombre y versión validados,
// nunca texto libre), compila con `cargo build` (con red, solo tras el aviso de la interfaz) y ejecuta el binario con
// el mismo entorno vacío. Ojo: el `build.rs` de un crate se ejecuta durante la compilación con el entorno de `cargo`
// (HOME, PATH…): por eso la interfaz avisa antes de la primera descarga y nombra los crates.
//
// Límites conocidos: se mata el proceso del programa, no su árbol de procesos, y no hay aislamiento del sistema de
// ficheros: el código corre con los permisos del usuario.
//
// @spec REQ-10, REQ-22, REQ-23, RNF-05

use std::ffi::OsStr;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::atomic::{AtomicBool, AtomicU64, AtomicUsize, Ordering};
use std::sync::mpsc::{self, Receiver};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{Duration, Instant};

use serde::Serialize;
use tauri::Emitter;

/// Tamaño máximo del código que se acepta (el de un ejercicio cabe de sobra).
const MAX_CODE_BYTES: usize = 200 * 1024;
/// Cada cuánto se mira si el proceso ha terminado, se ha cancelado o se ha pasado de tiempo.
const POLL: Duration = Duration::from_millis(20);
/// Tras matar un proceso, lo que se espera a que sus lectores de salida terminen (un nieto puede mantener la tubería abierta).
const READER_GRACE: Duration = Duration::from_millis(500);
/// Una línea de entrada no puede pasar de esto, ni todas las de una ejecución de la suma de esto.
const MAX_INPUT_LINE: usize = 4 * 1024;
const MAX_INPUT_TOTAL: usize = 64 * 1024;
/// Como mucho, tantas dependencias en un proyecto.
const MAX_DEPENDENCIES: usize = 8;

/// Recibe lo que el programa escribe, a medida que lo escribe: `(flujo, texto)`, con flujo `stdout` o `stderr`.
pub type Sink = Arc<dyn Fn(&str, &str) + Send + Sync>;
/// Lo que recibe el texto de una sola tubería, en cuanto llega.
type Emit = Box<dyn Fn(&str) + Send>;

#[derive(Debug, Clone, Copy)]
pub struct Limits {
    pub compile: Duration,
    pub run: Duration,
    pub output_bytes: usize,
    /// Programa interactivo: tiempo sin que el alumno envíe nada antes de pararlo.
    pub idle: Duration,
    /// Programa interactivo: duración total máxima.
    pub max_run: Duration,
    /// Compilar un proyecto con crates (la primera vez descarga y compila las dependencias).
    pub cargo: Duration,
}

impl Default for Limits {
    fn default() -> Self {
        Self {
            compile: Duration::from_secs(30),
            run: Duration::from_secs(10),
            output_bytes: 64 * 1024,
            idle: Duration::from_secs(60),
            max_run: Duration::from_secs(600),
            cargo: Duration::from_secs(300),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Phase {
    Compile,
    Run,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RunResult {
    pub success: bool,
    pub phase: Phase,
    pub stdout: String,
    pub stderr: String,
    pub exit_code: Option<i32>,
    pub timed_out: bool,
    pub cancelled: bool,
    pub truncated: bool,
    /// Segundos del límite que se aplicó a la fase en la que terminó.
    pub limit_secs: u64,
    /// `true` si la salida del programa ya se envió en vivo (evento `runner-output`) y no hay que volver a pintarla.
    pub live: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RustcInfo {
    pub path: String,
    pub version: String,
}

/// Entrada estándar de un programa interactivo.
struct Input {
    stdin: Mutex<Option<ChildStdin>>,
    /// Última vez que el alumno envió algo (o empezó el programa): el límite de inactividad se cuenta desde aquí.
    last: Mutex<Instant>,
    sent: AtomicUsize,
}

impl Input {
    fn new() -> Self {
        Self { stdin: Mutex::new(None), last: Mutex::new(Instant::now()), sent: AtomicUsize::new(0) }
    }

    fn touch(&self) {
        if let Ok(mut last) = self.last.lock() {
            *last = Instant::now();
        }
    }

    fn since(&self) -> Instant {
        self.last.lock().map(|l| *l).unwrap_or_else(|_| Instant::now())
    }

    fn close(&self) {
        if let Ok(mut stdin) = self.stdin.lock() {
            *stdin = None;
        }
    }
}

/// Cómo se conecta un programa con el alumno en una ejecución.
#[derive(Default)]
struct Io {
    sink: Option<Sink>,
    input: Option<Arc<Input>>,
}

#[derive(Default)]
struct Shared {
    busy: AtomicBool,
    cancel: Mutex<Arc<AtomicBool>>,
    input: Mutex<Option<Arc<Input>>>,
}

/// Una ejecución a la vez, y la forma de cancelarla. Se clona barato (comparte el estado).
#[derive(Default, Clone)]
pub struct RunnerState {
    shared: Arc<Shared>,
}

/// Libera el «ocupado» y borra la carpeta temporal pase lo que pase.
struct RunGuard<'a> {
    state: &'a RunnerState,
    dir: PathBuf,
}

impl Drop for RunGuard<'_> {
    fn drop(&mut self) {
        if let Ok(mut slot) = self.state.shared.input.lock() {
            if let Some(input) = slot.take() {
                input.close();
            }
        }
        let _ = std::fs::remove_dir_all(&self.dir);
        self.state.shared.busy.store(false, Ordering::SeqCst);
    }
}

static COUNTER: AtomicU64 = AtomicU64::new(0);

// ─── Detección ─────────────────────────────────────────────────────────────────────────────────────

fn rustc_name() -> &'static str {
    tool_name("rustc")
}

fn tool_name(base: &'static str) -> &'static str {
    match (base, cfg!(windows)) {
        ("rustc", true) => "rustc.exe",
        ("cargo", true) => "cargo.exe",
        ("cargo", false) => "cargo",
        _ => "rustc",
    }
}

fn is_executable(path: &Path) -> bool {
    let mut result = false;
    if let Ok(meta) = path.metadata() {
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            result = meta.is_file() && meta.permissions().mode() & 0o111 != 0;
        }
        #[cfg(not(unix))]
        {
            result = meta.is_file();
        }
    }
    result
}

/// Carpetas donde buscar `rustc`: el `PATH` y los sitios habituales. Una app lanzada desde el Finder o el menú de
/// inicio no hereda el `PATH` de la terminal, así que sin los sitios habituales no encontraría nada.
pub fn candidate_dirs(path_var: Option<&OsStr>, home: Option<&Path>, cargo_home: Option<&Path>) -> Vec<PathBuf> {
    let mut dirs: Vec<PathBuf> = path_var.map(|p| std::env::split_paths(p).collect()).unwrap_or_default();
    if let Some(cargo) = cargo_home {
        dirs.push(cargo.join("bin"));
    }
    if let Some(home) = home {
        dirs.push(home.join(".cargo").join("bin"));
    }
    if cfg!(not(windows)) {
        dirs.extend(["/opt/homebrew/bin", "/usr/local/bin", "/usr/bin"].map(PathBuf::from));
    }
    dirs
}

/// Primer `rustc` ejecutable de las carpetas dadas.
pub fn find_rustc(dirs: &[PathBuf]) -> Option<PathBuf> {
    dirs.iter().map(|d| d.join(rustc_name())).find(|p| is_executable(p))
}

/// Primer `cargo` ejecutable de las carpetas dadas.
pub fn find_cargo(dirs: &[PathBuf]) -> Option<PathBuf> {
    dirs.iter().map(|d| d.join(tool_name("cargo"))).find(|p| is_executable(p))
}

fn search_dirs() -> Vec<PathBuf> {
    let path_var = std::env::var_os("PATH");
    let home = std::env::var_os("HOME").or_else(|| std::env::var_os("USERPROFILE")).map(PathBuf::from);
    let cargo_home = std::env::var_os("CARGO_HOME").map(PathBuf::from);
    candidate_dirs(path_var.as_deref(), home.as_deref(), cargo_home.as_deref())
}

fn system_rustc() -> Option<PathBuf> {
    find_rustc(&search_dirs())
}

fn system_cargo() -> Option<PathBuf> {
    find_cargo(&search_dirs())
}

// ─── Procesos ──────────────────────────────────────────────────────────────────────────────────────

/// Saca de `pending` el texto UTF-8 completo que ya haya. Una secuencia incompleta al final se deja para la
/// siguiente lectura; una inválida se sustituye por «�» y se salta, para no quedarse atascado.
fn take_text(pending: &mut Vec<u8>) -> String {
    let mut text = String::new();
    loop {
        match std::str::from_utf8(pending) {
            Ok(valid) => {
                text.push_str(valid);
                pending.clear();
                break;
            }
            Err(e) => {
                let good = e.valid_up_to();
                text.push_str(&String::from_utf8_lossy(&pending[..good]));
                match e.error_len() {
                    Some(bad) => {
                        text.push('\u{FFFD}');
                        pending.drain(..good + bad);
                    }
                    None => {
                        pending.drain(..good);
                        break;
                    }
                }
            }
        }
    }
    text
}

/// Lee una tubería hasta el final guardando como mucho `cap` bytes; lo que sobra se descarta (para no bloquear al hijo).
/// Con `emit`, además, entrega el texto en cuanto llega (también hasta `cap`).
fn drain<R: Read + Send + 'static>(mut reader: R, cap: usize, emit: Option<Emit>) -> Receiver<(Vec<u8>, bool)> {
    let (tx, rx) = mpsc::channel();
    thread::spawn(move || {
        let mut kept = Vec::new();
        let mut pending = Vec::new();
        let mut truncated = false;
        let mut chunk = [0u8; 8192];
        loop {
            match reader.read(&mut chunk) {
                Ok(0) | Err(_) => break,
                Ok(n) => {
                    let room = cap.saturating_sub(kept.len());
                    let taken = n.min(room);
                    kept.extend_from_slice(&chunk[..taken]);
                    truncated |= n > room;
                    if let Some(emit) = &emit {
                        pending.extend_from_slice(&chunk[..taken]);
                        let text = take_text(&mut pending);
                        if !text.is_empty() {
                            emit(&text);
                        }
                    }
                }
            }
        }
        let _ = tx.send((kept, truncated));
    });
    rx
}

struct Outcome {
    status: Option<i32>,
    stdout: String,
    stderr: String,
    timed_out: bool,
    cancelled: bool,
    truncated: bool,
}

fn collect(rx: &Receiver<(Vec<u8>, bool)>) -> (String, bool) {
    match rx.recv_timeout(READER_GRACE) {
        Ok((bytes, truncated)) => (String::from_utf8_lossy(&bytes).into_owned(), truncated),
        Err(_) => (String::new(), false),
    }
}

/// Cuánto esperar a un proceso. Sin `input`, `limit` se cuenta desde que empieza; con `input` (programa interactivo),
/// desde la última línea que el alumno le envió, y `hard` es el tope absoluto desde el principio.
#[derive(Clone, Copy)]
struct Wait {
    limit: Duration,
    hard: Duration,
}

fn emitter(sink: Option<&Sink>, stream: &'static str) -> Option<Emit> {
    sink.map(|sink| {
        let sink = Arc::clone(sink);
        Box::new(move |text: &str| sink(stream, text)) as Emit
    })
}

/// Espera a un proceso ya lanzado, con tiempo límite y cancelación.
fn wait_limited(mut child: Child, wait: Wait, cap: usize, cancel: &AtomicBool, io: &Io) -> Result<Outcome, String> {
    let out = child.stdout.take().map(|s| drain(s, cap, emitter(io.sink.as_ref(), "stdout")));
    let err = child.stderr.take().map(|s| drain(s, cap, emitter(io.sink.as_ref(), "stderr")));
    let started = Instant::now();
    let mut timed_out = false;
    let mut cancelled = false;
    let mut status = None;
    let mut failure = None;
    loop {
        match child.try_wait() {
            Ok(Some(done)) => {
                status = Some(done.code().unwrap_or(-1));
                break;
            }
            Ok(None) => {}
            Err(e) => {
                failure = Some(format!("no se pudo vigilar el proceso: {e}"));
                break;
            }
        }
        cancelled = cancel.load(Ordering::SeqCst);
        let since = io.input.as_ref().map_or(started, |input| input.since());
        timed_out = since.elapsed() >= wait.limit || started.elapsed() >= wait.hard;
        if cancelled || timed_out {
            let _ = child.kill();
            let _ = child.wait();
            break;
        }
        thread::sleep(POLL);
    }
    let (stdout, cut_out) = out.as_ref().map(collect).unwrap_or_default();
    let (stderr, cut_err) = err.as_ref().map(collect).unwrap_or_default();
    match failure {
        Some(message) => Err(message),
        None => Ok(Outcome { status, stdout, stderr, timed_out, cancelled, truncated: cut_out || cut_err }),
    }
}

/// ¿El programa lee del teclado? Entonces se ejecuta en modo interactivo (REQ-22).
pub fn wants_input(code: &str) -> bool {
    code.contains("stdin")
}

fn piped(command: &mut Command) -> &mut Command {
    command.stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::piped())
}

// ─── Ejecución ─────────────────────────────────────────────────────────────────────────────────────

fn program_name() -> &'static str {
    if cfg!(windows) { "programa.exe" } else { "programa" }
}

/// Entorno mínimo del programa del alumno: nada del entorno del usuario (claves, tokens, rutas privadas).
fn sandbox_env(command: &mut Command) -> &mut Command {
    command.env_clear();
    if let Some(root) = std::env::var_os("SYSTEMROOT") {
        command.env("SYSTEMROOT", root);
    }
    command
}

fn failed(built: Outcome, phase: Phase, limit: Duration) -> RunResult {
    RunResult {
        success: false,
        phase,
        stdout: built.stdout,
        stderr: built.stderr,
        exit_code: built.status,
        timed_out: built.timed_out,
        cancelled: built.cancelled,
        truncated: built.truncated,
        limit_secs: limit.as_secs(),
        live: false,
    }
}

/// Ejecuta el programa ya compilado, con el entorno vacío. Interactivo si `io.input` existe.
fn execute_program(dir: &Path, program: &Path, limits: Limits, cancel: &AtomicBool, io: &Io) -> Result<RunResult, String> {
    let mut execute = Command::new(program);
    piped(sandbox_env(&mut execute)).current_dir(dir);
    if io.input.is_some() {
        execute.stdin(Stdio::piped());
    }
    let mut child = execute.spawn().map_err(|e| format!("no se pudo lanzar el programa: {e}"))?;
    if let Some(input) = &io.input {
        if let Ok(mut slot) = input.stdin.lock() {
            *slot = child.stdin.take();
        }
        input.touch();
    }
    let wait = if io.input.is_some() { Wait { limit: limits.idle, hard: limits.max_run } } else { Wait { limit: limits.run, hard: limits.run } };
    let ran = wait_limited(child, wait, limits.output_bytes, cancel, io);
    if let Some(input) = &io.input {
        input.close();
    }
    let ran = ran?;
    Ok(RunResult {
        success: ran.status == Some(0),
        phase: Phase::Run,
        stdout: ran.stdout,
        stderr: ran.stderr,
        exit_code: ran.status,
        timed_out: ran.timed_out,
        cancelled: ran.cancelled,
        truncated: ran.truncated,
        limit_secs: wait.limit.as_secs(),
        live: io.sink.is_some(),
    })
}

/// Compila y ejecuta (o, con `tests`, compila con `--test` y pasa los tests). No usa el estado compartido: lo hace
/// [`run`], que garantiza una ejecución a la vez.
fn run_in(dir: &Path, rustc: &Path, code: &str, tests: bool, limits: Limits, cancel: &AtomicBool, io: &Io) -> Result<RunResult, String> {
    let source = dir.join("main.rs");
    let program = dir.join(program_name());
    std::fs::write(&source, code).map_err(|e| format!("no se pudo escribir el código: {e}"))?;

    let mut compile = Command::new(rustc);
    compile.arg("--edition").arg("2024").arg("--color").arg("never").arg("-o").arg(&program).arg(&source).current_dir(dir);
    if tests {
        compile.arg("--test");
    }
    let child = piped(&mut compile).spawn().map_err(|e| format!("no se pudo lanzar rustc: {e}"))?;
    let built = wait_limited(child, Wait { limit: limits.compile, hard: limits.compile }, limits.output_bytes, cancel, &Io::default())?;

    if built.status == Some(0) {
        execute_program(dir, &program, limits, cancel, io)
    } else {
        Ok(failed(built, Phase::Compile, limits.compile))
    }
}

// ─── Proyectos con crates (REQ-23) ─────────────────────────────────────────────────────────────────

/// Un crate de las dependencias: nombre y versión, ya validados.
#[derive(Debug, Clone, PartialEq, Eq, serde::Deserialize)]
pub struct Dependency {
    pub name: String,
    pub version: String,
}

fn valid_crate_name(name: &str) -> bool {
    let mut chars = name.chars();
    let first_ok = chars.next().is_some_and(|c| c.is_ascii_alphabetic());
    first_ok && name.len() <= 64 && name.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
}

/// Versión en la forma de Cargo («0.10», «1.2.3», «^1.2», «=1.0.0»), sin nada más que números, puntos y un operador.
fn valid_version(version: &str) -> bool {
    let body = version.strip_prefix(['^', '~', '=']).unwrap_or(version);
    !body.is_empty()
        && body.len() <= 32
        && body.chars().next().is_some_and(|c| c.is_ascii_digit())
        && body.chars().all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '-' || c == '+')
}

/// `Cargo.toml` del proyecto. Falla si algo no es un nombre o una versión corrientes: el texto de las dependencias
/// nunca se copia tal cual al fichero.
pub fn cargo_manifest(dependencies: &[Dependency]) -> Result<String, String> {
    if dependencies.len() > MAX_DEPENDENCIES {
        return Err(format!("demasiadas dependencias (máximo {MAX_DEPENDENCIES})"));
    }
    let mut manifest = String::from("[package]\nname = \"programa\"\nversion = \"0.0.0\"\nedition = \"2024\"\n\n[dependencies]\n");
    for d in dependencies {
        if !valid_crate_name(&d.name) {
            return Err(format!("nombre de crate no válido: «{}»", d.name));
        }
        if !valid_version(&d.version) {
            return Err(format!("versión no válida para «{}»: «{}»", d.name, d.version));
        }
        manifest.push_str(&format!("{} = \"{}\"\n", d.name, d.version));
    }
    Ok(manifest)
}

/// Variables que `cargo` necesita para funcionar (encontrar `rustup`, el registro y el enlazador). En Windows, rustc
/// localiza el `link.exe` de Visual Studio con `ProgramData` (instancias registradas) y `ProgramFiles(x86)` (vswhere):
/// sin ellas falla con «linker `link.exe` not found». El programa del alumno no recibe ninguna: se ejecuta con
/// [`sandbox_env`].
const CARGO_ENV: [&str; 18] = [
    "PATH", "HOME", "USERPROFILE", "CARGO_HOME", "RUSTUP_HOME", "SYSTEMROOT", "TEMP", "TMP", "TMPDIR", "APPDATA", "LOCALAPPDATA",
    "WINDIR", "SYSTEMDRIVE", "COMSPEC", "PATHEXT", "PROGRAMDATA", "PROGRAMFILES", "PROGRAMFILES(X86)",
];

fn cargo_env(command: &mut Command) -> &mut Command {
    command.env_clear();
    for key in CARGO_ENV {
        if let Some(value) = std::env::var_os(key) {
            command.env(key, value);
        }
    }
    command
}

/// Compila con `cargo build` (descargando los crates) y ejecuta el binario. El aviso previo es cosa de la interfaz.
fn run_cargo_in(dir: &Path, cargo: &Path, code: &str, dependencies: &[Dependency], limits: Limits, cancel: &AtomicBool, io: &Io) -> Result<RunResult, String> {
    let manifest = cargo_manifest(dependencies)?;
    let src = dir.join("src");
    std::fs::create_dir_all(&src).map_err(|e| format!("no se pudo crear la carpeta del proyecto: {e}"))?;
    std::fs::write(dir.join("Cargo.toml"), manifest).map_err(|e| format!("no se pudo escribir Cargo.toml: {e}"))?;
    std::fs::write(src.join("main.rs"), code).map_err(|e| format!("no se pudo escribir el código: {e}"))?;

    let mut build = Command::new(cargo);
    cargo_env(&mut build).arg("build").arg("--quiet").arg("--color").arg("never").arg("--manifest-path").arg(dir.join("Cargo.toml")).current_dir(dir);
    let child = piped(&mut build).spawn().map_err(|e| format!("no se pudo lanzar cargo: {e}"))?;
    let built = wait_limited(child, Wait { limit: limits.cargo, hard: limits.cargo }, limits.output_bytes, cancel, &Io::default())?;
    if built.status == Some(0) {
        execute_program(dir, &dir.join("target").join("debug").join(program_name()), limits, cancel, io)
    } else {
        Ok(failed(built, Phase::Compile, limits.cargo))
    }
}

/// Quita el prefijo «verbatim» de Windows (`\\?\` y `\\?\UNC\`) que deja `canonicalize`: `rustc` y los programas del
/// alumno trabajan mejor con la ruta normal.
fn strip_verbatim(path: PathBuf) -> PathBuf {
    let text = path.to_string_lossy().into_owned();
    if let Some(rest) = text.strip_prefix(r"\\?\UNC\") {
        PathBuf::from(format!(r"\\{rest}"))
    } else if let Some(rest) = text.strip_prefix(r"\\?\") {
        PathBuf::from(rest)
    } else {
        path
    }
}

/// Ruta física real de una carpeta ya creada. Bajo MSIX (Microsoft Store) `%TEMP%` está virtualizado: la app y el
/// proceso hijo tienen que ver exactamente la misma ruta, la que devuelve `canonicalize` (MARKETPLACE_PUBLISHING.md §7.1).
fn physical_path(path: &Path) -> PathBuf {
    strip_verbatim(std::fs::canonicalize(path).unwrap_or_else(|_| path.to_path_buf()))
}

/// Una ejecución completa: guarda de «una a la vez», carpeta temporal propia y limpieza al terminar.
pub fn run(state: &RunnerState, rustc: &Path, code: &str, tests: bool, limits: Limits, sink: Option<Sink>) -> Result<RunResult, String> {
    run_under(&std::env::temp_dir(), state, Job::Rustc { rustc, code, tests }, limits, sink)
}

/// Igual que [`run`] pero con un proyecto de `cargo` y sus crates (REQ-23).
pub fn run_cargo(state: &RunnerState, cargo: &Path, code: &str, dependencies: &[Dependency], limits: Limits, sink: Option<Sink>) -> Result<RunResult, String> {
    run_under(&std::env::temp_dir(), state, Job::Cargo { cargo, code, dependencies }, limits, sink)
}

// ─── Comprobar sin ejecutar (REQ-29) ───────────────────────────────────────────────────────────────

/// Lo que se rechaza en el código que manda una IA para COMPROBARLO. Estas macros y atributos leen ficheros o variables
/// de entorno al compilar (`include_str!("/etc/passwd")`) y `asm!` puede incluir ficheros al ensamblar. Se busca en el
/// texto sin espacios, así que `include_str !  (…)` tampoco pasa.
const CHECK_FORBIDDEN: [&str; 8] = ["include!", "include_str!", "include_bytes!", "env!", "option_env!", "#[path", "#![path", "asm!"];

/// La primera construcción prohibida que aparece en `code`, si hay alguna.
pub fn forbidden_for_check(code: &str) -> Option<&'static str> {
    let compact: String = code.split_whitespace().collect();
    CHECK_FORBIDDEN.iter().copied().find(|word| compact.contains(word)).or_else(|| (compact.contains("cfg_attr(") && compact.contains("path=")).then_some("cfg_attr(path = …)"))
}

/// Resultado de compilar o pasar clippy sin ejecutar el programa.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CheckResult {
    pub ok: bool,
    /// `rustc` o `clippy`.
    pub tool: &'static str,
    pub diagnostics: String,
    pub timed_out: bool,
    pub truncated: bool,
}

/// Las herramientas de Rust encontradas en el equipo.
pub struct Toolchain {
    pub rustc: PathBuf,
    pub clippy: Option<PathBuf>,
}

fn clippy_name() -> &'static str {
    if cfg!(windows) { "clippy-driver.exe" } else { "clippy-driver" }
}

/// `rustc` y, si está, `clippy-driver`, buscados en los mismos sitios que usa el ejecutor.
pub fn locate_toolchain() -> Option<Toolchain> {
    let dirs = search_dirs();
    let rustc = find_rustc(&dirs)?;
    let clippy = dirs.iter().map(|d| d.join(clippy_name())).find(|p| is_executable(p));
    Some(Toolchain { rustc, clippy })
}

/// Carpeta raíz de la instalación de Rust: `clippy-driver` la necesita y, sin entorno, no la encuentra solo.
fn sysroot_of(rustc: &Path) -> Option<String> {
    let out = Command::new(rustc).arg("--print").arg("sysroot").stdin(Stdio::null()).output().ok()?;
    let text = String::from_utf8_lossy(&out.stdout).trim().to_string();
    (out.status.success() && !text.is_empty()).then_some(text)
}

/// Entorno mínimo para comprobar: lo justo para que un `rustc` de rustup (un reenviador) encuentre su toolchain. Con
/// `env!`/`option_env!` rechazados, el código que se comprueba no puede leer nada de aquí.
fn check_env(command: &mut Command) -> &mut Command {
    sandbox_env(command);
    for key in ["PATH", "HOME", "USERPROFILE", "RUSTUP_HOME", "CARGO_HOME", "RUSTUP_TOOLCHAIN", "TMPDIR", "TEMP", "TMP"] {
        if let Some(value) = std::env::var_os(key) {
            command.env(key, value);
        }
    }
    command
}

struct DirGuard(PathBuf);

impl Drop for DirGuard {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

/// Una comprobación a la vez: no compite con el alumno por la CPU ni se pisa con otras de la IA.
static CHECK_LOCK: Mutex<()> = Mutex::new(());

/// Comprueba un programa con `rustc` (o clippy) SIN ejecutarlo: solo metadatos (`--emit=metadata`, ni binario ni enlazado),
/// en una carpeta temporal vacía, con entorno mínimo, límite de tiempo y de salida.
///
/// @spec REQ-29
pub fn check_code(tools: &Toolchain, code: &str, with_clippy: bool, limits: Limits) -> Result<CheckResult, String> {
    check_code_with(tools, code, with_clippy, limits, &[])
}

/// Como [`check_code`], con argumentos extra para el compilador (solo constantes de este fichero, nunca del alumno).
fn check_code_with(tools: &Toolchain, code: &str, with_clippy: bool, limits: Limits, extra: &[&str]) -> Result<CheckResult, String> {
    if code.len() > MAX_CODE_BYTES {
        return Err(format!("el código es demasiado grande (más de {} KB)", MAX_CODE_BYTES / 1024));
    }
    if let Some(word) = forbidden_for_check(code) {
        return Err(format!("el código usa `{word}`, que no se admite al comprobar: lee ficheros o variables del equipo al compilar"));
    }
    let program = if with_clippy { tools.clippy.as_ref().ok_or("clippy no está instalado en este equipo")? } else { &tools.rustc };
    let sysroot = if with_clippy { Some(sysroot_of(&tools.rustc).ok_or("no se pudo localizar la instalación de Rust")?) } else { None };

    let _turn = CHECK_LOCK.lock().unwrap_or_else(|e| e.into_inner());
    let dir = std::env::temp_dir().join(format!("dbv-rust-course-check-{}-{}", std::process::id(), COUNTER.fetch_add(1, Ordering::SeqCst)));
    std::fs::create_dir_all(&dir).map_err(|e| format!("no se pudo crear la carpeta temporal: {e}"))?;
    let guard = DirGuard(dir);
    let dir = physical_path(&guard.0);
    let source = dir.join("main.rs");
    std::fs::write(&source, code).map_err(|e| format!("no se pudo escribir el código: {e}"))?;

    let mut command = Command::new(program);
    command.args(["--edition", "2024", "--color", "never", "--crate-type", "bin", "--crate-name", "comprobar", "--emit=metadata", "--out-dir"]).arg(&dir);
    if let Some(root) = &sysroot {
        command.arg("--sysroot").arg(root);
    }
    command.args(extra);
    command.arg(&source).current_dir(&dir);
    let child = piped(check_env(&mut command)).spawn().map_err(|e| format!("no se pudo lanzar la comprobación: {e}"))?;
    let outcome = wait_limited(child, Wait { limit: limits.compile, hard: limits.compile }, limits.output_bytes, &AtomicBool::new(false), &Io::default())?;
    let text = [outcome.stderr.trim(), outcome.stdout.trim()].into_iter().filter(|part| !part.is_empty()).collect::<Vec<_>>().join("\n");
    // La IA no necesita saber dónde está la carpeta temporal del alumno: los diagnósticos hablan de `main.rs`.
    let text = [dir.to_string_lossy().into_owned(), guard.0.to_string_lossy().into_owned()].iter().fold(text, |acc, root| acc.replace(&format!("{root}{}", std::path::MAIN_SEPARATOR), ""));
    Ok(CheckResult { ok: outcome.status == Some(0), tool: if with_clippy { "clippy" } else { "rustc" }, diagnostics: text, timed_out: outcome.timed_out, truncated: outcome.truncated })
}

/// Comprueba que un programa con sus tests compila en modo test (`--test`, solo metadatos, sin ejecutar nada).
/// @spec REQ-37
pub fn check_tests(tools: &Toolchain, code: &str, limits: Limits) -> Result<CheckResult, String> {
    check_code_with(tools, code, false, limits, &["--test"])
}

/// Código de un ejercicio listo para clippy: sin `main` (muchos ejercicios son solo funciones) se añade uno vacío al
/// final, así no cambian los números de línea de los avisos. @spec REQ-33
pub fn exercise_for_clippy(code: &str) -> String {
    if code.contains("fn main") { code.to_string() } else { format!("{code}\n\nfn main() {{}}\n") }
}

/// Sugerencias de clippy para el código de un ejercicio ya resuelto, sin ejecutar nada (misma comprobación aislada
/// que la herramienta MCP `revisar_con_clippy`). Las funciones sin usar no se avisan: en un ejercicio las usan los
/// tests, que aquí no se compilan. @spec REQ-33
pub fn clippy_exercise(tools: &Toolchain, code: &str, limits: Limits) -> Result<CheckResult, String> {
    check_code_with(tools, &exercise_for_clippy(code), true, limits, &["-A", "dead_code"])
}

enum Job<'a> {
    Rustc { rustc: &'a Path, code: &'a str, tests: bool },
    Cargo { cargo: &'a Path, code: &'a str, dependencies: &'a [Dependency] },
}

impl Job<'_> {
    fn code(&self) -> &str {
        match self {
            Job::Rustc { code, .. } | Job::Cargo { code, .. } => code,
        }
    }

    fn interactive(&self) -> bool {
        match self {
            Job::Rustc { code, tests, .. } => !tests && wants_input(code),
            Job::Cargo { code, .. } => wants_input(code),
        }
    }
}

/// Igual que [`run`], con la carpeta base de las temporales elegida (los tests usan una propia).
fn run_under(base: &Path, state: &RunnerState, job: Job<'_>, limits: Limits, sink: Option<Sink>) -> Result<RunResult, String> {
    if job.code().len() > MAX_CODE_BYTES {
        return Err(format!("el código es demasiado grande (más de {} KB)", MAX_CODE_BYTES / 1024));
    }
    if state.shared.busy.swap(true, Ordering::SeqCst) {
        return Err("ya hay una ejecución en curso".to_string());
    }
    let cancel = Arc::new(AtomicBool::new(false));
    if let Ok(mut slot) = state.shared.cancel.lock() {
        *slot = Arc::clone(&cancel);
    }
    let input = job.interactive().then(|| Arc::new(Input::new()));
    if let Ok(mut slot) = state.shared.input.lock() {
        *slot = input.clone();
    }
    // El flujo en vivo solo tiene sentido si hay entrada: sin ella, el resultado final ya lo trae todo.
    let io = Io { sink: if input.is_some() { sink } else { None }, input };
    let dir = base.join(format!("dbv-rust-course-{}-{}", std::process::id(), COUNTER.fetch_add(1, Ordering::SeqCst)));
    let guard = RunGuard { state, dir };
    let prepared = std::fs::create_dir_all(&guard.dir).map_err(|e| format!("no se pudo crear la carpeta temporal: {e}"));
    prepared.and_then(|()| {
        let dir = physical_path(&guard.dir);
        match job {
            Job::Rustc { rustc, code, tests } => run_in(&dir, rustc, code, tests, limits, &cancel, &io),
            Job::Cargo { cargo, code, dependencies } => run_cargo_in(&dir, cargo, code, dependencies, limits, &cancel, &io),
        }
    })
}

/// Envía una línea al programa interactivo en curso (REQ-22).
pub fn send_input(state: &RunnerState, text: &str) -> Result<(), String> {
    if text.len() > MAX_INPUT_LINE {
        return Err(format!("la línea es demasiado larga (más de {} KB)", MAX_INPUT_LINE / 1024));
    }
    if text.contains(['\n', '\r']) {
        return Err("una línea no puede contener saltos de línea".to_string());
    }
    let input = state.shared.input.lock().ok().and_then(|slot| slot.clone()).ok_or_else(|| "no hay ningún programa esperando entrada".to_string())?;
    if input.sent.load(Ordering::SeqCst) + text.len() + 1 > MAX_INPUT_TOTAL {
        return Err("se superó la entrada máxima de una ejecución".to_string());
    }
    let mut slot = input.stdin.lock().map_err(|_| "la entrada del programa no está disponible".to_string())?;
    let stdin = slot.as_mut().ok_or_else(|| "la entrada del programa ya está cerrada".to_string())?;
    stdin
        .write_all(text.as_bytes())
        .and_then(|()| stdin.write_all(b"\n"))
        .and_then(|()| stdin.flush())
        .map_err(|e| format!("no se pudo enviar la entrada: {e}"))?;
    input.sent.fetch_add(text.len() + 1, Ordering::SeqCst);
    input.touch();
    Ok(())
}

/// Cierra la entrada del programa interactivo (el equivalente a Ctrl+D): `read_line` devuelve 0.
pub fn close_input(state: &RunnerState) {
    if let Ok(slot) = state.shared.input.lock() {
        if let Some(input) = slot.as_ref() {
            input.close();
        }
    }
}

/// Pide que termine la ejecución en curso, si la hay.
pub fn cancel(state: &RunnerState) {
    if let Ok(slot) = state.shared.cancel.lock() {
        slot.store(true, Ordering::SeqCst);
    }
}

// ─── Comandos de Tauri ─────────────────────────────────────────────────────────────────────────────

/// `rustc` del equipo y su versión, o `null` si no hay ninguno.
#[tauri::command]
pub async fn runner_detect() -> Result<Option<RustcInfo>, String> {
    tauri::async_runtime::spawn_blocking(|| {
        system_rustc().and_then(|path| {
            let mut command = Command::new(&path);
            command.arg("--version");
            let output = command.output().ok()?;
            let version = String::from_utf8_lossy(&output.stdout).trim().to_string();
            output.status.success().then(|| RustcInfo { path: path.to_string_lossy().into_owned(), version })
        })
    })
    .await
    .map_err(|e| e.to_string())
}

/// `E` seguida de exactamente cuatro dígitos (`E0382`): lo único que se pasa a `rustc --explain`. @spec REQ-32
pub fn valid_error_code(code: &str) -> bool {
    code.len() == 5 && code.starts_with('E') && code[1..].bytes().all(|b| b.is_ascii_digit())
}

/// Tope del texto de una explicación (las más largas de `rustc --explain` rondan los 10 KB).
const MAX_EXPLAIN: usize = 64 * 1024;

/// Explicación oficial de un código de error: `Ok(None)` si `rustc` no lo conoce. Sin red: el texto viene con la
/// instalación de Rust. Mismo entorno mínimo que `cargo` (rustup necesita PATH y sus carpetas). @spec REQ-32
pub fn explain_code(rustc: &Path, code: &str) -> Result<Option<String>, String> {
    if !valid_error_code(code) {
        return Err(format!("código de error no válido: «{code}»"));
    }
    let mut command = Command::new(rustc);
    let output = cargo_env(&mut command).arg("--explain").arg(code).stdin(Stdio::null()).output().map_err(|e| format!("no se pudo ejecutar rustc: {e}"))?;
    let mut text = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if text.len() > MAX_EXPLAIN {
        let mut end = MAX_EXPLAIN;
        while !text.is_char_boundary(end) {
            end -= 1;
        }
        text.truncate(end);
    }
    Ok((output.status.success() && !text.is_empty()).then_some(text))
}

/// `rustc --explain <código>` con el `rustc` del equipo. Error si no hay Rust (la interfaz enlaza el índice oficial).
#[tauri::command]
pub async fn runner_explain(code: String) -> Result<Option<String>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let rustc = system_rustc().ok_or_else(|| "no hay rustc en este equipo".to_string())?;
        explain_code(&rustc, &code)
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Clippy sobre el código del alumno (REQ-33). Errores fijos para la interfaz: `sin-rust` y `sin-clippy`.
#[tauri::command]
pub async fn runner_clippy(code: String) -> Result<CheckResult, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let tools = locate_toolchain().ok_or_else(|| "sin-rust".to_string())?;
        if tools.clippy.is_none() {
            return Err("sin-clippy".to_string());
        }
        clippy_exercise(&tools, &code, Limits::default())
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Lo que se emite al frontend mientras un programa interactivo escribe.
#[derive(Clone, Serialize)]
struct OutputEvent {
    stream: String,
    text: String,
}

fn event_sink(app: tauri::AppHandle) -> Sink {
    Arc::new(move |stream: &str, text: &str| {
        let _ = app.emit("runner-output", OutputEvent { stream: stream.to_string(), text: text.to_string() });
    })
}

/// Compila y ejecuta el código del alumno (o sus tests).
#[tauri::command]
pub async fn runner_run(app: tauri::AppHandle, state: tauri::State<'_, RunnerState>, code: String, tests: bool) -> Result<RunResult, String> {
    let rustc = system_rustc().ok_or_else(|| "no se encontró rustc en este equipo".to_string())?;
    let state = state.inner().clone();
    let sink = event_sink(app);
    tauri::async_runtime::spawn_blocking(move || run(&state, &rustc, &code, tests, Limits::default(), Some(sink)))
    .await
    .map_err(|e| e.to_string())?
}

/// Compila y ejecuta un proyecto con crates (REQ-23). La interfaz ya ha pedido permiso a quien lo usa.
#[tauri::command]
pub async fn runner_run_cargo(app: tauri::AppHandle, state: tauri::State<'_, RunnerState>, code: String, dependencies: Vec<Dependency>) -> Result<RunResult, String> {
    let cargo = system_cargo().ok_or_else(|| "no se encontró cargo en este equipo".to_string())?;
    let state = state.inner().clone();
    let sink = event_sink(app);
    tauri::async_runtime::spawn_blocking(move || run_cargo(&state, &cargo, &code, &dependencies, Limits::default(), Some(sink)))
    .await
    .map_err(|e| e.to_string())?
}

/// `true` si hay `cargo` en este equipo (los proyectos con crates lo necesitan).
#[tauri::command]
pub fn runner_has_cargo() -> bool {
    system_cargo().is_some()
}

/// Envía una línea de entrada al programa en curso.
#[tauri::command]
pub fn runner_send_input(state: tauri::State<'_, RunnerState>, text: String) -> Result<(), String> {
    send_input(state.inner(), &text)
}

/// Cierra la entrada del programa en curso.
#[tauri::command]
pub fn runner_close_input(state: tauri::State<'_, RunnerState>) {
    close_input(state.inner());
}

/// Detiene la ejecución en curso.
#[tauri::command]
pub fn runner_cancel(state: tauri::State<'_, RunnerState>) {
    cancel(state.inner());
}

#[cfg(test)]
mod tests {
    use super::*;

    /// `rustc` del equipo, o `None` (y el test se omite: el CI lo instala, un equipo sin Rust no puede ejecutarlos).
    fn rustc() -> Option<PathBuf> {
        let found = system_rustc();
        if found.is_none() {
            eprintln!("sin rustc: se omite el test");
        }
        found
    }

    fn quick() -> Limits {
        Limits { compile: Duration::from_secs(60), run: Duration::from_secs(2), output_bytes: 4 * 1024, idle: Duration::from_secs(30), max_run: Duration::from_secs(60), cargo: Duration::from_secs(120) }
    }

    fn go(code: &str, tests: bool, limits: Limits) -> Option<Result<RunResult, String>> {
        rustc().map(|r| run(&RunnerState::default(), &r, code, tests, limits, None))
    }

    #[test]
    fn runs_a_program_and_returns_its_output() {
        if let Some(r) = go("fn main() { println!(\"hola\"); }", false, quick()) {
            let r = r.unwrap();
            assert!(r.success && r.phase == Phase::Run);
            assert_eq!(r.stdout, "hola\n");
        }
    }

    #[test]
    fn a_compile_error_returns_the_compiler_message() {
        let code = "fn main() { let s = String::from(\"a\"); let t = s; println!(\"{s}\"); }";
        if let Some(r) = go(code, false, quick()) {
            let r = r.unwrap();
            assert!(!r.success && r.phase == Phase::Compile);
            assert!(r.stderr.contains("E0382"), "{}", r.stderr);
        }
    }

    #[test]
    fn a_panic_is_a_failed_run_with_its_message() {
        if let Some(r) = go("fn main() { panic!(\"boom\"); }", false, quick()) {
            let r = r.unwrap();
            assert!(!r.success && r.phase == Phase::Run);
            assert_eq!(r.exit_code, Some(101));
            assert!(r.stderr.contains("boom"));
        }
    }

    #[test]
    fn an_infinite_loop_is_stopped_by_the_time_limit() {
        let limits = Limits { run: Duration::from_secs(1), ..quick() };
        let started = Instant::now();
        if let Some(r) = go("fn main() { loop {} }", false, limits) {
            let r = r.unwrap();
            assert!(r.timed_out && !r.success);
            assert!(started.elapsed() < Duration::from_secs(30));
        }
    }

    #[test]
    fn too_much_output_is_cut_and_flagged() {
        let code = "fn main() { for _ in 0..100000 { println!(\"0123456789\"); } }";
        if let Some(r) = go(code, false, quick()) {
            let r = r.unwrap();
            assert!(r.truncated);
            assert!(r.stdout.len() <= 4 * 1024);
        }
    }

    #[test]
    fn the_program_does_not_see_the_users_environment() {
        // SAFETY: solo este test toca esta variable, con un nombre que ningún otro usa.
        unsafe { std::env::set_var("DBV_SECRETO_DE_PRUEBA", "no-debe-verse") };
        let code = "fn main() { println!(\"{:?}\", std::env::var(\"DBV_SECRETO_DE_PRUEBA\").is_ok()); }";
        if let Some(r) = go(code, false, quick()) {
            assert_eq!(r.unwrap().stdout.trim(), "false");
        }
    }

    #[test]
    fn the_tests_mode_passes_and_fails_like_cargo_test() {
        let good = "fn doble(x: i32) -> i32 { x * 2 } fn main() {} #[cfg(test)] mod t { use super::*; #[test] fn a() { assert_eq!(doble(2), 4); } }";
        let bad = good.replace("x * 2", "x + 3");
        if let Some(r) = go(good, true, quick()) {
            let r = r.unwrap();
            assert!(r.success, "{}", r.stderr);
            assert!(r.stdout.contains("1 passed"));
        }
        if let Some(r) = go(&bad, true, quick()) {
            let r = r.unwrap();
            assert!(!r.success && r.stdout.contains("FAILED"));
        }
    }

    #[test]
    fn cancel_stops_a_running_program() {
        if let Some(rustc) = rustc() {
            let state = RunnerState::default();
            let stopper = state.clone();
            let handle = thread::spawn(move || {
                thread::sleep(Duration::from_millis(2500));
                cancel(&stopper);
            });
            let limits = Limits { run: Duration::from_secs(60), ..quick() };
            let r = run(&state, &rustc, "fn main() { loop {} }", false, limits, None).unwrap();
            handle.join().unwrap();
            assert!(r.cancelled && !r.timed_out);
        }
    }

    #[test]
    fn only_one_run_at_a_time_and_the_state_is_freed_afterwards() {
        if let Some(rustc) = rustc() {
            let state = RunnerState::default();
            state.shared.busy.store(true, Ordering::SeqCst);
            assert!(run(&state, &rustc, "fn main() {}", false, quick(), None).unwrap_err().contains("en curso"));
            state.shared.busy.store(false, Ordering::SeqCst);
            assert!(run(&state, &rustc, "fn main() {}", false, quick(), None).unwrap().success);
            assert!(!state.shared.busy.load(Ordering::SeqCst));
        }
    }

    #[test]
    fn the_temporary_folder_is_removed() {
        if let Some(rustc) = rustc() {
            let base = std::env::temp_dir().join(format!("dbv-limpieza-{}", std::process::id()));
            std::fs::create_dir_all(&base).unwrap();
            run_under(&base, &RunnerState::default(), Job::Rustc { rustc: &rustc, code: "fn main() {}", tests: false }, quick(), None).unwrap();
            assert_eq!(std::fs::read_dir(&base).unwrap().count(), 0);
            std::fs::remove_dir_all(&base).unwrap();
        }
    }

    #[test]
    fn the_windows_verbatim_prefix_is_removed() {
        assert_eq!(strip_verbatim(PathBuf::from(r"\\?\C:\Users\a\AppData")), PathBuf::from(r"C:\Users\a\AppData"));
        assert_eq!(strip_verbatim(PathBuf::from(r"\\?\UNC\servidor\carpeta")), PathBuf::from(r"\\servidor\carpeta"));
        assert_eq!(strip_verbatim(PathBuf::from("/tmp/a")), PathBuf::from("/tmp/a"));
    }

    #[test]
    fn the_physical_path_of_an_existing_folder_exists_and_a_missing_one_is_left_alone() {
        let dir = std::env::temp_dir();
        assert!(physical_path(&dir).exists());
        let missing = dir.join("dbv-no-existe-nunca");
        assert_eq!(physical_path(&missing), missing);
    }

    #[test]
    fn code_that_is_too_big_is_refused() {
        let state = RunnerState::default();
        let big = "x".repeat(MAX_CODE_BYTES + 1);
        assert!(run(&state, Path::new("rustc"), &big, false, quick(), None).unwrap_err().contains("demasiado grande"));
    }

    #[test]
    fn rustc_is_found_by_the_usual_folders_even_without_the_gui_path() {
        let base = std::env::temp_dir().join(format!("dbv-detect-{}", std::process::id()));
        let bin = base.join(".cargo").join("bin");
        std::fs::create_dir_all(&bin).unwrap();
        let fake = bin.join(rustc_name());
        std::fs::write(&fake, "#!/bin/sh\n").unwrap();
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            std::fs::set_permissions(&fake, std::fs::Permissions::from_mode(0o755)).unwrap();
        }
        let dirs = candidate_dirs(Some(OsStr::new("/usr/bin:/bin")), Some(&base), None);
        assert!(dirs.contains(&bin));
        assert_eq!(find_rustc(std::slice::from_ref(&bin)), Some(fake.clone()));
        assert_eq!(find_rustc(&[base.join("no-existe")]), None);
        std::fs::remove_dir_all(&base).unwrap();
    }

    // ─── Entrada por teclado (REQ-22) ──────────────────────────────────────────────────────────────

    /// Espera (como mucho 20 s) a que el programa interactivo esté en marcha y devuelve su entrada.
    fn wait_for_input(state: &RunnerState) -> bool {
        let started = Instant::now();
        let mut ready = false;
        while !ready && started.elapsed() < Duration::from_secs(20) {
            ready = state.shared.input.lock().ok().and_then(|s| s.clone()).is_some_and(|i| i.stdin.lock().map(|s| s.is_some()).unwrap_or(false));
            thread::sleep(Duration::from_millis(20));
        }
        ready
    }

    const SUMA: &str = "use std::io::BufRead; fn main() { let mut t = 0i64; for l in std::io::stdin().lock().lines() { match l.unwrap().trim().parse::<i64>() { Ok(n) => t += n, Err(_) => break } } println!(\"suma={t}\"); }";

    fn run_in_thread(state: &RunnerState, code: &'static str, limits: Limits, sink: Option<Sink>) -> thread::JoinHandle<Result<RunResult, String>> {
        let state = state.clone();
        let rustc = rustc().expect("rustc");
        thread::spawn(move || run(&state, &rustc, code, false, limits, sink))
    }

    #[test]
    fn an_interactive_program_receives_the_lines_the_user_sends() {
        if rustc().is_some() {
            let state = RunnerState::default();
            let handle = run_in_thread(&state, SUMA, quick(), None);
            assert!(wait_for_input(&state));
            send_input(&state, "2").unwrap();
            send_input(&state, "5").unwrap();
            send_input(&state, "fin").unwrap();
            let r = handle.join().unwrap().unwrap();
            assert!(r.success, "{}", r.stderr);
            assert_eq!(r.stdout.trim(), "suma=7");
            // Ya no hay programa: no se puede mandar nada más.
            assert!(send_input(&state, "1").is_err());
        }
    }

    #[test]
    fn closing_the_input_ends_a_program_that_reads_until_eof() {
        if rustc().is_some() {
            let state = RunnerState::default();
            let handle = run_in_thread(&state, SUMA, quick(), None);
            assert!(wait_for_input(&state));
            send_input(&state, "40").unwrap();
            send_input(&state, "2").unwrap();
            close_input(&state);
            let r = handle.join().unwrap().unwrap();
            assert_eq!(r.stdout.trim(), "suma=42");
            assert!(!r.timed_out);
        }
    }

    #[test]
    fn the_output_of_an_interactive_program_is_streamed_before_it_ends() {
        if rustc().is_some() {
            let code = "use std::io::{BufRead, Write}; fn main() { print!(\"nombre? \"); std::io::stdout().flush().unwrap(); let mut s = String::new(); std::io::stdin().lock().read_line(&mut s).unwrap(); println!(\"hola {}\", s.trim()); }";
            let seen: Arc<Mutex<String>> = Arc::new(Mutex::new(String::new()));
            let collector = Arc::clone(&seen);
            let sink: Sink = Arc::new(move |stream, text| {
                if stream == "stdout" {
                    collector.lock().unwrap().push_str(text);
                }
            });
            let state = RunnerState::default();
            let handle = run_in_thread(&state, code, quick(), Some(sink));
            assert!(wait_for_input(&state));
            let started = Instant::now();
            while !seen.lock().unwrap().contains("nombre?") && started.elapsed() < Duration::from_secs(10) {
                thread::sleep(Duration::from_millis(20));
            }
            // El programa sigue esperando y el aviso ya ha salido.
            assert_eq!(seen.lock().unwrap().as_str(), "nombre? ");
            send_input(&state, "Ana").unwrap();
            let r = handle.join().unwrap().unwrap();
            assert!(r.success && r.live);
            assert_eq!(seen.lock().unwrap().as_str(), "nombre? hola Ana\n");
        }
    }

    #[test]
    fn an_interactive_program_that_gets_nothing_is_stopped_by_the_idle_limit() {
        if rustc().is_some() {
            let limits = Limits { idle: Duration::from_secs(1), ..quick() };
            let r = run_in_thread(&RunnerState::default(), SUMA, limits, None).join().unwrap().unwrap();
            assert!(r.timed_out && !r.success);
            assert_eq!(r.limit_secs, 1);
        }
    }

    #[test]
    fn a_program_that_never_reads_keeps_the_short_limit() {
        if let Some(r) = go("fn main() { loop {} }", false, Limits { run: Duration::from_secs(1), ..quick() }) {
            let r = r.unwrap();
            assert!(r.timed_out);
            assert_eq!(r.limit_secs, 1);
            assert!(!r.live);
        }
    }

    #[test]
    fn input_is_refused_when_there_is_no_program_or_the_line_is_not_a_line() {
        let state = RunnerState::default();
        assert!(send_input(&state, "x").unwrap_err().contains("ningún programa"));
        assert!(send_input(&state, "a\nb").unwrap_err().contains("saltos"));
        assert!(send_input(&state, &"x".repeat(MAX_INPUT_LINE + 1)).unwrap_err().contains("demasiado larga"));
    }

    #[test]
    fn only_programs_that_name_stdin_are_interactive() {
        assert!(wants_input("fn main() { std::io::stdin(); }"));
        assert!(!wants_input("fn main() { println!(\"hola\"); }"));
    }

    #[test]
    fn partial_utf8_is_kept_for_the_next_read_and_invalid_bytes_do_not_block() {
        let mut pending = "añ".as_bytes().to_vec();
        pending.pop(); // se corta la «ñ» por la mitad
        assert_eq!(take_text(&mut pending), "a");
        pending.push(0xB1);
        assert_eq!(take_text(&mut pending), "ñ");
        let mut bad = vec![b'a', 0xFF, b'b'];
        assert_eq!(take_text(&mut bad), "a\u{FFFD}b");
        assert!(bad.is_empty());
    }

    // ─── Proyectos con crates (REQ-23) ─────────────────────────────────────────────────────────────

    fn dep(name: &str, version: &str) -> Dependency {
        Dependency { name: name.to_string(), version: version.to_string() }
    }

    #[test]
    fn the_manifest_lists_the_dependencies() {
        let text = cargo_manifest(&[dep("rand", "0.10"), dep("serde_json", "^1.0.2")]).unwrap();
        assert!(text.contains("edition = \"2024\""));
        assert!(text.contains("rand = \"0.10\"\n"));
        assert!(text.contains("serde_json = \"^1.0.2\"\n"));
    }

    #[test]
    fn the_manifest_never_copies_free_text() {
        for bad in [dep("rand\"\n[build]", "1"), dep("", "1"), dep("1rand", "1"), dep("a b", "1"), dep("rand", "1\"\nx = \"2"), dep("rand", ""), dep("rand", "*"), dep("rand", "git"), dep("rand", &"1".repeat(40))] {
            assert!(cargo_manifest(std::slice::from_ref(&bad)).is_err(), "{bad:?}");
        }
        let many: Vec<Dependency> = (0..=MAX_DEPENDENCIES).map(|i| dep(&format!("c{i}"), "1")).collect();
        assert!(cargo_manifest(&many).unwrap_err().contains("demasiadas"));
    }

    #[test]
    fn error_codes_are_validated_before_reaching_rustc() {
        assert!(valid_error_code("E0382"));
        for bad in ["E038", "E03821", "e0382", "E03a2", "E0382; rm", "--help", "", "É0382"] {
            assert!(!valid_error_code(bad), "{bad}");
        }
        assert!(explain_code(Path::new("rustc-que-no-existe"), "--help").unwrap_err().contains("no válido"));
    }

    #[test]
    fn rustc_explains_a_known_code_and_says_none_for_an_unknown_one() {
        if let Some(rustc) = system_rustc() {
            let text = explain_code(&rustc, "E0382").unwrap().unwrap();
            assert!(text.contains("moved"), "{text}");
            assert_eq!(explain_code(&rustc, "E9999").unwrap(), None);
        }
    }

    #[test]
    fn a_cargo_project_without_crates_builds_and_runs_offline() {
        if let Some(cargo) = system_cargo() {
            let r = run_cargo(&RunnerState::default(), &cargo, "fn main() { println!(\"desde cargo\"); }", &[], quick(), None).unwrap();
            assert!(r.success, "{}", r.stderr);
            assert_eq!(r.stdout.trim(), "desde cargo");
        } else {
            eprintln!("sin cargo: se omite el test");
        }
    }

    #[test]
    fn a_cargo_compile_error_is_reported_as_a_compile_phase_failure() {
        if let Some(cargo) = system_cargo() {
            let r = run_cargo(&RunnerState::default(), &cargo, "fn main() { let x: i32 = \"a\"; }", &[], quick(), None).unwrap();
            assert!(!r.success && r.phase == Phase::Compile);
            assert!(r.stderr.contains("mismatched types"));
        }
    }

    #[test]
    fn cargo_is_found_in_the_usual_folders() {
        let base = std::env::temp_dir().join(format!("dbv-cargo-{}", std::process::id()));
        let bin = base.join(".cargo").join("bin");
        std::fs::create_dir_all(&bin).unwrap();
        let fake = bin.join(tool_name("cargo"));
        std::fs::write(&fake, "#!/bin/sh\n").unwrap();
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            std::fs::set_permissions(&fake, std::fs::Permissions::from_mode(0o755)).unwrap();
        }
        assert_eq!(find_cargo(std::slice::from_ref(&bin)), Some(fake));
        assert_eq!(find_cargo(&[base.join("no-existe")]), None);
        std::fs::remove_dir_all(&base).unwrap();
    }

    // ─── Comprobar sin ejecutar (REQ-29) ───

    #[test]
    fn check_rejects_macros_that_read_the_machine() {
        for code in [
            "fn main() { let _ = include_str!(\"/etc/passwd\"); }",
            "fn main() { let _ = include_str !  (\"/etc/passwd\"); }",
            "fn main() { let _ = std::include_bytes!(\"x\"); }",
            "const A: &str = env!(\"HOME\"); fn main() {}",
            "const A: Option<&str> = option_env!(\"HOME\"); fn main() {}",
            "#[path = \"/etc/x.rs\"] mod x; fn main() {}",
            "#[cfg_attr(all(), path = \"/etc/x.rs\")] mod x; fn main() {}",
            "fn main() { unsafe { std::arch::asm!(\"nop\") } }",
        ] {
            assert!(forbidden_for_check(code).is_some(), "{code}");
        }
        assert!(forbidden_for_check("fn main() { let path = 1; println!(\"{path}\"); }").is_none());
        assert!(forbidden_for_check("fn main() { let _ = std::env::var(\"HOME\"); }").is_none());
    }

    #[test]
    fn check_compiles_without_running_or_building_a_binary() {
        let Some(tools) = locate_toolchain() else { return };
        // Si se ejecutara, saldría con el código 7 y dejaría un fichero: la comprobación debe dar «ok» sin hacer nada.
        let ok = check_code(&tools, "fn main() { std::fs::write(\"huella.txt\", \"x\").ok(); std::process::exit(7); }", false, quick()).unwrap();
        assert!(ok.ok, "{}", ok.diagnostics);
        assert_eq!(ok.tool, "rustc");
        assert!(!std::env::current_dir().unwrap().join("huella.txt").exists());
    }

    #[test]
    fn check_reports_compiler_errors_with_their_location() {
        let Some(tools) = locate_toolchain() else { return };
        let bad = check_code(&tools, "fn main() { let s = String::new(); let t = s; println!(\"{s}\"); }", false, quick()).unwrap();
        assert!(!bad.ok);
        assert!(bad.diagnostics.contains("E0382") && bad.diagnostics.contains("--> main.rs:"), "{}", bad.diagnostics);
        assert!(!bad.diagnostics.contains(&std::env::temp_dir().to_string_lossy().to_string()), "no debe filtrar la carpeta temporal: {}", bad.diagnostics);
    }

    #[test]
    fn check_refuses_forbidden_code_before_touching_the_disk() {
        let Some(tools) = locate_toolchain() else { return };
        let error = check_code(&tools, "fn main() { let _ = include_str!(\"/etc/passwd\"); }", false, quick()).unwrap_err();
        assert!(error.contains("include_str!"));
    }

    #[test]
    fn check_tests_compiles_code_with_its_tests_without_running_them() {
        let Some(tools) = locate_toolchain() else { return };
        let tests = "#[cfg(test)]\nmod tests {\n    use super::*;\n    #[test]\n    fn d() { assert_eq!(doble(2), 4); }\n}\n";
        let ok = check_tests(&tools, &format!("pub fn doble(x: i32) -> i32 {{ x * 2 }}\n{tests}"), quick()).unwrap();
        assert!(ok.ok, "{}", ok.diagnostics);
        // Un test que no compila se detecta (en modo normal, `#[cfg(test)]` lo ocultaría).
        let bad = check_tests(&tools, &format!("pub fn triple(x: i32) -> i32 {{ x * 3 }}\n{tests}"), quick()).unwrap();
        assert!(!bad.ok && bad.diagnostics.contains("doble"), "{}", bad.diagnostics);
        // Un test que falla al ejecutarse compila: comprobar no ejecuta nada.
        let runs = check_tests(&tools, "#[test]\nfn falla() { panic!(\"no se ejecuta\") }\n", quick()).unwrap();
        assert!(runs.ok, "{}", runs.diagnostics);
    }

    #[test]
    fn an_exercise_without_main_gets_one_at_the_end() {
        let code = "fn doble(x: i32) -> i32 { x * 2 }";
        let ready = exercise_for_clippy(code);
        assert!(ready.starts_with(code) && ready.trim_end().ends_with("fn main() {}"));
        assert_eq!(exercise_for_clippy("fn main() {}"), "fn main() {}");
    }

    #[test]
    fn clippy_suggests_iterators_for_an_index_loop_in_a_solved_exercise() {
        let Some(tools) = locate_toolchain() else { return };
        if tools.clippy.is_none() {
            eprintln!("sin clippy: se omite el test");
            return;
        }
        let code = "pub fn suma(v: &[i32]) -> i32 {\n    let mut s = 0;\n    for i in 0..v.len() {\n        s += v[i];\n    }\n    s\n}\n";
        let result = clippy_exercise(&tools, code, quick()).unwrap();
        assert!(result.diagnostics.contains("needless_range_loop"), "{}", result.diagnostics);
        assert!(!result.diagnostics.contains("never used"), "{}", result.diagnostics);
    }

    #[test]
    fn clippy_flags_what_rustc_accepts() {
        let Some(tools) = locate_toolchain() else { return };
        if tools.clippy.is_none() {
            eprintln!("sin clippy: se omite el test");
            return;
        }
        let result = check_code(&tools, "fn main() { let v: Vec<i32> = Vec::new(); if v.len() == 0 { println!(\"vacío\"); } }", true, quick()).unwrap();
        assert_eq!(result.tool, "clippy");
        assert!(result.diagnostics.contains("clippy::"), "{}", result.diagnostics);
    }

    #[test]
    fn check_leaves_no_temporary_folder_behind() {
        let Some(tools) = locate_toolchain() else { return };
        // Se cuenta con el cerrojo de las comprobaciones: otra en marcha tiene su carpeta y no cuenta como «sobra».
        let leftovers = || {
            let _quiet = CHECK_LOCK.lock().unwrap_or_else(|e| e.into_inner());
            std::fs::read_dir(std::env::temp_dir()).unwrap().filter_map(Result::ok).filter(|e| e.file_name().to_string_lossy().starts_with("dbv-rust-course-check-")).count()
        };
        let before = leftovers();
        check_code(&tools, "fn main() {}", false, quick()).unwrap();
        assert_eq!(before, leftovers());
    }
}
