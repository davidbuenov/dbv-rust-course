#import "/comun/bloques.typ": *
#show: base

#capitulo("publicar", "Publishing on the Microsoft Store and other channels", numero: 25)

An application that only works on your machine is not a product. Publishing it is another part of the work, with its own rules, deadlines and ways of failing. This chapter goes through the most common channels and focuses on the Microsoft Store, for which this project has real documented experience: one approved publication, with one rejection along the way.

A note on method: store conditions (prices, forms, requirements) _change_. What follows reflects what was checked when writing the chapter (December 2026); before deciding, confirm it in each store's official documentation.

== The channels

#table(
  columns: (auto, 1fr, 1fr, 1fr),
  table.header([Channel], [Signing], [Review], [Updates]),
  [GitHub Releases (your own)], [Optional], [None], [You manage them (for example with the update plugin)],
  [Microsoft Store (MSIX)], [The store signs after certification], [Automatic and manual, days], [Managed by the store],
  [Mac App Store], [Own certificate required (Apple Developer Program, paid annually)], [Manual and strict], [Managed by the store],
  [Third-party catalogs (for example Uptodown)], [Usually do not require platform signing], [Editorial, no guaranteed deadline], [Not integrated: the user reinstalls],
  [AppImageHub (Linux)], [No], [Automatic: a bot tests the app], [Links to your Releases],
)

Source of the table: this project's publishing guide (`MARKETPLACE_PUBLISHING.md`, §1), which summarizes a real publication. As for cost: Microsoft announced in September 2025 free registration for individual developers, and in May 2026 it also removed the fee for companies; with one caveat, that the official documentation says it depends on the registration flow and the market, so you have to look at what the console shows you at the time you register.

#reto("pu-r1", "explicar", "The guide says: “before assuming that you need to buy a code-signing certificate, check whether the store offers self-signing after certification”. What advantage and what cost does that route have?",
  explicacion: "It removes the most expensive and slow blocker (buying and safeguarding a certificate) in exchange for an additional packaging step (MSIX) and passing the store's certification. That packaging can be automated. The cost is dependence on the store: reviews, deadlines and its own rules, and that the update is done by the store, not by you.")

== From Tauri to MSIX

Tauri generates NSIS installers, `.dmg`, `.deb` or AppImage out of the box, but not MSIX. For the Store one more step is needed, normally with a third-party tool. Before installing it, it has to be audited like any dependency (chapters 5 and 15):

- Compatible license (MIT, Apache…), without restrictive clauses.
- Signs of real adoption (monthly downloads), not a freshly published package.
- A careful supply chain (publishing from CI with verifiable identity, no manual tokens).
- No relevant open security issues.
- Check how it invokes the Tauri CLI (for example, with a flag to use `npm` if the project does not have `cargo-tauri`).

// dialogo-25-microsoft-store

#dialogo(
  ("baby", "contento", [My app is on the Store! Well, almost. It says the identity does not match.]),
  ("rust", "contento", [Welcome to the part of development that tutorials leave out.]),
  ("baby", "duda", [And does Rust fix that?]),
  ("rust", [Reading fixes it: the package name, publisher and version must be exactly those in Partner Center. Not even the cleverest compiler saves you from an extra hyphen.]),
)

== The package identity has to match the console

The MSIX package carries an identity (package name, publisher) that _must match exactly_ the one you reserved in the store console. An internal technical name (the repository's) may not be reserved even if the commercial one is. Two documented real failures:

- The name of the executable expected inside the package is derived from the visible name. If it does not match the compiled binary, packaging fails with “Executable not found”, not with a clear warning. If you rename the product for users, rename the binary in the same change.
- Most consoles allow reserving _additional names_ under the same identity: it is simpler than forcing the manifest to use the commercial name if that breaks another already published channel.

#codigo("pu-c1", ejecutable: true, ```rust
struct Identidad<'a> {
    nombre_paquete: &'a str,
    editor: &'a str,
    nombre_visible: &'a str,
}

