/**
 * Crash record for the core process.
 *
 * DeepSeek Harness fails loud: any uncaught exception or unhandled rejection ends the process with exit 1, and the
 * reason goes to stderr. The desktop app keeps only the last 2 KiB of that stderr and shows none of it, so a core
 * that died during a session left nothing to diagnose. This module appends each fatal reason to
 * `<core state>/core-crash.log` (CODE_DESKTOP_CORE_STATE, default <DSH_HOME>/code-desktop), rotated at 1 MiB.
 *
 * It observes only: the exit itself is unchanged. Exceptions are read through `uncaughtExceptionMonitor`, which
 * never alters handling. Rejections need an `unhandledRejection` listener, and any listener disables Node's default
 * crash; so while this one is the only listener (before the Harness installs its own), it rethrows the reason and the
 * process ends exactly as it would have without it.
 */
import { appendFileSync, mkdirSync, renameSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { inspect } from 'node:util'
import { resolveDshHome } from '@deepseek-ai/dsh-home-paths'

export const CRASH_LOG_NAME = 'core-crash.log'
const MAX_BYTES = 1024 * 1024

/** The crash log path for the current environment. */
export function crashLogPath(env = process.env) {
  return join(env.CODE_DESKTOP_CORE_STATE || join(resolveDshHome(), 'code-desktop'), CRASH_LOG_NAME)
}

/** Append one fatal reason; never throws (a crash record must not cause a second failure). */
export function recordCrash(kind, reason, { file = crashLogPath(), now = new Date() } = {}) {
  try {
    mkdirSync(dirname(file), { recursive: true })
    try { if (statSync(file).size > MAX_BYTES) renameSync(file, `${file}.1`) } catch {}
    const detail = inspect(reason, { depth: 4, maxArrayLength: 50, breakLength: Infinity })
    appendFileSync(file, `${now.toISOString()} pid ${process.pid} ${process.platform}-${process.arch} node ${process.version} ${kind}: ${detail}\n`)
    return true
  } catch {
    return false
  }
}

let installed = false

/** Install the observers once per process. */
export function installCrashRecord(proc = process) {
  if (installed) return
  installed = true
  proc.on('uncaughtExceptionMonitor', (error, origin) => {
    recordCrash(origin === 'unhandledRejection' ? 'unhandled rejection' : 'uncaught exception', error)
  })
  const onRejection = (reason) => {
    // Alone, this listener would swallow the rejection: hand it back to Node's default (an uncaught exception,
    // which the monitor above records). Once the Harness listener exists, it owns the exit; just record.
    if (proc.listenerCount('unhandledRejection') <= 1) throw reason
    recordCrash('unhandled rejection', reason)
  }
  proc.on('unhandledRejection', onRejection)
}

installCrashRecord()
