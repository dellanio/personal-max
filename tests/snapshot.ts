// Small synthetic fixtures only. Neither a backup utility nor an importer for third-party archives.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { hash } from 'node:crypto'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, sep } from 'node:path'
import { unzipSync, zipSync } from 'fflate'

function pack(data: string) {
  const entries: Record<string, Uint8Array> = Object.create(null)
  for (const item of readdirSync(data, { recursive: true, withFileTypes: true })) {
    const path = join(item.parentPath, item.name)
    const name = path
      .slice(data.length + 1)
      .split(sep)
      .join('/')
    assert.ok(item.isFile() || item.isDirectory(), 'Arquivo inesperado no ensaio')
    if (item.isDirectory()) entries[name + '/'] = new Uint8Array()
    else entries[name] = readFileSync(path)
  }
  return zipSync(entries)
}

export function makeSnapshot(folder: string, destination: string) {
  // Keep both keys in a private, temporary directory on the test host.
  const scratch = dirname(folder)
  const keys = mkdtempSync(join(scratch, 'keys-'))
  const cert = join(keys, 'cert.pem')
  const key = join(keys, 'private.pem')
  copyFileSync(join(folder, 'key'), join(keys, 'vault'))
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-keyout',
      key,
      '-out',
      cert,
      '-days',
      '1',
      '-subj',
      '/CN=ensaio',
    ],
    { stdio: 'ignore' },
  )
  const zip = pack(join(folder, 'data'))
  const digest = hash('sha256', zip)
  const maxBuffer = 32 * 1024 * 1024
  const encrypted = execFileSync(
    'openssl',
    ['cms', '-encrypt', '-binary', '-aes-256-gcm', '-outform', 'DER', cert],
    { input: zip, maxBuffer },
  )
  const dir = mkdtempSync(join(destination, 'personalmax-test-'))
  const archive = join(dir, 'data.cms')
  function dispose() {
    // Never remove a user-provided directory recursively.
    if (existsSync(archive)) unlinkSync(archive)
    rmdirSync(dir)
  }
  try {
    writeFileSync(archive, encrypted, { mode: 0o600, flag: 'wx', flush: true })
  } catch (err) {
    dispose()
    throw err
  }

  function restore() {
    let bytes: Buffer
    try {
      bytes = execFileSync(
        'openssl',
        ['cms', '-decrypt', '-binary', '-inform', 'DER', '-recip', cert, '-inkey', key, '-in', archive],
        { maxBuffer, stdio: ['ignore', 'pipe', 'ignore'] },
      )
    } catch {
      throw Error('Falha ao ler a cópia cifrada do ensaio')
    }
    // Only unpack the exact bytes produced locally before the origin was restarted.
    assert.equal(hash('sha256', bytes), digest, 'Conteúdo divergente na cópia cifrada')
    const restored = mkdtempSync(join(scratch, 'restored-'))
    copyFileSync(join(keys, 'vault'), join(restored, 'key'))
    for (const [name, content] of Object.entries(unzipSync(bytes))) {
      const path = join(restored, 'data', name)
      if (name.endsWith('/')) mkdirSync(path, { recursive: true })
      else {
        mkdirSync(dirname(path), { recursive: true })
        writeFileSync(path, content, { flag: 'wx' })
      }
    }
    return restored
  }
  return { archive, restore, dispose }
}
