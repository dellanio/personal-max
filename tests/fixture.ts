import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs'
import { once } from 'node:events'
import { resolve } from 'node:path'
export async function launch(port: number, environment: Record<string, string> = {}, cwd = process.cwd()) {
  mkdirSync('test-results', { recursive: true })
  const folder = mkdtempSync('test-results/isolated-')
  const create = () =>
    spawn(process.execPath, [resolve('server/app.ts')], {
      cwd,
      env: {
        ...process.env,
        NODE_ENV: 'test',
        PILOT_ADMIN_IDS: '',
        OPERATIONAL_METRICS: '',
        CUSTOM_DOMAIN_TARGET: '',
        BILLING_SANDBOX: '',
        STRIPE_FIXTURE_PORT: '',
        WEARABLES_SIMULATOR: '',
        SMTP_HOST: '',
        SMTP_PORT: '',
        SMTP_FROM: '',
        SMTP_USER: '',
        SMTP_PASSWORD: '',
        ...environment,
        ASSESSMENT_KEY_FILE: resolve(folder, 'assessments.key'),
        PORT: String(port),
        DATA_DIR: resolve(folder),
      },
      stdio: ['ignore', 'pipe', 'inherit'],
    })
  let server = create()
  async function ready() {
    await Promise.race([
      once(server.stdout, 'data'),
      once(server, 'exit').then(() => {
        throw new Error('Falha ao iniciar servidor')
      }),
    ])
  }
  try {
    await ready()
  } catch (error) {
    rmSync(folder, { recursive: true, force: true })
    throw error
  }
  const url = 'http://localhost:' + port
  async function halt() {
    if (server.exitCode === null) {
      server.kill()
      await once(server, 'exit')
    }
  }
  async function restart(overrides: Record<string, string>) {
    await halt()
    environment = { ...environment, ...overrides }
    server = create()
    await ready()
  }
  async function stop() {
    await halt()
    rmSync(folder, { recursive: true, force: true })
  }
  return { url, stop, folder, restart }
}

export function client(url: string) {
  let cookie = ''
  return async (
    path: string,
    body?: unknown,
    status: number | number[] = 200,
    method = body ? 'POST' : 'GET',
  ) => {
    const res = await fetch(url + '/api/' + path, {
      method,
      headers: { cookie, 'X-Personal-Max': '1', 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const session = res.headers.get('set-cookie')
    if (session) cookie = session.split(';')[0]
    const result = await res.json()
    assert.ok([status].flat().includes(res.status), path + ' ' + res.status + ' ' + (result?.message || ''))
    return result
  }
}
