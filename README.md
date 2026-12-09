# Kyro

**A private AI agent that does the work, on your own machine.**

Kyro is a Windows desktop application built by **WebDNS**. You give it an objective — ship a page, fix a red CI run, audit forty files, read a contract, refactor a module — and it plans the work, executes it against your real files, shell and browser, verifies the result, and hands back something finished.

It is not a chat window with a file picker bolted on. Kyro runs in a workstation: a sandboxed filesystem, a real PowerShell/`cmd` terminal over ConPTY, a Chromium it can drive and inspect, a preview pane you both look at, and a live task list you can watch it work through.

- **Model:** Kyro-1M, a private 1M-token-context model served by WebDNS over the **Skynest** endpoint. Point it at any other provider if you prefer.
- **Licence:** MIT. See [Credits & licence](#credits--licence).
- **Status:** ships and runs on Windows 10/11 x64. This is a Windows fork of a Mac-first project — see [Windows support](#windows-support).

---

## What Kyro does

**Agentic execution.** Decomposes an objective into a visible task list, then runs `act → observe → correct` until the exit condition holds. Long-running commands move to the background instead of blocking; failures get investigated, not blindly retried.

**Plan mode and approvals.** Kyro can read everything and commit to nothing until you approve the approach. Destructive or irreversible actions — deletes, moves outside the workspace, pushes, sends — stop at an approval card that shows the resolved target.

**Guarded reach.** File writes are confined to the workspace you grant. Wider access is a one-shot, per-command escalation you approve, not a standing permission.

**Code intelligence.** Repository comprehension, cross-file refactors, test triage, scoped diffs. It searches content and paths before editing, and reads a file before changing it.

**One million tokens of context.** The whole project, the ticket history, the annotated document — in a single pass, rather than a fragment guessed at.

**Terminals and preview.** Real shells via node-pty/ConPTY, a preview pane for dev servers, and in-app verification: console messages, network requests, computed styles, screenshots at other viewport sizes.

**Parallel subagents and workflows.** Fan focused work out to independent agents with phases, concurrency limits and a spend ceiling, and merge structured results.

**MCP, skills, plugins, hooks.** Attach tool servers, teach routines, extend the agent without forking it.

**Everything else in the app.** Permission modes, side chats, session rail with a context breakdown, files and changes panes, goal persistence, chapter markers, a command palette, and an English / 简体中文 interface.

## Models and providers

Kyro is provider-neutral by design. The built-in core connects to your Skynest endpoint; the app also ships presets for **GLM, Kimi, Qwen, MiniMax, MiMo, Claude, OpenAI, Gemini, OpenRouter** and any OpenAI-compatible custom endpoint.

API keys and base URLs live in **Settings › Models** — in the app's own settings store, never in a conversation. You pay your provider directly; there is no Kyro account and no subscription.

Per model you can set a display name, context window, image-input support and effort level (`low` / `high` / `max`).

## Windows support

The upstream project this fork began from targets macOS. These Windows-specific defects are **fixed and covered by the project's own tests**:

| Fixed | Effect you can see |
|---|---|
| Shell preference | Terminal tabs and Monitors use your `%ComSpec%` default instead of being forced into PowerShell |
| Editor discovery | Editor lookup honours the requested user folder rather than the ambient `%LOCALAPPDATA%` |
| Typography | Segoe UI Variable / Cascadia are declared for Windows, below the specificity of a font you choose in Settings |
| Scrollbar layout | One reserved lane on Windows instead of two, so centred columns stop sitting off-centre |
| Window caption | The first-run drag strip and the transcript skeleton stop colliding with the Windows caption buttons |
| First paint | `data-platform="win32"` is set before styles apply, so Windows no longer renders one macOS-styled frame |
| **Build pipeline** | Generators wrote host-separated paths into committed manifests, so `prepare:ui` and `npm run build` **could not pass on Windows at all**. They now exit 0 |

**Still macOS-only on Windows today:** Computer Use (native accessibility module), voice dictation, Office/PDF document conversion, "Record a skill", the Chrome extension bridge, and keep-awake during long runs. These are listed honestly because otherwise they silently do nothing on Windows.

## Requirements

- Windows 10 or 11, x64.
- Node.js 22.19 or newer for development (24.x is what this fork is built and tested with).
- An API key for whichever model provider you choose.

## Building from source

This repository contains the **source**, not the complete build inputs. The design-system CSS, fonts and icon assets under `reference/` and `app/public/assets/v1/` are **not committed** — a fresh clone therefore will not build until you provide them. That is inherited from upstream, not an omission here.

```powershell
cd new-2.42304.0/harness ; npm install
cd ../app               ; npm install
npm run build                           # prepare:ui (generator verification) + vite build
node scripts/package-win-local.mjs      # -> ../releases/OpenClaude Desktop-win32-x64
node scripts/install-win-local.mjs      # -> %LOCALAPPDATA%\Programs\... + Start Menu / Desktop shortcut
```

`install-win-local.mjs` replaces a previous install of its own making; it refuses to touch anything else at the target path. Close the app before running it — deleting a running install partway is how you end up with neither copy.

Tests: `npm test` in both `app/` and `harness/`.

## Repository layout

| Path | What it is |
|---|---|
| `new-2.42304.0/` | **The shipped UI.** What the installed Windows app (0.2.189) is built from |
| `next-4.16336.0/` | Next-generation UI, in development; not every area is restored |
| `old-2.31226.0/` | The previous UI (0.2.186), kept for reference |
| `…/app/` | Electron 44 + React 19 + Vite 8 renderer and main process |
| `…/harness/` | The agent core that speaks to model providers |
| `…/app/src/generated/` | UI components produced by the generators in `app/scripts/extract-*.mjs` — regenerate, don't hand-edit |

## Data and privacy

Everything stays on your machine: settings, sessions and history under `%APPDATA%\OpenClaude Desktop`, and the agent core's state under `~/.dsh`. Only the conversation you start is sent to the provider you configured. There is no telemetry endpoint and no account.

## Troubleshooting

- **Terminal won't open / no ConPTY** — check that `node_modules/node-pty/prebuilds/win32-x64` survived packaging; it must sit unpacked beside `app.asar`.
- **UI falls back to a serif font** — the Windows font tokens were overridden by a custom theme; check Settings › Appearance.
- **The app launches but a feature is missing** — see [Windows support](#windows-support); macOS-only features are gated out, not broken.

## Roadmap

1. Finish the Windows pass: keep-awake via `powerSaveBlocker`, a Quick Entry hotkey, a Windows Chrome native-host registration, and process-tree teardown that stops orphaned cores.
2. Protect Windows system roots in the folder policy — today the protected-root list is POSIX-shaped, so `C:\Windows`, `Program Files` and `NTUSER.DAT` are not covered.
3. Make the whole test suite portable, so Windows changes can be validated instead of eyeballed.
4. Port, or clearly gate, the macOS-only features listed above.

## Credits & licence

MIT © 2026 oleyyu / FuckAssropic — see [LICENSE](LICENSE). Third-party notices and licence texts are preserved in `app/build/editor-notices/` and `app/public/third-party/` and are part of this distribution.

This repository is **WebDNS's Windows and Kyro fork of [oleyyu/OpenClaudeDesktop](https://github.com/oleyyu/OpenClaudeDesktop)**, which is itself an unofficial, community recreation of the Claude Desktop interface. Kyro's agent core is the open-source DeepSeek Harness, rebranded in this product as Kyro and configured against the Skynest endpoint.

Kyro and OpenClaude Desktop are **not affiliated with, endorsed by, or sponsored by Anthropic**. "Claude" is a trademark of Anthropic and is named only to describe the interface this project recreates. Model, provider and vendor names are trademarks of their respective owners and are used solely to identify them.