// Returns the fields that do NOT match what is reserved in the console.
fn diferencias(manifiesto: &Identidad, consola: &Identidad) -> Vec<&'static str> {
    let mut d = Vec::new();
    if manifiesto.nombre_paquete != consola.nombre_paquete {
        d.push("nombre_paquete");
    }
    if manifiesto.editor != consola.editor {
        d.push("editor");
    }
    if manifiesto.nombre_visible != consola.nombre_visible {
        d.push("nombre_visible");
    }
    d
}

fn main() {
    let consola = Identidad {
        nombre_paquete: "Autor.CursoDeRust",
        editor: "CN=ABC123",
        nombre_visible: "Curso de Rust",
    };
    let manifiesto = Identidad {
        nombre_paquete: "Autor.CursoDeRust",
        editor: "CN=ABC123",
        nombre_visible: "dbv-rust-course",
    };
    println!("{:?}", diferencias(&manifiesto, &consola));
}
```)

(The values in the example are made up.) The check is trivial; the hard part is remembering to do it _before_ sending the package to certification, not after a rejection.

#reto("pu-r2", "predecir", "What does this program print?",
  codigo: ```rust
fn main() {
    let consola = "Curso de Rust";
    let manifiesto = "curso de rust";
    println!("{}", consola == manifiesto);
}
```,
  respuesta: (imprime: "false"),
  explicacion: "The comparison is case-sensitive. “Match exactly” means exactly: the manifest name and the one reserved in the console must be identical, character by character.")

== The virtualization trap (VFS)

An MSIX package transparently redirects what the app writes to `AppData\Roaming`, `AppData\Local` and `%TEMP%` to a virtual folder of the package (`...\Packages\<family>\LocalCache\...`). In `tauri dev` and with the NSIS installer it does not happen, so *this failure only appears in the Store*. It breaks any flow in which your app writes a temporary file and hands the path to another program (this course's Rust compiler, `typst`, `ffmpeg`…): the external process looks at the physical path and finds nothing.

The rules the guide sets for apps that launch external processes:

+ Prefer `stdin` to temporary input files, if the tool supports it.
+ Resolve the real physical path with `canonicalize` and remove the `\\?\` prefix (exercise in chapter 24).
+ Temporary names _unique per invocation_ (`prefix-pid-counter`) with automatic cleanup (`Drop`), never fixed names.
+ Do not believe that moving it to another `AppData` folder or to `%TEMP%` avoids it: they are virtualized too.

#codigo("pu-c2", ejecutable: true, ```rust
use std::sync::atomic::{AtomicU64, Ordering};

static CONTADOR: AtomicU64 = AtomicU64::new(0);

fn nombre_temporal(prefijo: &str, pid: u32) -> String {
    let n = CONTADOR.fetch_add(1, Ordering::Relaxed);
    format!("{prefijo}-{pid}-{n}")
}

