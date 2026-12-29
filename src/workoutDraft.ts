import type { Feedback, SetLog, Sheet } from './model.ts'
import { compileSteps } from './techniques.ts'

export type Progress = {
  stepId?: string // Changes on a substitution, completed set or undo, including a return to the same set.
  id?: string // Older offline sessions acquire an ID on their next write.
  sheet: Sheet
  sets: SetLog[]
  started: number
  until: number
  paused: number
  loads: Record<string, string>
  choices?: Record<string, string>
  actual?: string
  feedback?: Feedback
}

type Inputs = Pick<Progress, 'actual' | 'feedback' | 'loads'>
const inputKey = (p: Progress, barrier?: string) =>
  JSON.stringify([p.id, p.started, p.sheet.version, p.stepId, p.sets.length, barrier])
function draftInputs({ actual, feedback, loads }: Inputs): Inputs {
  return { actual, feedback, loads }
}
type PendingFields = Inputs & Partial<Pick<Progress, 'stepId' | 'choices' | 'sets' | 'until' | 'paused'>>

// A reload can cancel a queued Web Lock after React has shown an edit, undo or
// substitution. Save a tab-local draft until the shared write has actually finished.
// Only the step IDs on this tab's pending path are valid starting points for replay.
export function saveDraft(key: string, before: Progress, after: Progress, barrier?: string) {
  const source = inputKey(before, barrier)
  const previous = JSON.parse(sessionStorage.getItem(key) || 'null')
  const chain = previous?.target === source && Array.isArray(previous.sources)
  const sources = chain ? [...new Set([...previous.sources, source])] : [source]
  const fields: PendingFields = draftInputs(after)
  if (before.stepId !== after.stepId || (chain && previous.fields?.stepId)) {
    const { stepId, choices, sets, paused, until } = after
    Object.assign(fields, { stepId, choices, sets, paused, until })
  }
  const raw = JSON.stringify({ sources, target: inputKey(after, barrier), fields })
  sessionStorage.setItem(key, raw)
  return raw
}

// A tab may have been restored from an older or damaged browser session. A draft
// cannot advance the workout beyond its prescribed steps or invent a substitution.
function validTransition(p: Progress): boolean {
  if (!Array.isArray(p.sets) || typeof p.stepId !== 'string' || !p.stepId) return false
  if (!Number.isFinite(p.paused) || !Number.isFinite(p.until)) return false
  const choices = new Map(Object.entries(p.choices ?? {}))
  for (const [row, exercise] of choices) {
    const prescribed = p.sheet.block.rows.find((r) => r.id === row)
    if (!prescribed?.alternatives?.some((option) => option.exercise === exercise)) return false
  }
  const steps = compileSteps(p.sheet.block, choices)
  return (
    p.sets.length < steps.length &&
    p.sets.every((s, i) => {
      const expected = steps[i]
      return (
        s?.row === expected.row &&
        s.set === expected.set &&
        s.stage === expected.stage &&
        s.round === expected.round &&
        s.alternative === expected.alternative &&
        typeof s.load === 'string' &&
        s.reps === expected.reps
      )
    })
  )
}

function pendingFields(raw: string, p: Progress, barrier?: string) {
  const edit = JSON.parse(raw)
  const current = inputKey(p, barrier)
  // Older versions keep a single input-only draft under "step".
  if (edit?.step !== current && !(Array.isArray(edit?.sources) && edit.sources.includes(current))) return
  const { loads, stepId, choices, sets, paused, until } = edit.fields
  if (!loads || typeof loads !== 'object' || Object.values(loads).some((v) => typeof v !== 'string')) return
  const fields: PendingFields = draftInputs(edit.fields)
  if (stepId !== undefined || sets !== undefined) {
    const after = { ...p, stepId, choices, sets, paused, until }
    if (!validTransition(after) || edit.target !== inputKey(after, barrier)) return
    Object.assign(fields, { stepId, choices, sets, paused, until })
  }
  return fields
}

export function restoreDraft(key: string, base?: Progress, barrier?: string) {
  try {
    const raw = sessionStorage.getItem(key)
    if (!raw) return
    if (base) {
      const fields = pendingFields(raw, base, barrier)
      if (fields) return { base, fields }
    }
  } catch {
    // A damaged draft cannot replace the shared copy.
  }
  try {
    sessionStorage.removeItem(key)
  } catch {
    // Session storage may be disabled.
  }
}
