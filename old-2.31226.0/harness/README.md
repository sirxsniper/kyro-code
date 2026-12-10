# Kyro core

The Kyro core is the agent engine behind the Kyro desktop app. It runs as a child process of the app and speaks the
Codex app-server protocol (newline-delimited JSON-RPC) on stdio. Inside, a Cordis plugin
(`packages/codex-app-server`) drives the agent runtime: agents, sessions, streaming, tools, approvals, sandboxing,
workflows and sub-agents.

```text
Kyro desktop app (Electron)
   │  Codex v2 JSON-RPC, one message per line, stdio
   ▼
node harness/bin/codex-app-server.mjs app-server --stdio
   │  runProfile(profile/ + @code-desktop/dsh-code-desktop-app bundle)
   ▼
agent runtime (same process)
   ├─ packages/codex-app-server   the protocol bridge (this folder)
   ├─ sessions and persistence    ~/.dsh/sessions
   ├─ tools                       bash/pwsh, read, write, edit, glob, grep, web, todo, subagent, workflow …
   ├─ approvals, permission presets and sandbox
   └─ model providers             API keys in ~/.dsh/.credentials.yaml or environment variables
```

The same folder also holds the bridges for the other cores the app can run: `packages/acp-bridge` (ACP agents) and
`packages/opencode-bridge` (OpenCode 1.x/2.x and MiMo Code).

## Requirements

- Node.js 22.19 or newer (24.x is what this is built and tested with), on Windows 10/11, macOS or Linux.
- An API key for the model provider you use.

## Run and test

```sh
npm install                        # first time
npm start                          # stdio server by hand (normally the app starts it)
npm test                           # the unit and end-to-end suite (local fake model servers, no API key)
node tests/fake-model-smoke.mjs    # the real core against a scripted local model server
node tests/live-smoke.mjs          # end to end against a real provider (uses your API key)
```

On Linux the sandboxed tests need [bubblewrap](https://github.com/containers/bubblewrap) (`apt install bubblewrap`);
macOS uses `sandbox-exec`. On Windows shell commands run unconfined, and the permission mode's approvals stand in
front of them (the trade-offs are spelled out in `packages/codex-app-server/src/sandbox-shell.js`).

## Environment

| Variable | Effect |
|---|---|
| `CODE_DESKTOP_CORE=codex` | Use the Codex CLI instead of this core |
| `CODEX_BINARY=<path>` | Explicit app-server executable (highest priority; the UI tests' fake server uses it) |
| `CODE_DESKTOP_DEEPSEEK_CORE=<script>` | Location of this core's entry script |
| `CODE_DESKTOP_NODE=<node>` | The Node.js to run the core with (22.19 or newer) |
| `DSH_HOME` | Runtime home folder (default `~/.dsh`): credentials, sessions, settings |
| `CODE_DESKTOP_PROFILE_DIR` | The core's profile folder (default `<DSH_HOME>/code-desktop/profile`), seeded from `profile/` on first start; plugins you install live there, not in this checkout |
| `CODE_DESKTOP_CORE_STATE` | Bridge state folder (default `<DSH_HOME>/code-desktop`): `threads.json`, `usage-cache.json` and `core-crash.log` |
| `CODE_DESKTOP_CORE_PATCHES` | Extra profile overlay files, separated by the path delimiter, applied in order |
| `CODE_DESKTOP_CORE_SAFE_MODE=1` | Skip every overlay and start with the shipped profile only |
| `CODE_DESKTOP_PNPM` | The pnpm command used to install plugins (default: the pnpm 11 in this folder's dependencies) |

The variable names keep their original prefixes so existing installs and settings keep working.

## Crash record

If the core dies on an uncaught exception or an unhandled rejection, the reason is appended to
`<DSH_HOME>/code-desktop/core-crash.log` (Windows: `%USERPROFILE%\.dsh\code-desktop\core-crash.log`), rotated at 1 MiB.
Attach that file when reporting a crash. The exit behaviour itself is unchanged.

## Profile layers

The core's profile is assembled in layers; a later layer overrides earlier rows by `id` (a row's `config` is
replaced whole, not merged):

```text
profile/cordis.yml ([])
 → dsh-base bundle
 → packages/code-desktop-app/cordis.patch.yml     (this core's bundle: the bridge, startup row, ask-user)
 → profile/cordis.patch.yml                       (shipped local patch)
 → <userData>/harness/overlay.patch.yml           (changes made in Settings › Harness, managed by the app)
 → <userData>/harness/user.patch.yml              (your own patch, applied last)
```

Changes take effect the next time the core starts (Settings › Harness › Restart core).

A minimal plugin row:

```yaml
- insert:
    - id: my-plugin
      name: '@me/dsh-my-plugin'     # a package in this folder's dependencies, or a path relative to the patch file
      config:
        greeting: hello
```

stdout belongs to the protocol: plugins write diagnostics to stderr only.

The full protocol mapping (threads, turns, items, approvals, plan mode, workflows, usage and the bridge's own
extension methods) is documented in [docs/core-reference.zh.md](docs/core-reference.zh.md).

## License

MIT. See [LICENSE](LICENSE), which also carries the notices of the open-source code the core is built on.
