import { compileSteps, type Step } from '../src/techniques.ts'
import type { DatabaseSync } from 'node:sqlite'
import { movements, repTarget } from '../src/model.ts'
import type { Feedback, Log, RecordLog, Sheet } from '../src/model.ts'
import type { openVault } from './vault.ts'

type Vault = ReturnType<typeof openVault>
type Stored = RecordLog & { privateFeedback?: string }
export function sessionSteps(sheet: Sheet, log: Log): Step[] | undefined {
  if (log.version !== sheet.version || Date.parse(log.date) > Date.now() + 86400000) return
  if (log.manual && log.sets.some((s) => s.alternative)) return
  const choices = new Map(log.sets.map((s) => [s.row, s.alternative]))
  const expected = compileSteps(sheet.block, choices)
  // One published choice per row. Every set must match, including a shortened pain report.
  if (
    !log.sets.every((s, i) => {
      const step = expected[i]
      return (
        step &&
        step.row === s.row &&
        step.set === s.set &&
        step.round === s.round &&
        step.stage === s.stage &&
        step.alternative === s.alternative
      )
    })
  )
    return
  if (
    log.partial
      ? log.manual || !log.sets.length || !!log.interrupted
      : log.interrupted
        ? log.manual || !log.sets.at(-1)?.feedback?.discomfort
        : expected.length !== log.sets.length
  )
    return
  return expected
}
function identity(owner: string, student: string, log: Log) {
  return { owner, student, id: 'session:' + log.id, revision: log.version }
}
// Exercise identity, target and name always come from the version actually trained.
export function storeSession(
  vault: Vault,
  owner: string,
  student: string,
  sheet: Sheet,
  log: Log,
  steps: Step[],
): Stored {
  const feedback: Record<number, Feedback> = {}
  const sets = log.sets.map(({ feedback: report, ...set }, i) => {
    if (report && !log.manual) feedback[i] = report
    const { reps, technique, load, round, stage } = steps[i]
    return {
      ...set,
      reps,
      technique,
      round,
      stage,
      load: log.manual ? load : set.load,
      actualReps: !log.manual && repTarget(reps) ? set.actualReps : undefined,
    }
  })
  return {
    ...log,
    ...(log.partial ? { interrupted: true } : {}),
    sets,
    student,
    label: sheet.label,
    title: sheet.block.title,
    ...movements(sheet, sets),
    privateFeedback: Object.keys(feedback).length
      ? vault.pack(feedback, identity(owner, student, log))
      : undefined,
  }
}
export function readSession(raw: string, owner: string, vault: Vault): RecordLog {
  const { privateFeedback, ...log }: Stored = JSON.parse(raw)
  if (privateFeedback) {
    const reports: Record<number, Feedback> = vault.unpack(
      privateFeedback,
      identity(owner, log.student, log),
    )
    for (const [i, set] of log.sets.entries()) if (reports[i]) set.feedback = reports[i]
  }
  return log
}
// v0.9 sessions used row ids. Enrich those once from the corresponding publication, never by name.
export function indexLegacySessions(db: DatabaseSync) {
  db.exec(`
    UPDATE logs AS l
    SET data=json_set(l.data, '$.exercises', json((
      SELECT json_group_object(r.value->>'$.id', r.value->>'$.exercise')
      FROM json_each(e.sheet,'$.block.rows') AS r
    )))
    FROM events AS e
    WHERE json_type(l.data,'$.exercises') IS NULL
      AND e.version=json_extract(l.data,'$.version')
      AND e.owner=l.owner AND e.student=l.student AND e.token=l.token
  `)
}
