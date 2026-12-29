import { compileSteps, type Technique, type Kind } from './techniques.ts'
import type { BrandSettings, Invoice, Payment } from './management.ts'
export type Exercise = {
  id: string
  name: string
  muscle: string
  equipment: string
  kind: string
  aliases?: string
  image: string
  secondImage?: string
  video: string
  illustrated?: boolean
  /** Rigs and equipment for a locally hosted interactive demonstration. */
  motion?: string[]
  suspended?: boolean
}
export type Alternative = { exercise: string; reps: string; load: string }
export type Row = {
  alternatives?: Alternative[]
  id: string
  exercise: string
  sets: string
  reps: string
  load: string
  rest: string
  note: string
  tempo: string
}
export type Block = { techniques?: Technique[]; id: string; title: string; rows: Row[]; note: string }
export type CycleStamp = {
  id: string
  name: string
  position: number
  total: number
  changeBps: number
}
export type Week = { id: string; blocks: Block[]; cycle?: CycleStamp }
export type Person = { name: string; photo: string }
export type Student = Person & {
  id: string
  phone?: string
  weeklyGoal?: number
  snooze?: string
  invoices?: Invoice[]
  goal: string
  level: string
  expires: string
  last: string
  weeks: Week[]
}
export type Workspace = {
  branding?: BrandSettings
  inactiveDays?: number
  payment?: Payment
  trainer: Person
  students: Student[]
  templates: Block[]
  custom: Exercise[]
  favorites: string[]
}
export type Sheet = {
  branding?: BrandSettings
  trainer: Person
  student: Person
  label: string
  week: number
  block: Block
  library: Exercise[]
  version: number
}
export type LinkInfo = {
  suspended?: boolean
  student: string
  block: string
  token: string
  slug?: string
  created: string
  version: number
}
export type Event = Omit<LinkInfo, 'token'> & { title: string; label: string; kind: string }
export type Feedback = {
  rpe?: number
  difficulty?: 'Fácil' | 'Adequada' | 'Difícil'
  discomfort?: boolean
}
export type SetLog = {
  alternative?: string
  technique?: Kind
  round?: number
  stage?: number
  row: string
  set: number
  load: string
  reps: string
  actualReps?: number
  feedback?: Feedback
}
export type Log = {
  id: string
  date: string
  sets: SetLog[]
  version: number
  duration: number
  interrupted?: boolean
  partial?: boolean
  manual: boolean
}
export type RecordLog = Log & {
  title: string
  student: string
  label: string
  names: Record<string, string>
  exercises?: Record<string, string>
  prescribed?: Record<string, Alternative & { name: string }>
}
export type Home = {
  nutritionAuthor?: boolean
  incompatible?: { student: string; ids: string[] }[]
  guide?: boolean
  mailEnabled?: boolean
  workspaceId: string
  data: Workspace
  revision: number
  email: string
  links: LinkInfo[]
  events: Event[]
  interruptions?: RecordLog[]
  logs: RecordLog[]
}
export const id = () => crypto.randomUUID()
export const today = (d = new Date()) =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join(
    '-',
  )
