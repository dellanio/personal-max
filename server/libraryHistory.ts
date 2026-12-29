import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import type { Exercise } from '../src/model.ts'
import { mediaVersion } from '../src/libraryChanges.ts'

// A database that has only run under an internal build has no production history yet.
// Check the structured values, including older versions that a trainer could restore.
export function checkProductionData(db: DatabaseSync) {
  const published = db
    .prepare(
      `
    SELECT 1 FROM events WHERE instr(sheet, '"motion"') > 0
      AND EXISTS (
        SELECT 1 FROM json_each(events.sheet, '$.library') AS exercise
        WHERE json_type(exercise.value, '$.motion') = 'array'
      ) LIMIT 1`,
    )
    .get()
  const draft = db
    .prepare(
      `
    SELECT 1 FROM owners WHERE instr(data, '"ttf') > 0
      AND EXISTS (
        SELECT 1 FROM json_tree(owners.data) AS item
        WHERE item.key = 'exercise' AND item.value GLOB 'ttf[0-9][0-9][0-9]'
        AND NOT EXISTS (
          SELECT 1 FROM json_each(owners.data, '$.custom') AS own
          WHERE json_extract(own.value, '$.id') = item.value
        )
      ) LIMIT 1`,
    )
    .get()
  if (published || draft)
    throw Error(
      'Este banco contém exercícios 3D em revisão. Use o DATA_DIR de produção separado dos testes.',
    )
}

// Persist only public library metadata. Never start a smaller package over a
// database whose worksheets and links may already refer to later releases.
export function protectLibrary(db: DatabaseSync, entries: Exercise[], dir = 'dist') {
  db.exec(`CREATE TABLE IF NOT EXISTS library_history (
    id TEXT PRIMARY KEY, version INTEGER NOT NULL, digest TEXT NOT NULL
  )`)
  db.exec('BEGIN IMMEDIATE')
  try {
    const previous = new Map(
      db
        .prepare('SELECT * FROM library_history')
        .all()
        .map(({ id, version, digest }) => [
          String(id),
          { version: Number(version), digest: String(digest) },
        ]),
    )
    const ids = new Set(entries.map((e) => e.id))
    for (const id of previous.keys())
      if (!ids.has(id)) throw Error('Biblioteca em regressão. A versão remove o exercício ' + id + '.')
    const save = db.prepare('INSERT OR REPLACE INTO library_history VALUES (?,?,?)')
    for (const entry of entries) {
      const old = previous.get(entry.id)
      // A temporary hold may fall back to a 1.1 photo pair. Keep the highest
      // version ever served, even if the item has no current demonstration.
      if (entry.suspended) {
        if (!old) save.run(entry.id, 0, '')
        continue
      }
      const version = mediaVersion(entry.image)
      if (old && old.version > version)
        throw Error('Biblioteca em regressão. A mídia de ' + entry.id + ' já tem versão posterior.')
      const hash = createHash('sha256')
      for (const path of [entry.image, entry.video || entry.secondImage!]) {
        if (!/^\/media\/[\w-]+\.(webp|mp4)$/.test(path)) throw Error('Arquivo inválido em ' + entry.id)
        hash.update(path).update(readFileSync(join(dir, path)))
      }
      const digest = hash.digest('hex')
      if (old?.version === version && old.digest && old.digest !== digest)
        throw Error('Mídia alterada em ' + entry.id + '. Publique com um novo número de versão.')
      if (!old || old.digest !== digest) save.run(entry.id, version, digest)
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
