# DBV Rust desde Cero (Rust from Scratch)

[Español](./README.md) · **English**

> An interactive Rust course in Spanish and English, as a desktop application. Inside the app it is called "Rust from Scratch".

**Website:** [davidbuenov.github.io/dbv-rust-course/en](https://davidbuenov.github.io/dbv-rust-course/en/), with screenshots of everything the tutor does.

**Version 0.1.2** moves the Tools and Preferences menus to the system menu bar on macOS. **Version 0.1.1** brings the new name and fixes the oversized text when opening the AI panel or zooming out. **Version 0.1.0: the course with a tutor**, and the first release prepared for the Microsoft Store: Professor Rust and Baby Rust in every topic, "I come from…" Python, JavaScript/TypeScript, C#, Java or C++, clickable compiler errors, clippy and compare-with-solution, spaced review and extra AI exercises checked with `rustc`. The course has 28 chapters (0 to 27) in Spanish and in English (the English version is AI-translated and labeled as such), with 199 challenges and exercises checked with `rustc`, a code editor that runs your local Rust or the official Playground, local progress, an optional AI tutor and its own MCP server so an AI agent can open chapters or show and check code, without ever running it. Verified on Windows 11: the app registered as an MSIX package with Rust installed, including a real AI agent (Antigravity) over MCP. Verified on macOS: version 0.1.0 installed with Homebrew. Not yet verified: installing from the Microsoft Store, the package on a computer without Rust, screen readers, and the Linux web engine. The full documentation is in Spanish, in [README.md](./README.md).

On Windows it is distributed only through the Microsoft Store, as "DBV Rust desde Cero" (coming soon). On macOS and Linux, install it from the [latest release](https://github.com/davidbuenov/dbv-rust-course/releases/latest), or on macOS with Homebrew: `brew install --cask davidbuenov/dbv-rust-course/dbv-rust-course`.

It is a free adaptation (rewritten content, our own exercises, our own or rewritten examples) of [The Rust Programming Language](https://doc.rust-lang.org/book/) and [Brown University's experimental edition](https://rust-book.cs.brown.edu/), both MIT / Apache-2.0. Copyright notices and licenses of third-party material are in [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md).

[MIT](./LICENSE) © 2026 David Bueno Vallejo.

---

> 🛠️ Built with [dbv-tauri-starter](https://github.com/davidbuenov/dbv-tauri-starter) and [dbv-specs-ops](https://github.com/davidbuenov/dbv-specs-ops).
