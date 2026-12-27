import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const options = process.argv.slice(2)
if (options.length > 1 || (options.length && !['--check', '--apply'].includes(options[0]))) {
  console.error('Use npm run memory, npm run memory -- --check ou npm run memory -- --apply.')
  process.exit(2)
}

const data =
  process.env.AI_MEMORY_DATA_DIR ||
  join(process.env.XDG_DATA_HOME || join(homedir(), '.local', 'share'), 'ai-memory')
let token = process.env.AI_MEMORY_AUTH_TOKEN
if (!token) {
  try {
    token = readFileSync(join(data, 'auth-tokens', 'default'), 'utf8').trim()
  } catch {
    console.error('Confira a instalação local do AI Memory e as instruções em .memory/README.md.')
    process.exit(1)
  }
}

// O token fica no ambiente do processo local e o endereço é fixo.
const families = ['contexto', 'concepts', 'decisions', 'gotchas', 'procedures']
const result = spawnSync(
  'ai-memory-wikisync',
  [
    'sync',
    '--server',
    'http://127.0.0.1:49374',
    '--workspace',
    'default',
    '--project',
    'dellanio-personal-max',
    '--dest',
    '.memory',
    ...families.flatMap((name) => ['--include', name]),
    ...options,
  ],
  {
    cwd: resolve(import.meta.dirname, '..'),
    env: { ...process.env, AI_MEMORY_AUTH_TOKEN: token },
    stdio: 'inherit',
  },
)
if (result.error) console.error('Não foi possível executar ai-memory-wikisync. Consulte .memory/README.md.')
process.exitCode = result.status ?? 1
