export const measures = {
  weight: ['Peso', 'kg', 10, 600],
  height: ['Altura', 'cm', 50, 260],
  fat: ['Gordura corporal', '%', 1, 85],
  waist: ['Cintura', 'cm', 15, 350],
  hip: ['Quadril', 'cm', 15, 350],
  chest: ['Tórax', 'cm', 15, 350],
  abdomen: ['Abdômen', 'cm', 15, 350],
  armR: ['Braço direito', 'cm', 5, 150],
  armL: ['Braço esquerdo', 'cm', 5, 150],
  thighR: ['Coxa direita', 'cm', 5, 200],
  thighL: ['Coxa esquerda', 'cm', 5, 200],
  calfR: ['Panturrilha direita', 'cm', 5, 120],
  calfL: ['Panturrilha esquerda', 'cm', 5, 120],
} as const
export const historyFields = {
  routine: 'Rotina e histórico de atividade',
  limits: 'Limitações e cuidados informados',
  notes: 'Anotações privadas',
}
export type Measure = keyof typeof measures
export const measureKeys = Object.keys(measures) as Measure[]
export type Values = Partial<Record<Measure, number>>
export type Assessment = {
  id: string
  revision: number
  date: string
  values: Values
  method: string
  protocol?: import('./skinfolds.ts').Protocol
  photos?: import('./photos.ts').Photos
} & Record<keyof typeof historyFields, string>
export const metrics = {
  ...measures,
  bmi: ['IMC', 'kg/m²'],
  fatKg: ['Massa de gordura', 'kg'],
  lean: ['Massa livre de gordura', 'kg'],
  ratio: ['Relação cintura/quadril', ''],
} as const
export type Metric = keyof typeof metrics
export const metricKeys = Object.keys(metrics) as Metric[]
export function calculate(v: Values): Partial<Record<Metric, number>> {
  const { weight, height, fat, waist, hip } = v
  const result: Partial<Record<Metric, number>> = { ...v }
  if (weight && height) result.bmi = weight / (height / 100) ** 2
  if (weight && fat) {
    result.fatKg = (weight * fat) / 100
    result.lean = weight - result.fatKg
  }
  if (waist && hip) result.ratio = waist / hip
  return result
}
const rounded = (n: number, key: Metric) => Number(n.toFixed(key === 'ratio' ? 2 : 1))
export function display(value: number | undefined, key: Metric, delta = false) {
  if (value === undefined) return '—'
  const number = rounded(value, key) || 0
  return (
    (delta && number > 0 ? '+' : '') +
    number.toLocaleString('pt-BR') +
    ' ' +
    (delta && key === 'fat' ? 'p.p.' : metrics[key][1])
  ).trim()
}
export function comparison(current: Assessment, previous?: Assessment) {
  const a = calculate(current.values),
    b = calculate(previous?.values || {})
  return metricKeys
    .filter((k) => a[k] !== undefined || b[k] !== undefined)
    .map((key) => ({
      key,
      label: metrics[key][0],
      current: display(a[key], key),
      previous: display(b[key], key),
      delta: display(
        a[key] !== undefined && b[key] !== undefined
          ? rounded(a[key], key) - rounded(b[key], key)
          : undefined,
        key,
        true,
      ),
    }))
}
