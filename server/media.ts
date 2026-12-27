import { lstatSync, readFileSync, unlinkSync } from 'node:fs'
import type { DatabaseSync } from 'node:sqlite'
import type { Workspace, Sheet, Exercise } from '../src/model.ts'

const valid = /^[a-f0-9-]{36}\.(webp|mp4)$/
export function mediaNames(items: string[]) {
  return [
    ...new Set(
      items.filter((p) => p.startsWith('/uploads/') && valid.test(p.slice(9))).map((p) => p.slice(9)),
    ),
  ]
}
export const sources = (items: Exercise[]) => items.flatMap((e) => [e.image, e.video])
const paths = (w: Workspace) => [
  w.trainer.photo,
  w.branding?.logo || '',
  ...w.students.map((s) => s.photo),
  ...sources(w.custom),
]
export function mediaStore(db: DatabaseSync, dir: string) {
  const file = (name: string) => dir + '/uploads/' + name
  const first = !db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='media_owners'").get()
  db.exec('BEGIN IMMEDIATE')
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS media_owners(owner TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
 name TEXT NOT NULL, PRIMARY KEY(owner,name));
 CREATE INDEX IF NOT EXISTS media_idx ON media_owners(name);
 CREATE TABLE IF NOT EXISTS media_purge(name TEXT PRIMARY KEY);`)
    // Only structured media fields can establish legacy ownership. A filename in free text does not count.
    if (first) {
      const add = db.prepare('INSERT OR IGNORE INTO media_owners(owner,name) VALUES(?,?)')
      for (const row of db.prepare('SELECT id,data FROM owners').iterate()) {
        for (const name of mediaNames(paths(JSON.parse(String(row.data))))) add.run(row.id, name)
      }
      for (const row of db.prepare('SELECT owner,sheet FROM events WHERE sheet IS NOT NULL').iterate()) {
        const s: Sheet = JSON.parse(String(row.sheet))
        for (const name of mediaNames([s.trainer.photo, s.branding?.logo || '', ...sources(s.library)]))
          add.run(row.owner, name)
      }
    }
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
  const owned = db.prepare('SELECT 1 FROM media_owners WHERE owner=? AND name=?')
  const exists = db.prepare('SELECT 1 FROM media_owners WHERE name=?')
  function clean() {
    const done = db.prepare('DELETE FROM media_purge WHERE name=?')
    for (const row of db.prepare('SELECT name FROM media_purge').all()) {
      const name = String(row.name)
      if (!valid.test(name) || exists.get(name)) continue
      try {
        unlinkSync(file(name))
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'ENOENT') continue
      }
      done.run(name)
    }
  }
  clean()
  return {
    clean,
    register(owner: string, files: string[]) {
      db.exec('BEGIN IMMEDIATE')
      try {
        const insert = db.prepare('INSERT INTO media_owners(owner,name) VALUES(?,?)')
        for (const name of files) {
          if (!valid.test(name)) throw Error('Nome de arquivo inválido.')
          insert.run(owner, name)
        }
        db.exec('COMMIT')
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
    },
    canUse: (owner: string, w: Workspace) =>
      mediaNames(paths(w)).every((n) => !!owned.get(owner, n)) &&
      paths(w).every((p) => !p.startsWith('/uploads/') || valid.test(p.slice(9))),
    publicFile: (name: string) => valid.test(name) && !!exists.get(name),
    releaseStudentPhotos(owner: string, photos: string[], next: Workspace) {
      const keep = new Set(mediaNames(paths(next)))
      for (const name of mediaNames(photos)) {
        if (
          keep.has(name) ||
          db
            .prepare('SELECT 1 FROM events WHERE owner=? AND instr(sheet,?)>0')
            .get(owner, '/uploads/' + name)
        )
          continue
        const removed = db.prepare('DELETE FROM media_owners WHERE owner=? AND name=?').run(owner, name)
        if (removed.changes && !exists.get(name))
          db.prepare('INSERT OR IGNORE INTO media_purge(name) VALUES(?)').run(name)
      }
    },
    release(owner: string) {
      db.prepare(
        `INSERT OR IGNORE INTO media_purge(name) SELECT name FROM media_owners a
 WHERE owner=? AND NOT EXISTS (SELECT 1 FROM media_owners b WHERE b.name=a.name AND b.owner<>a.owner)`,
      ).run(owner)
    },
    names: (owner: string) =>
      db
        .prepare('SELECT name FROM media_owners WHERE owner=? ORDER BY name')
        .all(owner)
        .map((row) => String(row.name)),
    read(owner: string, name: string, remaining: number) {
      if (!valid.test(name) || !owned.get(owner, name)) return
      const info = lstatSync(file(name), { throwIfNoEntry: false })
      if (!info?.isFile()) return
      return info.size > remaining ? null : readFileSync(file(name))
    },
  }
}
