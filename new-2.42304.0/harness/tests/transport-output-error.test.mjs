// A client that goes away mid-write (EPIPE on POSIX, EOF on a Windows pipe) surfaces as an 'error' event on the
// output stream. Unhandled, that is an uncaught exception and the whole core exits; every transport must treat it
// as a disconnect instead.
import test from 'node:test'
import assert from 'node:assert/strict'
import { PassThrough } from 'node:stream'
import { LineTransport as CoreTransport } from '../packages/codex-app-server/src/transport.js'
import { LineTransport as OpenCodeTransport } from '../packages/opencode-bridge/src/transport.js'
import { LineTransport as AcpTransport } from '../packages/acp-bridge/src/transport.js'

for (const [name, Transport] of [['DeepSeek core', CoreTransport], ['OpenCode bridge', OpenCodeTransport], ['ACP bridge', AcpTransport]]) {
  test(`${name}: an output stream error closes the transport instead of crashing the process`, async () => {
    const input = new PassThrough(), output = new PassThrough()
    let closed = 0
    const transport = new Transport(input, output, { onRequest: async () => ({}), onClose: () => { closed += 1 }, log: () => {} })
    transport.start()
    const pending = transport.request('item/tool/requestUserInput', {})
    const rejected = assert.rejects(pending.promise ?? pending)
    const error = Object.assign(new Error('write EPIPE'), { code: 'EPIPE' })
    // Without a listener, emit('error') throws synchronously: the uncaught exception that ended the core.
    assert.doesNotThrow(() => output.emit('error', error))
    assert.equal(closed, 1)
    assert.equal(transport.closed, true)
    await rejected
    // Later writes are dropped, not thrown.
    assert.doesNotThrow(() => transport.notify('thread/started', {}))
    input.end()
  })
}
