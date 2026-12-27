import { z } from 'zod'
import type { DatabaseSync } from 'node:sqlite'
import {
  minGroup,
  maxTimeMs,
  obstacles,
  type FieldResult,
  type FieldSummary,
  type SharedResult,
} from '../src/fieldModel.ts'

const duration = z.int().positive().max(maxTimeMs)
export const resultSchema = z.strictObject({
  assemblyMs: duration,
  firstSetMs: duration,
  baselineSeconds: z
    .int()
    .positive()
    .max(maxTimeMs / 1000)
    .nullable(),
  wrongRecipient: z.boolean(),
  obstacle: z.enum(obstacles).nullable(),
})
function median(numbers: number[]) {
  const sorted = numbers.toSorted((a, b) => a - b),
    i = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[i] : Math.round((sorted[i - 1] + sorted[i]) / 2)
}
export function summarize(results: FieldResult[]): FieldSummary {
  const count = results.length
  if (count < minGroup) return { count }
  const paired = results.flatMap((r) =>
    r.baselineSeconds === null ? [] : [r.baselineSeconds * 1000 - r.assemblyMs],
  )
  const counts = { search: 0, editing: 0, recipient: 0, student: 0, none: 0 }
  for (const r of results) if (r.obstacle) counts[r.obstacle]++
  return {
    count,
    metrics: {
      assemblyMs: median(results.map((r) => r.assemblyMs)),
      firstSetMs: median(results.map((r) => r.firstSetMs)),
      wrongRecipients: results.filter((r) => r.wrongRecipient).length,
      obstacles: counts,
      comparison: paired.length >= minGroup ? { count: paired.length, savedMs: median(paired) } : null,
    },
  }
}
export function fieldResults(db: DatabaseSync) {
  db.exec(`
 CREATE TABLE IF NOT EXISTS field_results(
 owner TEXT PRIMARY KEY REFERENCES pilot(owner) ON DELETE CASCADE,
 sharedAt INTEGER NOT NULL, result TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS results_date ON field_results(sharedAt);
 `)
  const save = db.prepare(
    'INSERT INTO field_results(owner,sharedAt,result) VALUES(?,?,?) ON CONFLICT(owner) DO UPDATE SET sharedAt=excluded.sharedAt,result=excluded.result',
  )
  const erase = db.prepare('DELETE FROM field_results WHERE owner=?')
  const select = db.prepare('SELECT sharedAt,result FROM field_results WHERE owner=? AND sharedAt>=?')
  const list = db.prepare('SELECT result FROM field_results WHERE sharedAt>=?')
  const expire = db.prepare('DELETE FROM field_results WHERE sharedAt<?')
  return {
    expire: (start: number) => expire.run(start),
    update(owner: string, result: FieldResult | null, now: number) {
      if (result === null) erase.run(owner)
      else save.run(owner, now, JSON.stringify(result))
    },
    current(owner: string, start: number): SharedResult | null {
      const value = select.get(owner, start)
      return value ? { ...JSON.parse(String(value.result)), sharedAt: Number(value.sharedAt) } : null
    },
    summary: (start: number) => summarize(list.all(start).map((r) => JSON.parse(String(r.result)))),
  }
}