export const formatDate = (d: string) => d.split('-').reverse().join('/')
export const label = (i: number) => 'Treino ' + (i < 26 ? String.fromCharCode(65 + i) : i + 1)
export function repTarget(reps: string) {
  const range = reps.trim().match(/^(\d{1,3})(?:\s*[-–a]\s*(\d{1,3}))?$/i)
  if (!range || +range[1] < 1 || (range[2] && +range[2] < +range[1])) return
  return Number(range[2] || range[1])
}
export const newRow = (exercise: string, sets = '3', reps = '12', load = '', rest = '60'): Row => ({
  id: id(),
  exercise,
  sets,
  reps,
  load,
  rest,
  note: '',
  tempo: '',
})
// Only initialize rows being added from the library. Existing and imported prescriptions keep their values.
export function exerciseRow(e: Exercise): Row {
  if (e.kind === 'Cardio') return newRow(e.id, '1', '45 s', '', '30')
  if (e.kind === 'Liberação') return newRow(e.id, '1', '30 s', '', '15')
  if (e.kind === 'Alongamento') return newRow(e.id, '2', '25 s', '', '15')
  if (e.kind === 'Mobilidade') return newRow(e.id, '2', '8', '', '20')
  return newRow(e.id)
}
export const block = (title = 'Novo treino', rows: Row[] = []): Block => ({
  id: id(),
  title,
  rows,
  note: '',
})
export const week = (blocks: Block[] = [block()]): Week => ({ id: id(), blocks })
export const rowExercises = (r: Row) => [r.exercise, ...(r.alternatives?.map((a) => a.exercise) ?? [])]
export function cloneRow(r: Row): Row {
  const copy = { ...r, id: id() }
  if (r.alternatives) copy.alternatives = r.alternatives.map((a) => ({ ...a }))
  return copy
}
export function cloneBlock(b: Block): Block {
  const rows = b.rows.map(cloneRow)
  const copy = { ...b, id: id(), rows }
  if (b.techniques) {
    const ids = new Map(b.rows.map((r, i) => [r.id, rows[i].id]))
    copy.techniques = b.techniques.map((t) => ({
      ...t,
      rows: t.rows.map((key) => ids.get(key)!),
      ...(t.drops ? { drops: t.drops.map((d) => ({ ...d })) } : {}),
    }))
  }
  return copy
}
export function stats(b: Block) {
  if (b.techniques?.length) {
    const steps = compileSteps(b)
    const seconds = steps.reduce((sum, s) => sum + s.rest + 45, 0)
    return { sets: steps.length, minutes: Math.ceil(seconds / 300) * 5 }
  }
  const sets = b.rows.reduce((n, r) => n + Number(r.sets || 0), 0)
  const seconds = b.rows.reduce((n, r) => n + (Number(r.rest) + 45) * Number(r.sets || 0), 0)
  return { sets, minutes: Math.ceil(seconds / 300) * 5 }
}
export const validTarget = (r: Alternative) =>
  r.reps.trim().length > 0 && (!r.load || /^\d{1,4}([,.]\d{1,2})?$/.test(r.load))
export const validRow = (r: Row) =>
  Number(r.sets) > 0 &&
  Number(r.sets) <= 99 &&
  validTarget(r) &&
  (!r.alternatives || r.alternatives.every(validTarget)) &&
  r.rest !== '' &&
  Number(r.rest) <= 3600
export function snapshot(
  w: Workspace,
  studentId: string,
  blockId: string,
  library: Exercise[],
  version: number,
): Sheet | undefined {
  const s = w.students.find((s) => s.id === studentId)
  if (!s) return
  const wi = s.weeks.findIndex((week) => week.blocks.some((b) => b.id === blockId))
  if (wi < 0) return
  const blocks = s.weeks[wi].blocks,
    bi = blocks.findIndex((b) => b.id === blockId),
    b = blocks[bi]
  const used = new Set(b.rows.flatMap(rowExercises))
  return {
    trainer: { name: w.trainer.name, photo: w.trainer.photo },
    branding: w.branding?.enabled ? w.branding : undefined,
    student: { name: s.name, photo: '' },
    label: label(bi),
    week: wi + 1,
    block: b,
    library: library.filter((e) => used.has(e.id)),
    version,
  }
}

// Both the offline history and the persisted session use the publication's own names.
export function movements(sheet: Sheet, sets: SetLog[]) {
  const selected = new Map(sets.map((s) => [s.row, s.alternative]))
  const names = new Map(sheet.library.map((e) => [e.id, e.name]))
  const prescribed = new Map<string, Alternative & { name: string }>()
  const exercises = sheet.block.rows.map(({ id, exercise, reps, load }) => {
    const replacement = selected.get(id)
    if (replacement) prescribed.set(id, { exercise, name: names.get(exercise)!, reps, load })
    return [id, replacement ?? exercise] as const
  })
  return {
    exercises: Object.fromEntries(exercises),
    names: Object.fromEntries(exercises.map(([id, exercise]) => [id, names.get(exercise)!])),
    ...(prescribed.size ? { prescribed: Object.fromEntries(prescribed) } : {}),
  }
}
