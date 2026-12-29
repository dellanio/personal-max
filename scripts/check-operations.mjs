// Run once on the installation host, using its data directory and public HTTPS origin.
// Only report the two signals. Never forward URLs, filesystem paths or response bodies.
import { stat, statfs } from 'node:fs/promises'
import { join } from 'node:path'

async function availability(origin) {
  if (
    process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0' ||
    !URL.canParse(origin) ||
    !origin.startsWith('https://') ||
    new URL(origin).origin !== origin
  )
    return 'invalid'
  try {
    const res = await fetch(origin + '/api/health', {
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
      cache: 'no-store',
    })
    const headers = res.headers
    if (
      res.status !== 200 ||
      !/^application\/json(?:\s*;|$)/i.test(headers.get('content-type') ?? '') ||
      !/(?:^|,)\s*no-store\s*(?:,|$)/i.test(headers.get('cache-control') ?? '') ||
      !/^max-age=[1-9]\d*(?:\s*;|$)/i.test(headers.get('strict-transport-security') ?? '')
    ) {
      await res.body?.cancel()
      return 'failed'
    }
    const chunks = []
    let size = 0
    for await (const chunk of res.body) {
      size += chunk.length
      if (size > 1024) return 'failed'
      chunks.push(chunk)
    }
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    return body?.ok === true && Object.keys(body).length === 1 ? 'ok' : 'failed'
  } catch {
    return 'failed'
  }
}

async function storage(dir, minimum) {
  if (!dir || !/^[1-9]\d{0,14}$/.test(minimum)) return 'invalid'
  try {
    const db = join(dir, 'personal.sqlite')
    const uploads = join(dir, 'uploads')
    if (!(await stat(db)).isFile() || !(await stat(uploads)).isDirectory()) return 'unknown'
    const volumes = await Promise.all([db, uploads].map((p) => statfs(p, { bigint: true })))
    return volumes.some((v) => v.bavail * v.bsize < BigInt(minimum) * 1048576n) ? 'low' : 'ok'
  } catch {
    return 'unknown'
  }
}

const [health, space] = await Promise.all([
  availability(process.env.PUBLIC_ORIGIN),
  storage(process.env.DATA_DIR, process.env.PM_MIN_FREE_MIB),
])
console.log(JSON.stringify({ health, storage: space }))
process.exitCode = (health === 'ok' ? 0 : 1) + (space === 'ok' ? 0 : 2)
