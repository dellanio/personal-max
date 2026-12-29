import type { Express, Request } from 'express'
import type { DatabaseSync } from 'node:sqlite'
import { isDeepStrictEqual } from 'node:util'
import { z } from 'zod'
import { archived, catalog } from '../src/catalog.ts'
import type { Exercise, Sheet, Workspace } from '../src/model.ts'
import {
  compileRestrictions,
  blockedExercises,
  conflicts,
  equipmentOf,
  type Restriction,
} from '../src/restrictions.ts'
import { technique } from '../src/technique.ts'
import type { openVault } from './vault.ts'

type Vault = ReturnType<typeof openVault>
type User = { id: string; data: string }
type Failure = (code: number, message: string) => never
const rule = z.strictObject({
  kind: z.enum(['exercise', 'equipment', 'movement']),
  target: z.string().trim().min(1).max(90),
  until: z.union([z.literal(''), z.iso.date()]),
  timeZone: z
    .string()
    .max(80)
    .refine((timeZone) => {
      try {
        new Intl.DateTimeFormat('sv-SE', { timeZone })
        return !/^[+-]/.test(timeZone)
      } catch {
        return false
      }
    }),
  reason: z.string().trim().max(600),
})
const update = z.strictObject({ revision: z.int().nonnegative(), rules: z.array(rule).max(120) })
const library = [...catalog, ...archived]
const identity = (owner: string, student: string, revision: number) => ({
  owner,
  student,
  id: 'restrictions:v1',
  revision,
})

export function restrictions(
  app: Express,
  db: DatabaseSync,
  vault: Vault,
  requireOwner: (req: Request) => User,
  fail: Failure,
) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS restrictions(
      owner TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE, student TEXT NOT NULL,
      revision INTEGER NOT NULL, data TEXT, PRIMARY KEY(owner,student)
    );
    CREATE TABLE IF NOT EXISTS suspended_versions(
      version INTEGER PRIMARY KEY REFERENCES events(version) ON DELETE CASCADE
    );
  `)
  const find = db.prepare('SELECT revision,data FROM restrictions WHERE owner=? AND student=?')
  function read(owner: string, student: string) {
    const row = find.get(owner, student)
    const revision = Number(row?.revision ?? 0)
    const rules: Restriction[] = row?.data
      ? vault.unpack(String(row.data), identity(owner, student, revision))
      : []
    return { revision, rules }
  }
  function records(owner: string, student?: string) {
    const ids = db
      .prepare(
        'SELECT student FROM restrictions WHERE owner=? AND data IS NOT NULL AND (? IS NULL OR student=?)',
      )
      .all(owner, student ?? null, student ?? null)
    return ids.map(({ student }) => ({ student: String(student), ...read(owner, String(student)) }))
  }
  const isSuspended = (version: number) =>
    !!db.prepare('SELECT 1 FROM suspended_versions WHERE version=?').get(version)
  function incompatible(owner: string, student: string, entries: Exercise[]) {
    return blockedExercises(entries, read(owner, student).rules)
  }
  function blocked(owner: string, custom: Exercise[]) {
    const entries = [...library, ...custom]
    return records(owner).flatMap(({ student, rules }) => {
      const filter = compileRestrictions(rules)
      return filter ? [{ student, ids: entries.filter(filter).map((e) => e.id) }] : []
    })
  }
  function check(owner: string, student: string, sheet: Sheet) {
    if (conflicts(sheet.block, incompatible(owner, student, sheet.library)).length)
      fail(409, 'Exercício ou alternativa incompatível com esta ficha. Revise antes de publicar.')
  }
  function count(owner: string, student: string) {
    return Number(
      db
        .prepare(
          'SELECT COUNT(*) n FROM links JOIN suspended_versions USING(version) WHERE owner=? AND student=?',
        )
        .get(owner, student)!.n,
    )
  }
  function suspend(owner: string, student: string, rules: Restriction[]) {
    const filter = compileRestrictions(rules)
    if (!filter) return
    // Check the immutable snapshots, including older versions still in use offline.
    const versions = db
      .prepare(
        `
      SELECT e.version,e.sheet FROM events e JOIN links l ON e.token=l.token
      WHERE e.owner=? AND e.student=? AND e.kind<>'Revogação'
      AND NOT EXISTS (SELECT 1 FROM suspended_versions s WHERE s.version=e.version)
    `,
      )
      .iterate(owner, student)
    const locked: number[] = []
    for (const entry of versions) {
      const sheet: Sheet = JSON.parse(String(entry.sheet))
      // The snapshot library only contains the prescribed movements and their authorised alternatives.
      if (sheet.library.some(filter)) locked.push(Number(entry.version))
    }
    const mark = db.prepare('INSERT INTO suspended_versions(version) VALUES (?)')
    for (const version of locked) mark.run(version)
    // The current link also stops earlier sessions. Their partial submissions must still be
    // recognised if a compatible version is published between the stop and the student's consent.
    db.prepare(
      `INSERT OR IGNORE INTO suspended_versions(version)
       SELECT e.version FROM events e JOIN links l ON l.token=e.token
       JOIN suspended_versions s ON s.version=l.version
       WHERE e.owner=? AND e.student=? AND e.kind<>'Revogação'`,
    ).run(owner, student)
  }
  function access(req: Request) {
    const owner = requireOwner(req)
    const workspace: Workspace = JSON.parse(owner.data)
    const student = String(req.params.student)
    if (owner.id !== req.params.workspace || !workspace.students.some((s) => s.id === student))
      fail(404, 'Aluno indisponível nesta conta.')
    return { owner: owner.id, student, workspace }
  }
  const path = '/api/restrictions/:workspace/:student'
  app.get(path, (req, res) => {
    const { owner, student } = access(req)
    res.json({ ...read(owner, student), suspended: count(owner, student) })
  })
  app.put(path, (req, res) => {
    db.exec('BEGIN IMMEDIATE')
    try {
      const { owner, student, workspace } = access(req)
      const { revision: base, rules } = update.parse(req.body)
      const before = read(owner, student)
      if (before.revision !== base) fail(409, 'Restrições alteradas em outra aba. Recarregue para revisar.')
      const entries = [...library, ...workspace.custom]
      const equipment = new Set(entries.flatMap(equipmentOf))
      const seen = new Set<string>()
      for (const candidate of rules) {
        const { kind, target } = candidate
        const valid =
          kind === 'equipment'
            ? equipment.has(target)
            : entries.some((e) => e.id === target) && (kind !== 'movement' || !!technique(target))
        const key = kind + ':' + (kind === 'movement' ? technique(target)?.family : target)
        // Undo in the editor can remove a custom target. Keep an existing rule verbatim
        // while reviewing other exclusions, without allowing unknown or altered targets.
        if (seen.has(key) || (!valid && !before.rules.some((r) => isDeepStrictEqual(r, candidate))))
          fail(400, 'Selecione uma exclusão válida, sem repetir.')
        seen.add(key)
      }
      const revision = base + 1
      // Removing the last rule erases the ciphertext but preserves the concurrency counter.
      const data = rules.length ? vault.pack(rules, identity(owner, student, revision)) : null
      db.prepare(
        `INSERT INTO restrictions(owner,student,revision,data) VALUES(?,?,?,?)
        ON CONFLICT(owner,student) DO UPDATE SET revision=excluded.revision,data=excluded.data`,
      ).run(owner, student, revision, data)
      suspend(owner, student, rules)
      const suspended = count(owner, student)
      db.exec('COMMIT')
      res.json({ revision, rules, suspended })
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  })
  return { read, records, blocked, incompatible, check, isSuspended }
}
