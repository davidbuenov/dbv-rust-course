# Microsoft Store listing — English (United States)

> Copy each field as is into Partner Center (**Store listings → English (United States)**). Limits come from Microsoft's
> documentation (`add-and-edit-store-listing-info` and `screenshots-and-images`, read on 2026-12-22); `node store/contar.mjs`
> counts each text. The Spanish listing is in [ficha.es.md](./ficha.es.md).

---

## Product name

**DBV Rust desde Cero**: the name reserved in Partner Center and the only one in the package, so the Store shows it in every
language. Inside the app, in English, it reads "Rust from Scratch".

---

## Description *

*(required, up to 10,000 characters of plain text)*

```text
Rust from Scratch is a complete, free course on the Rust language as a desktop app. You read the theory, solve challenges and exercises against the real compiler output, and Professor Rust and his son Baby Rust keep you company in every topic. The course was written in Spanish; the English version is an AI translation and is labelled as such.

Rust has a reputation for being hard. Often the problem is learning it alone: a book won't tell you when you get something wrong, and an AI chat hands you the whole answer before you've had a chance to think. This course sits in between: it lets you make mistakes, explains the error in the compiler's own words and gives you a hint, not the answer.

What makes it different:
• Professor Rust and Baby Rust, two 3D characters that react to what you do. The professor cheers you on and gives you hints; Baby Rust laughs at your mistakes and asks what you didn't dare to. Show them animated, still, or hide them.
• "I come from…": tell it which language you know (Python, JavaScript/TypeScript, C#, Java or C++) and you'll see it side by side with Rust, with the real output of both programs and the classic trap for people coming from there.
• Clickable errors: every compiler error code opens the official rustc --explain text and takes you to the chapter that covers it.
• Spaced review: challenges you miss come back after 1, 3, 7 and 14 days until you master them.
• When you solve an exercise, clippy's advice on your code and your version next to the reference solution.
• Step-by-step memory diagrams: the stack, the heap, moves and borrows, line by line.

The content: 28 chapters, from first steps to concurrency, async programming, a web server and a desktop app, with 199 challenges and exercises checked by the compiler. Challenges come in four kinds (predict, spot the line, fix and explain) and exercises have tests.

It really runs. With Rust installed, everything compiles on your computer. Without it, programs go to the official Rust Playground, only when you press "Run" and after asking you the first time.

An AI tutor that won't do your homework (optional). If you connect an AI, the tutor sees your code and the exact compiler output and gives you the next hint; the solution only comes if you ask for it. If your code already works, it explains what it does and why. It can propose new exercises, which the course checks with the compiler before showing them to you. Use a local AI (Ollama, LM Studio, llama.cpp), a cloud one with your own key (Anthropic, OpenAI, Gemini, OpenRouter) or your subscription through its agent (Claude Code, Codex, Gemini CLI, Copilot, Antigravity). With a local AI, nothing leaves your computer.

No accounts, no ads and no telemetry. Your progress is saved on your computer and you can export it to a file. Course and interface in English and Spanish, ten colour themes, keyboard navigation and a reduce-motion option.

Free and open source (MIT licence). Rust and the Rust logo are trademarks of the Rust Foundation; this course is not affiliated with it.
```

---

## What's new in this version

*(up to 1,500 characters; this is the first Store release)*

```text
First release on the Microsoft Store.

• 28 Rust chapters, with 199 challenges and exercises checked by the compiler.
• Professor Rust and Baby Rust keep you company in every topic and react to your hits and misses.
• "I come from…" Python, JavaScript/TypeScript, C#, Java or C++, with the real output of each program.
• Clickable compiler errors, clippy when you solve an exercise, and compare with the solution.
• Spaced review of the challenges you missed.
• Optional AI tutor that gives hints, not answers, and explains your code once it works.
```

---

## Product features

*(up to 20, no more than 200 characters each)*

1. 28 Rust chapters, from first steps to async, a web server and a desktop app
2. 199 challenges and exercises against the real compiler output
3. Professor Rust and Baby Rust: two 3D characters that react to what you do
4. A chat between the two characters in every topic, with the questions a beginner would ask
5. "I come from…" Python, JavaScript/TypeScript, C#, Java or C++: your language next to Rust
6. Four kinds of challenge: predict, spot the line, fix and explain, with step-by-step hints
7. Exercises with tests in a built-in code editor
8. Clickable compiler errors: the official explanation and the chapter that covers them
9. clippy advice when you solve an exercise, and your code next to the solution
10. Spaced review: missed challenges come back after 1, 3, 7 and 14 days
11. Step-by-step memory diagrams: stack, heap, moves and borrows
12. Runs with your installed Rust or, if you don't have it, on the official Playground
13. Optional AI tutor that gives hints, not answers, and explains code that already works
14. Local AI, cloud AI with your own key, or your subscription (Claude Code, Codex, Gemini CLI…)
15. Extra exercises proposed by the AI and checked by the compiler before you see them
16. Its own MCP server for your AI agent, which never runs code on your behalf
17. No accounts, no ads, no telemetry; progress stays local and can be exported
18. Course and interface in English (AI-translated) and Spanish
19. Ten colour themes, keyboard navigation and a reduce-motion option
20. Free and open source (MIT)

---

## Screenshots

*(up to 10 desktop screenshots, PNG at 1366×768 or larger; upload them in this order from `docs/screenshots/`; caption up
to 200 characters)*

