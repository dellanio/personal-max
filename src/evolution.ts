import { type RecordLog, type SetLog, repTarget, today } from './model.ts'

export const kg = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
export const loadOf = (s: string) => Number(s.replace(',', '.')) || 0
export function shift(day: string, n: number) {
  return new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10)
}
export function monday(day: string) {
  return shift(day, -((new Date(day).getUTCDay() + 6) % 7))
}
export function activeDays(logs: RecordLog[], start: string, end: string) {
  return new Set(logs.filter((l) => !l.interrupted && l.date >= start && l.date <= end).map((l) => l.date))
}
export function weeksOf(logs: RecordLog[], day = today(), count = 8) {
  const start = monday(day)
  return Array.from({ length: count }, (_, i) => {
    const date = shift(start, 7 * (i + 1 - count))
    const end = shift(date, 6)
    return { date, days: activeDays(logs, date, end > day ? day : end) }
  })
}
export function missedGoal(logs: RecordLog[], goal?: number, day = today()) {
  const week = shift(monday(day), -7)
  return (
    !!goal &&
    logs.some((l) => !l.interrupted && l.date <= week) &&
    activeDays(logs, week, shift(week, 6)).size < goal
  )
}
function measure(log: RecordLog, sets: SetLog[]) {
  let load = 0,
    volume = 0,
    counted = 0,
    reps = 0,
    rpe = 0
  let discomfort = false,
    hard = false,
    achieved = true
  for (const s of sets) {
    const w = loadOf(s.load)
    if (s.actualReps !== 0) load = Math.max(load, w)
    const target = repTarget(s.reps)
    if (target && s.actualReps !== undefined) {
      reps += s.actualReps
      if (w > 0) {
        volume += w * s.actualReps
        counted++
      }
    }
    if (!target || !s.actualReps || s.actualReps < target) achieved = false
    rpe = Math.max(rpe, s.feedback?.rpe || 0)
    discomfort ||= !!s.feedback?.discomfort
    hard ||= s.feedback?.difficulty === 'Difícil' || (s.feedback?.rpe || 0) >= 9
  }
  return {
    interrupted: log.interrupted,
    partial: log.partial,
    id: log.id,
    date: log.date,
    title: log.title,
    prescribed: log.prescribed,
    sets,
    advanced: sets.some((s) => !!s.technique),
    load: log.interrupted ? 0 : load,
    volume: counted && !log.interrupted ? Math.round(volume * 100) / 100 : null,
    reps,
    rpe,
    discomfort,
    hard,
    achieved,
  }
}
export type Session = ReturnType<typeof measure>
export type Series = { id: string; name: string; points: Session[] }
// Newest first. Keep the server's insertion order for sessions on the same day.
export function exerciseHistory(logs: RecordLog[], day = today()) {
  const series = new Map<string, Series>()
  for (const log of logs
    .filter((l) => !l.manual && l.date <= day)
    .sort((a, b) => b.date.localeCompare(a.date))) {
    const groups = new Map<string, SetLog[]>()
    for (const set of log.sets) {
      const id = log.exercises?.[set.row] || 'row:' + set.row
      if (!groups.has(id)) groups.set(id, [])
      groups.get(id)!.push(set)
    }
    for (const [id, sets] of groups) {
      if (!series.has(id)) series.set(id, { id, name: log.names[sets[0].row], points: [] })
      series.get(id)!.points.push(measure(log, sets))
    }
  }
  return [...series.values()]
}
export function signals(points: Session[], day = today()) {
  const recent = points.filter((p) => p.date >= shift(day, -41) && p.date <= day)
  const last = recent.slice(0, 3)
  const discomfort = last.some((p) => p.discomfort)
  const difficult = last.filter((p) => p.hard).length >= 2
  const four = recent.slice(0, 4)
  const plateau =
    four.length === 4 &&
    new Set(four.map((p) => p.date)).size === 4 &&
    four.every(
      (p) =>
        !p.advanced &&
        p.load > 0 &&
        p.volume !== null &&
        p.load === four[0].load &&
        p.volume === four[0].volume &&
        p.sets.every((s) => s.actualReps !== undefined),
    )
  return { discomfort, difficult, plateau }
}

export function bestOf(points: Session[]) {
  return {
    load: points.reduce((n, p) => Math.max(n, p.load), 0),
    volume: points.reduce((n, p) => Math.max(n, p.volume || 0), 0),
  }
}
export function changeLabel(n: number, prev: number | undefined, unit: string) {
  if (prev === undefined) return 'Sem comparação'
  const delta = Math.round((n - prev) * 100) / 100
  return delta === 0 ? 'Sem mudança' : (delta > 0 ? '+' : '') + kg(delta) + ' ' + unit
}
