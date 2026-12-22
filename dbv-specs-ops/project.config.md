# 🪪 Project Config

> This file is read automatically by the AI at session start.
> If placeholders are detected, the AI will propose a complete setup draft with marked assumptions (`[ASSUMPTION: ...]`) for you to confirm in one single step.

---

## Project Identity

- **Name:** dbv-rust-course
- **Description:** Curso interactivo de Rust en español, como app de escritorio (nombre en las tiendas: «DBV Rust desde Cero»; dentro de la app: «Rust desde Cero» / «Rust from Scratch»)
- **Author / Company:** David Bueno Vallejo · https://github.com/davidbuenov
- **License:** MIT
- **Languages:** Rust, JavaScript, HTML, CSS
- **Technologies / Stack:** Tauri v2 (WebView nativo del SO), Vanilla JS/HTML/CSS sin bundler
- **Agent Readiness (Web):** No
- **Versiones objetivo:** Typst 0.15.1 · codemirror 6.0.2 · @codemirror/lang-rust 6.0.2 · esbuild 0.28.2 · Rust edition 2024
- **Framework Version:** 3.4.0
- **Desktop AI Assistant (Local/Cloud/ACP):** Yes
- **Nivel de comprobaciones:** Recomendado
- **Documentation Language:** ES
- **Git:** Sí (rama `master`)
- **Deriva de:** https://github.com/davidbuenov/dbv-tauri-starter
- **Última sincronización:** template-v0.9.0 (2026-12-20)

## Guardarraíles activos

- Pre-commit: sí (`.githooks/pre-commit`; se activa en cada clon con `git config core.hooksPath .githooks`)
- CI: sí (`.github/workflows/dbv-checks.yml`)
- Comprobaciones: `dbv-lint.py`, `doc-audit.py`, `agent-audit.py` y `dep-audit.py`
- Branch protection en CI: no
- Hooks nativos de plataforma (`guard.py`): no


---

## Model Routing Guidelines (V2.5.0)

To optimize OpEx (Token Burn) and latency, refer to this routing strategy when executing project development tasks:

| Development Phase | Required Reasoning Complexity | Recommended Model Class | Example Models |
| --- | --- | --- | --- |
| `/spec` (Specifications) | Very High | Advanced Reasoning / Frontier Models | Gemini 3.1 Pro, Claude Opus 5, GPT-5.6 Sol |
| `/plan` (Planning / Architecture) | Very High | Advanced Reasoning / Frontier Models | Gemini 3.1 Pro, Claude Opus 5, GPT-5.6 Sol |
| `/build` (Code Implementation) | Medium | Fast, high-accuracy coding models | Gemini 3.5 Flash, Claude Sonnet 5, GPT-5.6 Terra |
| `/test` (Conventional Tests / Evals) | Medium-Low | Fast & cheap models | Gemini 2.5 Flash-Lite, Claude Haiku 5, GPT-5.6 Luna |
| `/code-simplify` (Security & Refactor) | High | Security-conscious reasoning models | Gemini 3.1 Pro, Claude Sonnet 5, GPT-5.6 Sol |
| `/ship` (Documentation, Changelog) | Low | Fast, text-optimized models | Gemini 2.5 Flash-Lite, Claude Haiku 5, GPT-5.6 Luna |

---

## File Header Template

All source files must include a header comment in the appropriate syntax for the language.
Use the fields above to generate it. Always include the framework credit line.

**Example (JavaScript / CSS):**
```
// =============================================================================
// [Project Name] — [Description]
// Copyright (c) [Year] [Author / Company]
// Licensed under the [License] License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
```

**Example (Python):**
```
# =============================================================================
# [Project Name] — [Description]
# Copyright (c) [Year] [Author / Company]
# Licensed under the [License] License. See LICENSE for details.
# Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
# =============================================================================
```

**Example (HTML):**
```
<!--
  [Project Name] — [Description]
  Copyright (c) [Year] [Author / Company]
  Licensed under the [License] License. See LICENSE for details.
  Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
-->
```

**Example (Java / C# / Go):**
```
// =============================================================================
// [Project Name] — [Description]
// Copyright (c) [Year] [Author / Company]
// Licensed under the [License] License. See LICENSE for details.
// Built with dbv-specs-ops · https://github.com/davidbuenov/dbv-specs-ops
// =============================================================================
```

---

> 🛠️ Framework SDD creado por **[David Bueno Vallejo](https://github.com/davidbuenov)** — libre y gratuito · [dbv-specs-ops](https://github.com/davidbuenov/dbv-specs-ops)