| Order | File | Caption |
| --- | --- | --- |
| 1 | `01-portada_en.png` | Home: progress, today's review and "Which language do you come from?" |
| 2 | `02-dialogo_en.png` | Each topic includes a chat between Professor Rust and Baby Rust |
| 3 | `03-vengo-de_en.png` | "I come from…": your language next to Rust, with the real output and the classic trap |
| 4 | `04-reto-baby_en.png` | Challenges with instant feedback… and Baby Rust laughing when you miss |
| 5 | `05-error-explicado_en.png` | Compiler errors are clickable: the official explanation and where the course covers it |
| 6 | `06-tutor-pista_en.png` | The AI tutor gives a hint, not the solution, and quotes the exact error |
| 7 | `07-tutor-explica_en.png` | If your code already works, the tutor explains it instead of giving you another hint |
| 8 | `08-clippy-comparar_en.png` | When you solve an exercise: clippy tips and your code next to the solution |
| 9 | `09-ejercicio-ia_en.png` | Your AI agent proposes new exercises over MCP; the app checks that they compile |
| 10 | `10-diagrama-memoria_en.png` | Step-by-step memory diagrams, in ten colour themes |

Compiler and clippy output in the screenshots is real; the tutor's replies are examples, since they depend on the AI you
connect. The exercise code keeps its original Spanish names. Regenerate them with `npm run capturas`.

---

## Additional fields

### Short title

*(up to 50 characters; optional)*

DBV Rust from Scratch

### Short description

*(the first 270 characters are shown)*

```text
Learn Rust with a tutor that gets you: 28 chapters, 199 challenges and exercises against the real compiler, Professor Rust and Baby Rust, "I come from…" your language, and an optional AI that gives hints, not answers. Free, local, no account.
```

### Search terms

*(Microsoft's pages don't state the limit: check it in the form. Seven short ones)*

- rust
- learn rust
- rust course
- programming
- borrow checker
- coding tutor
- rust exercises

### Copyright and trademark info

© 2026 David Bueno Vallejo. Rust and the Rust logo are trademarks of the Rust Foundation; this course is not affiliated with it.

### Additional license terms

*(blank: the Store's standard terms apply; the code is MIT)*

### Developed by

David Bueno Vallejo

---

## Submission properties (not part of the listing)

- **Website:** https://davidbuenov.github.io/dbv-rust-course/en/
- **Support contact:** https://github.com/davidbuenov/dbv-rust-course/issues
- **Privacy policy:** https://davidbuenov.github.io/dbv-rust-course/privacy.html

---

## Notes for certification

*(Partner Center: **Submission options → Additional Testing Info → Description**, up to 6,000 characters. Only the
certification team sees it. Leave the **Credentials** table empty. There is one field for the whole submission: paste this
English version.)*

```text
Rust from Scratch (published as "DBV Rust desde Cero") is an interactive course on the Rust programming language: theory, challenges, and exercises that are compiled and tested.

The source code is available at: https://github.com/davidbuenov/dbv-rust-course

NO CREDENTIALS REQUIRED
No account, sign-in or payment. Every feature is available from the first launch.

RUST DOES NOT NEED TO BE INSTALLED
- If Rust is not installed, the code in the editor is sent to the official Rust Playground (play.rust-lang.org) only when the user presses "Run", and after asking for permission the first time. This needs an internet connection.
- If Rust is installed, the app uses it and everything is compiled and run on the computer.
- Reading the course and solving the "Predict" and "Point out" challenges works offline.

QUICK 2-MINUTE TEST
1. Launch the app. The language follows the system (English or Spanish) and can be changed in the top bar.
2. On the home page press "Start the course".
3. In the chapter list on the left, open "First steps".
4. Scroll to the exercise "A greeting with formatting" and press "Open in the editor".
5. In the editor, replace todo!() with: format!("Hola, {nombre}!")
6. Press "Run". Without Rust, a dialog asks "Send the code to the Rust Playground?": press "Send and run".
7. The output shows the tests, and the message "Solved! All the tests pass." appears.
8. Optional: in "Preferences", change where the code runs, the "I come from..." language, or show the two 3D characters animated, still or hidden.

AI IS OPTIONAL AND OFF BY DEFAULT
- The whole course works without AI. Nothing is contacted until the user connects one from "Preferences" > "Connect an AI...".
- The user can connect local models (Ollama, LM Studio, llama.cpp), cloud models with their own API key (kept in Windows Credential Manager), or command-line agents they installed and signed in to themselves (Claude Code, Codex, Gemini CLI, Copilot, Antigravity).
- The app includes a local MCP server for those agents. It uses a named pipe, never a network port, and cannot run code: only the user can, by pressing "Run".

WHY THE APP NEEDS runFullTrust
It is a Win32 desktop app (Tauri). It starts the Rust compiler installed by the user (rustc and cargo), runs the student's own programs, and starts the AI agent the user chooses. These are the core features of a programming course. Each program runs with a time limit and can be stopped with "Stop".

FILES AND NETWORK
- Progress and settings stay in the app's data folder. Programs are compiled in temporary folders.
- If an exercise uses external crates, cargo downloads them from crates.io only after the user accepts a notice.
- No telemetry, no ads, no tracking.
```

### Justification for `runFullTrust`

*(Partner Center asks for it separately, under **Submission options**, because it is a restricted capability.)*

```text
The app is a Rust programming course packaged as a Win32 desktop app (Tauri). It needs runFullTrust to start the Rust compiler installed by the user (rustc and cargo), to run the programs the student writes, each with a time limit, and to start the AI agent the user chooses to connect (optional). Everything starts from a user action.
```
