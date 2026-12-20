// =============================================================================
// dbv-rust-course — Ejecutor local: compila y ejecuta el código del alumno con `rustc`
// Copyright (c) 2026 David Bueno Vallejo
// Licensed under the MIT License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
//
// El código se escribe en una carpeta temporal propia, se compila con `rustc --edition 2024` y se ejecuta sin
// entrada por teclado, con el entorno vacío (para que un programa no vea las claves ni variables del usuario), un
// límite de tiempo y un límite de salida. Solo se ejecuta cuando el usuario pulsa Ejecutar (RNF-05).
//
// Límites conocidos: se mata el proceso del programa, no su árbol de procesos, y no hay aislamiento del sistema de
// ficheros: el código corre con los permisos del usuario.
//
// @spec REQ-10, RNF-05

use std::ffi::OsStr;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::mpsc::{self, Receiver};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{Duration, Instant};

use serde::Serialize;

/// Tamaño máximo del código que se acepta (el de un ejercicio cabe de sobra).
const MAX_CODE_BYTES: usize = 200 * 1024;
/// Cada cuánto se mira si el proceso ha terminado, se ha cancelado o se ha pasado de tiempo.
const POLL: Duration = Duration::from_millis(20);
/// Tras matar un proceso, lo que se espera a que sus lectores de salida terminen (un nieto puede mantener la tubería abierta).
const READER_GRACE: Duration = Duration::from_millis(500);

#[derive(Debug, Clone, Copy)]
pub struct Limits {
    pub compile: Duration,
    pub run: Duration,
    pub output_bytes: usize,
}