fn main() {
    println!("{}", nombre_temporal("curso", 4242));
    println!("{}", nombre_temporal("curso", 4242));
}
```)

#reto("pu-r3", "explicar", "Your app works perfectly with `tauri dev` and with the normal installer, but with the Store's MSIX the “Run” button fails with “input file not found”. What do you suspect and how do you check it?",
  explicacion: "MSIX file virtualization: the app writes the temporary file to a path that the system redirects, and the external process looks at the physical path. It is checked by installing the real MSIX (not development mode), preferably on a machine where the app's data folder already exists, and looking at the paths the process is called with. The fix is to pass the input through stdin or resolve the physical path before launching it. This course has it marked as a pending test (P2).")

#reto("pu-r4", "arreglar", "`nombre_temporal` uses a fixed name, so two simultaneous runs overwrite each other. Make each invocation get a different name.")

== One binary, two channels

If you distribute the same program through the Store and through your website, the Store takes care of updating the Store version. If the “Check for updates” button stays active and points to your Releases, the user could end up with a parallel installation. The guide's solution: detect whether the executable lives in the Store's installation folder (`WindowsApps`) and hide the manual update. It is exercise `na-r5` of the previous chapter. And beware of renaming the product: existing users may see a new installation instead of an update.

== The submission checklist

#table(
  columns: (auto, 1fr),
  table.header([Step], [Detail]),
  [1], [Reserve the name and identity in the console.],
  [2], [Copy the real identity into the packaging and verify that the manifest matches _exactly_.],
  [3], [Regenerate the package.],
  [4], [Publish a privacy policy and link it (almost all stores require it if the app handles data in any way).],
  [5], [Fill in the listing with the real limits of _that_ store; do not reuse another's text without reviewing it.],
  [6], [Check the generated icons and assets _by eye_: they can be silent placeholders.],
  [7], [Run the store's local certification kit (Windows App Certification Kit).],
  [8], [Test the MSIX actually installed, not only `tauri dev`.],
  [9], [Submit. If rejected, read the cited policy literally before assuming the cause.],
)

The reference project's real rejection was “tile with default image”; the cause was not an upload omission, but a silent failure when generating the assets: all the icons were the same color. That is why step 6 exists.

#reto("pu-r5", "explicar", "What must the privacy policy of this application (a course with local progress, an optional Playground and an optional AI assistant) say, at a minimum? Write the points, not the legal text.",
  explicacion: "That there are no accounts or telemetry; that progress is saved only on the machine and can be deleted; that the code runs locally and is only sent to the Playground's public service when pressing “Run” and with prior permission; that the AI assistant is disabled until one is connected and, if one is connected, what data is sent to it (question, chapter text, code and compiler output), to which model (local or cloud with your own key) and where the key is stored (the system keychain). The concrete policy is in `docs/PUBLICACION.md`.")

#ejercicio("pu-e1", "Comparing identities",
  enunciado: "Complete `diferencias(manifiesto, consola) -> Vec<&'static str>`: the names of the fields that do not match (`\"nombre_paquete\"`, `\"editor\"`, `\"nombre_visible\"`), in that order. The `Identidad` struct is already defined. The field names stay in Spanish because the tests compare them exactly.",
  pistas: ("Exact comparison with `!=`.",))

#ejercicio("pu-e2", "Unique temporary",
  enunciado: "Complete `NombreTemporal::siguiente(prefijo, pid) -> String` with the format `prefijo-pid-n`, where `n` starts at 0 and goes up on each call of the same instance.",
  pistas: ("Keep a counter in the struct.",))

#ejercicio("pu-e3", "Listing limits",
  enunciado: "Complete `recortar(texto: &str, maximo: usize) -> String`: if the text has more than `maximo` characters, return the first `maximo - 1` followed by `…`; otherwise return it unchanged. With `maximo == 0`, an empty string. Count characters, not bytes.",
  pistas: ("`chars().take(n).collect::<String>()`.",))

#ejercicio("pu-e4", "Submission checklist",
  enunciado: "Complete `pendientes(hechos: &[bool]) -> Vec<usize>`: the step numbers (starting at 1) that are not yet done.",
  pistas: ("`enumerate()` and `filter`.",))

== Sources

- The project's marketplace publishing guide (`dbv-specs-ops/docs/MARKETPLACE_PUBLISHING.md`): channel comparison, MSIX, virtualization and submission checklist, based on a real publication on the Microsoft Store (with one rejection) and a submission to Uptodown. It is practical experience, not a study.
- Windows Developer Blog: «Free developer registration for individual developers on Microsoft Store» (September 10, 2025) and «Publish to Microsoft Store as a company now with free registration and faster onboarding» (May 7, 2026).
- `docs/PUBLICACION.md` of this project: its concrete list and what remains unchecked (this course's MSIX has not been generated or tested).
- *To be verified*: the details of the Store's automatic signing and the current registration conditions; confirm them in the official documentation before publishing.
