import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs'
import { once } from 'node:events'
export async function launch(port: number, environment: Record<string, string> = {}) {
  mkdirSync('test-results', { recursive: true })
  const folder = mkdtempSync('test-results/isolated-')
  const server = spawn(process.execPath, ['server/app.ts'], {
    env: {
      ...process.env,
      NODE_ENV: 'test',
      SMTP_HOST: '',
      SMTP_PORT: '',
      SMTP_FROM: '',
      SMTP_USER: '',
      SMTP_PASSWORD: '',
      ...environment,
      ASSESSMENT_KEY_FILE: folder + '/assessments.key',
      PORT: String(port),
      DATA_DIR: folder,
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw new Error('Falha ao iniciar servidor')
    }),
  ])
  const url = 'http://localhost:' + port
  async function stop() {
    if (server.exitCode === null) {
      server.kill()
      await once(server, 'exit')
    }
    rmSync(folder, { recursive: true, force: true })
  }
  return { url, stop, folder }
}
