import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter, once } from 'node:events'
import express from 'express'
import { createServer } from 'node:net'
import { networkInterfaces } from 'node:os'
import { DatabaseSync } from 'node:sqlite'
import { launch } from './fixture.ts'
import { apiMetrics, operationalMetrics } from '../server/operationalMetrics.ts'

test('A saúde do serviço requer a linha de controle e falha sem expor dados do banco', async (t) => {
  const { url, folder, stop } = await launch(4171)
  t.after(stop)
  const db = new DatabaseSync(folder + '/personal.sqlite')
  t.after(() => db.close())
  async function probe(ok: boolean) {
    const response = await fetch(url + '/api/health')
    assert.equal(response.status, ok ? 200 : 503)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.deepEqual(await response.json(), { ok })
  }
  await probe(true)
  db.exec('UPDATE vault_meta SET id=2 WHERE id=1')
  await probe(false)
  db.exec('UPDATE vault_meta SET id=1 WHERE id=2')
  await probe(true)
  db.exec('ALTER TABLE vault_meta RENAME TO unavailable')
  await probe(false)
  db.exec('ALTER TABLE unavailable RENAME TO vault_meta')
  await probe(true)
})

test('A API de ensaio atende no loopback e não ocupa o endereço da rede local', async (t) => {
  const port = 4172
  const { url, stop } = await launch(port)
  t.after(stop)
  assert.equal((await fetch(url + '/api/health')).status, 200)
  // A second listener can acquire this port only when the API did not bind to all interfaces.
  const address = Object.values(networkInterfaces())
    .flat()
    .find((ip) => ip?.family === 'IPv4' && !ip.internal)
  if (!address) return
  const other = createServer((socket) => socket.destroy())
  t.after(() => {
    if (other.listening) other.close()
  })
  other.listen(port, address.address)
  await once(other, 'listening')
})

class Reply extends EventEmitter {
  statusCode = 200
  readonly privateData = 'identificador-reservado'
}

test('O middleware ignora sondas de saúde com e sem barra final e conta as outras rotas da API', async (t) => {
  const output: string[] = []
  const metrics = operationalMetrics('1', (entry) => output.push(entry))
  const app = express()
  app.enable('case sensitive routing')
  app.use(apiMetrics(metrics.observe))
  app.get('/api/health', (_req, res) => res.json({ ok: true }))
  app.get('/api/health/history', (_req, res) => res.sendStatus(204))
  app.get('/pagina', (_req, res) => res.sendStatus(204))
  const server = app.listen(0, '127.0.0.1')
  t.after(() => {
    server.close()
  })
  await once(server, 'listening')
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  const get = (path: string) => fetch('http://127.0.0.1:' + address.port + path)
  for (const path of ['/api/health', '/api/health/']) {
    for (let i = 0; i < 10; i++) {
      const response = await get(path + (i % 2 ? '?probe=1' : ''))
      assert.equal(response.status, 200)
      assert.deepEqual(await response.json(), { ok: true })
    }
    metrics.report()
    assert.deepEqual(output, [], path)
  }
  for (let i = 0; i < 10; i++) assert.equal((await get('/api/health/history')).status, 204)
  await get('/pagina')
  metrics.report()
  assert.deepEqual(
    output.map((line) => JSON.parse(line)),
    [{ api: { completed: 10, clientError: 0, serverError: 0, interrupted: 0 } }],
  )
})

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
