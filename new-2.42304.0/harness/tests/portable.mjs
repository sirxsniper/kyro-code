// Test helpers that keep the end-to-end fixtures runnable on Windows as well as macOS and Linux.
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/**
 * Where a fixture's local IPC server listens: a Unix socket file in `dir` on macOS/Linux, a named pipe on Windows
 * (which has no socket files; the app's own agent-tools channel uses a pipe there too).
 */
export function ipcPath(dir, name = 's') {
  if (process.platform !== 'win32') return path.join(dir, name)
  return `\\\\.\\pipe\\kyro-test-${name}-${crypto.randomBytes(8).toString('hex')}`
}

let shim = null

/**
 * The executable a CodexClient fixture launches for the real core. macOS/Linux run the script by its shebang; Windows
 * cannot spawn a .mjs file, so it gets a .cmd shim that runs this Node on the script (as npm's own shims do), which
 * CodexClient runs through cmd.exe.
 */
export function coreExecutable(script) {
  if (process.platform !== 'win32') return script
  if (shim && fs.existsSync(shim)) return shim
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kyro-core-shim-'))
  shim = path.join(dir, 'kyro-core.cmd')
  fs.writeFileSync(shim, `@echo off\r\n"${process.execPath}" "${script}" %*\r\n`)
  return shim
}
