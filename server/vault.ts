import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import type { DatabaseSync } from 'node:sqlite'
import { resolve, sep } from 'node:path'

type Identity = { owner: string; student: string; id: string; revision: number }
export function recordKey({ owner, student, id, revision }: Identity) {
  return JSON.stringify(['record', owner, student, id, revision])
}
export function photoKey(owner: string, student: string, id: string, pose: string, version: string) {
  return JSON.stringify(['photo', owner, student, id, pose, version])
}
// Each installation owns its key. Bind encrypted content to its record and
// version, so a ciphertext cannot accidentally be read under a different owner.
export function openVault(db: DatabaseSync, dir: string, keyPath = resolve(dir, 'assessments.key')) {
  const path = resolve(keyPath)
  if (
    [resolve('dist'), resolve('public'), resolve(dir, 'uploads')].some((root) =>
      path.startsWith(root + sep),
    )
  )
    throw Error('A chave das avaliações deve ficar fora das pastas públicas.')
  db.exec(`
    PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS vault_meta (id INTEGER PRIMARY KEY, proof BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS assessment_photos (
      owner TEXT NOT NULL,student TEXT NOT NULL,assessment TEXT NOT NULL,pose TEXT NOT NULL,
      version TEXT NOT NULL, authorized TEXT NOT NULL, content BLOB NOT NULL,
      PRIMARY KEY(owner,student,assessment,pose),
      FOREIGN KEY(owner,student,assessment) REFERENCES assessments(owner,student,id) ON DELETE CASCADE
    );`)
  const meta = db.prepare('SELECT proof FROM vault_meta WHERE id=1').get()
  if (!existsSync(path)) {
    if (meta || db.prepare("SELECT 1 FROM assessments WHERE data LIKE 'v1.%' LIMIT 1").get())
      throw Error('Restaure a chave das avaliações antes de iniciar.')
    writeFileSync(path, randomBytes(32), { mode: 0o600, flag: 'wx' })
  }
  const key = readFileSync(path)
  if (key.length !== 32) throw Error('A chave das avaliações deve ter 32 bytes.')
  function seal(input: Uint8Array, context: string) {
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', key, iv)
    cipher.setAAD(Buffer.from(context))
    return Buffer.concat([iv, cipher.update(input), cipher.final(), cipher.getAuthTag()])
  }
  function unseal(input: Uint8Array, context: string) {
    const decipher = createDecipheriv('aes-256-gcm', key, input.subarray(0, 12))
    decipher.setAAD(Buffer.from(context))
    decipher.setAuthTag(input.subarray(-16))
    return Buffer.concat([decipher.update(input.subarray(12, -16)), decipher.final()])
  }
  function pack(data: unknown, ref: Identity) {
    return 'v1.' + seal(Buffer.from(JSON.stringify(data)), recordKey(ref)).toString('base64')
  }
  function unpack(data: string, ref: Identity) {
    if (!data.startsWith('v1.')) throw Error('Registro de avaliação incompatível.')
    return JSON.parse(unseal(Buffer.from(data.slice(3), 'base64'), recordKey(ref)).toString('utf8'))
  }
  if (meta) {
    try {
      unseal(meta.proof as Uint8Array, 'PersonalMax assessments v1')
    } catch {
      throw Error('A chave não corresponde a esta instalação. Restaure a chave original.')
    }
  } else {
    db.exec('BEGIN IMMEDIATE')
    try {
      db.prepare('INSERT INTO vault_meta(id,proof) VALUES(1,?)').run(
        seal(randomBytes(16), 'PersonalMax assessments v1'),
      )
      const legacy = db
        .prepare('SELECT owner,student,id,revision,data FROM assessments')
        .all() as (Identity & { data: string })[]
      const update = db.prepare('UPDATE assessments SET data=? WHERE owner=? AND student=? AND id=?')
      for (const row of legacy) {
        const encrypted = pack(JSON.parse(row.data), row)
        unpack(encrypted, row)
        update.run(encrypted, row.owner, row.student, row.id)
      }
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
    db.exec('PRAGMA wal_checkpoint(TRUNCATE)')
  }
  return { pack, unpack, seal, unseal }
}
