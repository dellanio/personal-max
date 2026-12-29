import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs'
import { once } from 'node:events'
import { resolve } from 'node:path'
import { createInterface } from 'node:readline'
type Environment = Record<string, string | undefined>
export async function launch(
  port: number,
  environment: Environment = {},
  cwd = process.cwd(),
  consumeStderr?: (line: string) => boolean,
) {
  mkdirSync('test-results', { recursive: true })
  const folder = mkdtempSync('test-results/isolated-')
  const create = () => {
    const child = spawn(process.execPath, [resolve('server/app.ts')], {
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
        NUTRITION_ENABLED: '',
        NUTRITION_AUTHORS: undefined,
        NUTRITION_CLAMD_PORT: '',
        VAPID_SUBJECT: '',
        VAPID_PUBLIC_KEY: '',
        VAPID_PRIVATE_KEY: '',
        PORTAL_PROXY_IP: '',
        SMTP_HOST: '',
        SMTP_PORT: '',
        SMTP_FROM: '',
        SMTP_USER: '',
        SMTP_PASSWORD: '',
        ...environment,
        PM_BIND_HOST: '127.0.0.1',
        ASSESSMENT_KEY_FILE: resolve(folder, 'assessments.key'),
        PORT: String(port),
        DATA_DIR: resolve(folder),
      },
      stdio: ['ignore', 'pipe', consumeStderr ? 'pipe' : 'inherit'],
    })
    if (consumeStderr && child.stderr) {
      createInterface({ input: child.stderr }).on('line', (line) => {
        if (!consumeStderr(line)) process.stderr.write(line + '\n')
      })
    }
    return child
  }
  let server = create()
  async function ready() {
    await Promise.race([
      once(server.stdout!, 'data'),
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
  async function restart(overrides: Environment) {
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
