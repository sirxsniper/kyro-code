// The core's crash record (packages/codex-app-server/src/crash-record.js): a fatal reason reaches core-crash.log and
// the process still exits exactly as it would without the record.
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'

const moduleUrl = pathToFileURL(fileURLToPath(new URL('../packages/codex-app-server/src/crash-record.js', import.meta.url))).href

function run(body) {
  const state = mkdtempSync(join(tmpdir(), 'kyro-crash-'))
  const script = `await import(${JSON.stringify(moduleUrl)});\n${body}`
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    env: { ...process.env, CODE_DESKTOP_CORE_STATE: state }, encoding: 'utf8', timeout: 20000,
  })
  const file = join(state, 'core-crash.log')
  const log = existsSync(file) ? readFileSync(file, 'utf8') : ''
  rmSync(state, { recursive: true, force: true })
  return { ...result, log }
}

test('an uncaught exception is recorded and still ends the process with a failure', () => {
  const { status, log, stderr } = run(`setTimeout(() => { throw new Error('boom-exception') }, 0)`)
  assert.notEqual(status, 0)
  assert.match(stderr, /boom-exception/)
  assert.match(log, /uncaught exception: Error: boom-exception/)
})

test('an unhandled rejection with no other listener still crashes the process (Node default) and is recorded', () => {
  const { status, log } = run(`Promise.reject(new Error('boom-rejection'))`)
  assert.notEqual(status, 0)
  assert.match(log, /boom-rejection/)
})

test('with the Harness listener installed, the rejection is recorded and that listener decides the exit', () => {
  const { status, log } = run(`process.on('unhandledRejection', () => { process.exitCode = 7 }); Promise.reject(new Error('boom-owned'))`)
  assert.equal(status, 7)
  assert.match(log, /unhandled rejection: Error: boom-owned/)
})

test('a clean exit writes nothing', () => {
  const { status, log } = run(`process.exitCode = 0`)
  assert.equal(status, 0)
  assert.equal(log, '')
})
