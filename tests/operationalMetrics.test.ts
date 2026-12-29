import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { operationalMetrics } from '../server/operationalMetrics.ts'

class Reply extends EventEmitter {
  statusCode = 200
  readonly privateData = 'identificador-reservado'
}

test('Os contadores técnicos ficam desligados por padrão e não acrescentam observadores às respostas', () => {
  const output: string[] = []
  for (const value of [undefined, '', '0', 'true']) {
    const metrics = operationalMetrics(value, (entry) => output.push(entry))
    const reply = new Reply()
    metrics.observe(reply)
    assert.deepEqual(reply.eventNames(), [])
    metrics.report()
  }
  assert.deepEqual(output, [])
})

test('O resumo de uma hora conta cada resposta uma vez, sem identificadores nem grupos pequenos', () => {
  const output: string[] = []
  const metrics = operationalMetrics('1', (entry) => output.push(entry))
  function send(status: number, closed = false) {
    const reply = new Reply()
    reply.statusCode = status
    metrics.observe(reply)
    if (!closed) reply.emit('finish')
    reply.emit('close')
    assert.deepEqual(reply.eventNames(), [])
  }
  for (let i = 0; i < 9; i++) send(200)
  metrics.report()
  assert.deepEqual(output, [])
  for (let i = 0; i < 7; i++) send(200)
  send(403)
  send(503)
  send(200, true)
  metrics.report()
  assert.equal(output.length, 1)
  assert.deepEqual(JSON.parse(output[0]), {
    api: { completed: 7, clientError: 1, serverError: 1, interrupted: 1 },
  })
  assert.doesNotMatch(output[0], /identificador-reservado/)
  metrics.report()
  assert.equal(output.length, 1)
})