impl Default for Limits {
    fn default() -> Self {
        Self { compile: Duration::from_secs(30), run: Duration::from_secs(10), output_bytes: 64 * 1024 }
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
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RustcInfo {
    pub path: String,
    pub version: String,
}

#[derive(Default)]
struct Shared {
    busy: AtomicBool,
    cancel: Mutex<Arc<AtomicBool>>,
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
        let _ = std::fs::remove_dir_all(&self.dir);
        self.state.shared.busy.store(false, Ordering::SeqCst);
    }
}

static COUNTER: AtomicU64 = AtomicU64::new(0);

// ─── Detección ─────────────────────────────────────────────────────────────────────────────────────

fn rustc_name() -> &'static str {
    if cfg!(windows) { "rustc.exe" } else { "rustc" }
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

fn system_rustc() -> Option<PathBuf> {
    let path_var = std::env::var_os("PATH");
    let home = std::env::var_os("HOME").or_else(|| std::env::var_os("USERPROFILE")).map(PathBuf::from);
    let cargo_home = std::env::var_os("CARGO_HOME").map(PathBuf::from);
    find_rustc(&candidate_dirs(path_var.as_deref(), home.as_deref(), cargo_home.as_deref()))
}

// ─── Procesos ──────────────────────────────────────────────────────────────────────────────────────

/// Lee una tubería hasta el final guardando como mucho `cap` bytes; lo que sobra se descarta (para no bloquear al hijo).
fn drain<R: Read + Send + 'static>(mut reader: R, cap: usize) -> Receiver<(Vec<u8>, bool)> {
    let (tx, rx) = mpsc::channel();
    thread::spawn(move || {
        let mut kept = Vec::new();
        let mut truncated = false;
        let mut chunk = [0u8; 8192];
        loop {
            match reader.read(&mut chunk) {
                Ok(0) | Err(_) => break,
                Ok(n) => {
                    let room = cap.saturating_sub(kept.len());
                    kept.extend_from_slice(&chunk[..n.min(room)]);
                    truncated |= n > room;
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

/// Espera a un proceso ya lanzado, con tiempo límite y cancelación.
fn wait_limited(mut child: Child, limit: Duration, cap: usize, cancel: &AtomicBool) -> Result<Outcome, String> {
    let out = child.stdout.take().map(|s| drain(s, cap));
    let err = child.stderr.take().map(|s| drain(s, cap));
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
        timed_out = started.elapsed() >= limit;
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

/// Compila y ejecuta (o, con `tests`, compila con `--test` y pasa los tests). No usa el estado compartido: lo hace
/// [`run`], que garantiza una ejecución a la vez.
pub fn run_in(dir: &Path, rustc: &Path, code: &str, tests: bool, limits: Limits, cancel: &AtomicBool) -> Result<RunResult, String> {
    let source = dir.join("main.rs");
    let program = dir.join(program_name());
    std::fs::write(&source, code).map_err(|e| format!("no se pudo escribir el código: {e}"))?;

    let mut compile = Command::new(rustc);
    compile.arg("--edition").arg("2024").arg("--color").arg("never").arg("-o").arg(&program).arg(&source).current_dir(dir);
    if tests {
        compile.arg("--test");
    }
    let child = piped(&mut compile).spawn().map_err(|e| format!("no se pudo lanzar rustc: {e}"))?;
    let built = wait_limited(child, limits.compile, limits.output_bytes, cancel)?;

    let result = if built.status != Some(0) {
        RunResult {
            success: false,
            phase: Phase::Compile,
            stdout: built.stdout,
            stderr: built.stderr,
            exit_code: built.status,
            timed_out: built.timed_out,
            cancelled: built.cancelled,
            truncated: built.truncated,
            limit_secs: limits.compile.as_secs(),
        }
    } else {
        let mut execute = Command::new(&program);
        piped(sandbox_env(&mut execute)).current_dir(dir);
        let child = execute.spawn().map_err(|e| format!("no se pudo lanzar el programa: {e}"))?;
        let ran = wait_limited(child, limits.run, limits.output_bytes, cancel)?;
        RunResult {
            success: ran.status == Some(0),
            phase: Phase::Run,
            stdout: ran.stdout,
            stderr: ran.stderr,
            exit_code: ran.status,
            timed_out: ran.timed_out,
            cancelled: ran.cancelled,
            truncated: ran.truncated,
            limit_secs: limits.run.as_secs(),
        }
    };
    Ok(result)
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
pub fn run(state: &RunnerState, rustc: &Path, code: &str, tests: bool, limits: Limits) -> Result<RunResult, String> {
    run_under(&std::env::temp_dir(), state, rustc, code, tests, limits)
}

/// Igual que [`run`], con la carpeta base de las temporales elegida (los tests usan una propia).
fn run_under(base: &Path, state: &RunnerState, rustc: &Path, code: &str, tests: bool, limits: Limits) -> Result<RunResult, String> {
    if code.len() > MAX_CODE_BYTES {
        return Err(format!("el código es demasiado grande (más de {} KB)", MAX_CODE_BYTES / 1024));
    }
    if state.shared.busy.swap(true, Ordering::SeqCst) {
        return Err("ya hay una ejecución en curso".to_string());
    }
    let cancel = Arc::new(AtomicBool::new(false));
    if let Ok(mut slot) = state.shared.cancel.lock() {
        *slot = Arc::clone(&cancel);
    }
    let dir = base.join(format!("dbv-rust-course-{}-{}", std::process::id(), COUNTER.fetch_add(1, Ordering::SeqCst)));
    let guard = RunGuard { state, dir };
    let prepared = std::fs::create_dir_all(&guard.dir).map_err(|e| format!("no se pudo crear la carpeta temporal: {e}"));
    prepared.and_then(|()| run_in(&physical_path(&guard.dir), rustc, code, tests, limits, &cancel))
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

/// Compila y ejecuta el código del alumno (o sus tests).
#[tauri::command]
pub async fn runner_run(state: tauri::State<'_, RunnerState>, code: String, tests: bool) -> Result<RunResult, String> {
    let rustc = system_rustc().ok_or_else(|| "no se encontró rustc en este equipo".to_string())?;
    let state = state.inner().clone();
    tauri::async_runtime::spawn_blocking(move || run(&state, &rustc, &code, tests, Limits::default()))
    .await
    .map_err(|e| e.to_string())?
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
        Limits { compile: Duration::from_secs(60), run: Duration::from_secs(2), output_bytes: 4 * 1024 }
    }

    fn go(code: &str, tests: bool, limits: Limits) -> Option<Result<RunResult, String>> {
        rustc().map(|r| run(&RunnerState::default(), &r, code, tests, limits))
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
    fn the_program_gets_no_keyboard_input() {
        let code = "fn main() { let mut s = String::new(); let n = std::io::stdin().read_line(&mut s).unwrap(); println!(\"{n}\"); }";
        if let Some(r) = go(code, false, quick()) {
            assert_eq!(r.unwrap().stdout.trim(), "0");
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
            let r = run(&state, &rustc, "fn main() { loop {} }", false, limits).unwrap();
            handle.join().unwrap();
            assert!(r.cancelled && !r.timed_out);
        }
    }

    #[test]
    fn only_one_run_at_a_time_and_the_state_is_freed_afterwards() {
        if let Some(rustc) = rustc() {
            let state = RunnerState::default();
            state.shared.busy.store(true, Ordering::SeqCst);
            assert!(run(&state, &rustc, "fn main() {}", false, quick()).unwrap_err().contains("en curso"));
            state.shared.busy.store(false, Ordering::SeqCst);
            assert!(run(&state, &rustc, "fn main() {}", false, quick()).unwrap().success);
            assert!(!state.shared.busy.load(Ordering::SeqCst));
        }
    }

    #[test]
    fn the_temporary_folder_is_removed() {
        if let Some(rustc) = rustc() {
            let base = std::env::temp_dir().join(format!("dbv-limpieza-{}", std::process::id()));
            std::fs::create_dir_all(&base).unwrap();
            run_under(&base, &RunnerState::default(), &rustc, "fn main() {}", false, quick()).unwrap();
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
        assert!(run(&state, Path::new("rustc"), &big, false, quick()).unwrap_err().contains("demasiado grande"));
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
}
