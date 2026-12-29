import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:https'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { promisify } from 'node:util'
import { launch } from './fixture.ts'
import { mailbox } from './mailbox.mjs'

test('B02 separa os alertas de HTTPS e espaço, sem publicar endereços ou caminhos', async (t) => {
  const app = await launch(4173)
  t.after(app.stop)
  const mail = await mailbox()
  t.after(mail.stop)
  let mode = 'ready'
  const paths: string[] = []
  const web = createServer(mail.tls, async (req, res) => {
    paths.push(req.url!)
    res.setHeader('content-type', 'application/json')
    res.setHeader('cache-control', mode === 'cache' ? 'public' : 'no-store')
    res.setHeader('strict-transport-security', mode === 'hsts' ? 'max-age=0' : 'max-age=31536000')
    if (mode === 'down') res.statusCode = 503
    if (mode === 'redirect') {
      res.statusCode = 301
      res.setHeader('location', '/segredo')
    }
    res.end(mode === 'bad' ? '{"ok":"true"}' : await (await fetch(app.url + '/api/health')).text())
  })
  web.listen(0, '127.0.0.1')
  await once(web, 'listening')
  t.after(() => {
    if (web.listening) web.close()
  })
  const address = web.address()
  assert.ok(address && typeof address === 'object')
  const origin = 'https://127.0.0.1:' + address.port
  async function run(exit: number, health: string, storage: string, override: Record<string, string> = {}) {
    const env = {
      PATH: process.env.PATH,
      NODE_EXTRA_CA_CERTS: mail.env.NODE_EXTRA_CA_CERTS,
      PUBLIC_ORIGIN: origin,
      DATA_DIR: resolve(app.folder),
      PM_MIN_FREE_MIB: '1',
      ...override,
    }
    const result = await promisify(execFile)(process.execPath, ['scripts/check-operations.mjs'], {
      env,
    }).then(
      ({ stdout, stderr }) => ({ code: 0, stdout, stderr }),
      (e: { code: number; stdout: string; stderr: string }) => e,
    )
    assert.equal(result.stderr, '')
    assert.equal(result.code, exit)
    assert.deepEqual(JSON.parse(result.stdout), { health, storage })
  }
  await run(0, 'ok', 'ok')
  const high = { PM_MIN_FREE_MIB: '100000000' }
  await run(2, 'ok', 'low', high)
  for (mode of ['down', 'cache', 'hsts', 'redirect', 'bad']) await run(1, 'failed', 'ok')
  await run(3, 'failed', 'low', high)
  mode = 'ready'
  await run(2, 'ok', 'unknown', { DATA_DIR: resolve(app.folder, 'uploads') })
  await run(2, 'ok', 'invalid', { PM_MIN_FREE_MIB: '0' })
  await run(1, 'invalid', 'ok', { PUBLIC_ORIGIN: origin + '/privado' })
  await run(1, 'invalid', 'ok', { PUBLIC_ORIGIN: origin.replace('https', 'http') })
  await run(1, 'invalid', 'ok', { NODE_TLS_REJECT_UNAUTHORIZED: '0' })
  await run(1, 'failed', 'ok', { NODE_EXTRA_CA_CERTS: '' })
  assert.deepEqual(paths, new Array(10).fill('/api/health'))
  await new Promise<void>((r) => web.close(() => r()))
  await run(1, 'failed', 'ok')
})
