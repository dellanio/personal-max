import { catalog } from './catalog.ts'
import { validRow, type Block, type Row } from './model.ts'

export const recipient = 'Ana Carvalho'
export const recipients = ['Ana Cardoso', recipient, 'Ana Castro']
// Fixed data for comparisons. The editor creates independent rows and never copies a real student's plan.
export const reference = (
  [
    ['615', 3, 12, 60],
    ['73', 3, 10, 90],
    ['1117', 3, 12, 60],
    ['365', 3, 12, 60],
    ['355', 3, 10, 90],
    ['348', 3, 12, 60],
    ['91', 2, 12, 60],
    ['1900', 2, 12, 60],
  ] as const
).map(([exercise, sets, reps, rest]) => ({
  exercise,
  name: catalog.find((x) => x.id === exercise)!.name,
  sets,
  reps,
  rest,
}))
export function mismatch(row: Row | undefined, index: number) {
  const target = reference[index]
  if (!target) return 'Remova o exercício extra.'
  if (!row) return 'Adicione ' + target.name + '.'
  if (row.exercise !== target.exercise) return 'Coloque ' + target.name + ' nesta posição.'
  if (+row.sets !== target.sets) return 'Ajuste as séries de ' + target.name + '.'
  if (row.reps.trim() !== String(target.reps)) return 'Ajuste as repetições de ' + target.name + '.'
  if (+row.rest !== target.rest) return 'Ajuste o descanso de ' + target.name + '.'
  if (row.load) return 'Deixe a carga em branco.'
  if (!validRow(row)) return 'Revise os campos.'
  return ''
}
export function checkTask(b: Block) {
  const errors = Array.from({ length: Math.max(b.rows.length, reference.length) }, (_, i) =>
    mismatch(b.rows[i], i),
  )
  const next = errors.findIndex(Boolean)
  return { next, errors, count: errors.filter((e) => !e).length }
}
