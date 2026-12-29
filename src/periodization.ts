import { techniqueFor } from './techniques.ts'
import { catalog } from './catalog.ts'
import { exerciseHistory, loadOf, signals } from './evolution.ts'
import {
  cloneBlock,
  id,
  repTarget,
  today,
  validRow,
  week,
  type RecordLog,
  type Row,
  type Week,
} from './model.ts'

export type CycleOptions = { name: string; total: number; stepBps: number; recoveryBps: number }
export const increments = [0, 50, 100, 150, 200, 250]
export const recoveries = [0, 1000, 1500, 2000]
type CycleRow = { key: string; blockIndex: number; row: Row; reason?: string }
type PlannedWeek = { changeBps: number; loads: Map<string, string> }
type CyclePlan = { name: string; weeks: PlannedWeek[] }
const equipmentStrength = new Set(
  catalog.filter((e) => e.kind === 'Força' && e.equipment !== 'Peso corporal').map((e) => e.id),
)
const rowKey = (blockIndex: number, index: number) => blockIndex + '/' + index

// Each occurrence can be selected independently. An alert follows the exercise across blocks.
export function cycleRows(base: Week, logs: RecordLog[], day = today()): CycleRow[] {
  const blocked = new Map<string, string>()
  for (const { id, points } of exerciseHistory(logs, day)) {
    const { discomfort, difficult } = signals(points, day)
    if (discomfort) blocked.set(id, 'Desconforto recente')
    else if (points[0]?.partial) blocked.set(id, 'Registro parcial · revisar')
    else if (difficult) blocked.set(id, 'Dificuldade recorrente')
  }
  function reason(row: Row) {
    if (blocked.has(row.exercise)) return blocked.get(row.exercise)
    if (!equipmentStrength.has(row.exercise)) return 'Fora da seleção de força com equipamento'
    if (!repTarget(row.reps)) return 'Sem meta numérica de repetições'
    if (!(loadOf(row.load) > 0)) return 'Sem carga positiva'
  }
  return base.blocks.flatMap((b, blockIndex) =>
    b.rows.map((row, i) => ({
      key: rowKey(blockIndex, i),
      blockIndex,
      row,
      reason: techniqueFor(b, row.id)?.kind ?? reason(row),
    })),
  )
}

export function planCycle(
  base: Week,
  rows: CycleRow[],
  options: CycleOptions,
  selected: ReadonlySet<string>,
): CyclePlan | { error: string } {
  const { total, stepBps, recoveryBps } = options
  const name = options.name.trim()
  if (!name || name.length > 48) return { error: 'Informe um nome de até 48 caracteres.' }
  if (
    !Number.isInteger(total) ||
    total < 2 ||
    total > 8 ||
    !increments.includes(stepBps) ||
    !recoveries.includes(recoveryBps)
  )
    return { error: 'Confira o número de semanas, o incremento e a recuperação.' }
  if (!base.blocks.length || base.blocks.some((b) => !b.rows.length || !b.rows.every(validRow)))
    return { error: 'Complete todos os treinos da semana de origem antes de criar o ciclo.' }
  const adjusted = rows.filter((x) => !x.reason && selected.has(x.key))
  if ((stepBps || recoveryBps) && !adjusted.length)
    return { error: 'Selecione ao menos um exercício para ajustar ou deixe os dois percentuais em zero.' }
  const weeks: PlannedWeek[] = []
  for (let position = 1; position <= total; position++) {
    const changeBps = position === total && recoveryBps ? -recoveryBps : stepBps * position
    const loads = new Map<string, string>()
    if (changeBps)
      for (const { key, row } of adjusted) {
        // Integer hundredths and basis points avoid drift across weeks.
        const cents = Math.round(loadOf(row.load) * 100)
        const next = Math.floor((cents * (10000 + changeBps)) / 10000)
        if (next < 1 || next > 999999)
          return {
            error: 'Uma carga ficaria fora de 0,01 a 9.999,99 kg. Ajuste os percentuais ou a seleção.',
          }
        loads.set(key, String(next / 100).replace('.', ','))
      }
    weeks.push({ changeBps, loads })
  }
  return { name, weeks }
}

// Materialize only after confirmation. The preview is the sole source of calculated loads.
export function createWeeks(base: Week, plan: CyclePlan): Week[] {
  const cycleId = id()
  return plan.weeks.map(({ changeBps, loads }, i) => {
    const copy = week(base.blocks.map(cloneBlock))
    copy.cycle = { id: cycleId, name: plan.name, position: i + 1, total: plan.weeks.length, changeBps }
    copy.blocks.forEach((b, bi) =>
      b.rows.forEach((row, ri) => {
        row.load = loads.get(rowKey(bi, ri)) ?? row.load
      }),
    )
    return copy
  })
}

export function fitsWorkspace(request: unknown, limit = 8 * 1024 * 1024) {
  return new TextEncoder().encode(JSON.stringify(request)).byteLength <= limit
}
