import type { Block, SetLog } from './model.ts'

export const kinds = ['Bi-set', 'Tri-set', 'Drop-set', 'Circuito', 'Supersérie'] as const
export type Kind = (typeof kinds)[number]
export type Drop = { load: string; reps: string }
export type Technique = {
  kind: Kind
  rows: string[]
  transition: number
  rest: number
  drops?: Drop[]
}
export type Step = SetLog & { rest: number }
export const maxSteps = 11880
export const executor = '2'
export const techniqueFor = (block: Block, row: string) =>
  block.techniques?.find((t) => t.rows.includes(row))
export const groupSize = (kind: Kind) => (kind === 'Drop-set' ? 1 : kind === 'Tri-set' ? 3 : 2)
const seconds = (value: number) => Number.isInteger(value) && value >= 0 && value <= 3600

// The editor and both write APIs use the same constraints, including the expanded step limit.
export function techniqueIssue(block: Block): string | undefined {
  const groups = block.techniques
  if (!groups?.length && !block.rows.some((r) => r.alternatives?.length)) return
  const positions = new Map(block.rows.map((r, i) => [r.id, i]))
  if (positions.size !== block.rows.length) return 'Há identificadores repetidos na ficha.'
  if (!groups?.length) return
  const used = new Set<string>()
  let count = block.rows.reduce((sum, r) => sum + Number(r.sets), 0)
  for (const group of groups) {
    const { kind, rows, transition, rest, drops } = group
    const size = groupSize(kind)
    if (rows.length < size || rows.length > (kind === 'Circuito' ? 12 : size))
      return kind === 'Circuito'
        ? 'Selecione de 2 a 12 exercícios.'
        : kind + ' exige ' + size + (size === 1 ? ' exercício.' : ' exercícios.')
    if (!seconds(transition) || !seconds(rest)) return 'Informe pausas inteiras de 0 a 3.600 segundos.'
    const start = positions.get(rows[0])
    if (start === undefined) return 'O exercício inicial não está na ficha.'
    const first = block.rows[start]
    if (!/^[0-9]{1,2}$/.test(first.sets) || !Number(first.sets)) return 'Informe de 1 a 99 séries.'
    for (const [i, key] of rows.entries()) {
      if (used.has(key))
        return 'Um exercício já está vinculado a outra técnica. Desfaça o vínculo antes de continuar.'
      used.add(key)
      const row = block.rows[start + i]
      if (row?.id !== key)
        return 'Mantenha as linhas consecutivas na ordem da técnica. Desfaça o vínculo para separá-las.'
      if (row.alternatives?.length)
        return 'Remova as alternativas da linha ' + (start + i + 1) + ' antes de aplicar uma técnica.'
      if (+row.sets !== +first.sets)
        return (
          'As linhas ' +
          (start + 1) +
          ' e ' +
          (start + i + 1) +
          ' têm séries diferentes. Iguale as séries antes de agrupar.'
        )
    }
    if (kind === 'Drop-set') {
      if (!drops || drops.length < 1 || drops.length > 3) return 'Adicione de uma a três reduções.'
      let previous = Infinity
      for (const [i, d] of [first, ...drops].entries()) {
        const kg = Number(d.load.replace(',', '.'))
        if (!/^\d{1,4}([.,]\d{1,2})?$/.test(d.load) || !(kg > 0 && kg < previous))
          return 'Etapa ' + (i + 1) + ' · Use carga positiva e menor que a anterior.'
        if (!/^[1-9]\d{0,2}$/.test(d.reps)) return 'Etapa ' + (i + 1) + ' · Informe de 1 a 999 repetições.'
        previous = kg
      }
      count += drops.length * Number(first.sets)
    } else if (drops !== undefined) return 'Reduções de carga só se aplicam ao drop-set.'
  }
  if (count > maxSteps) return 'Divida a ficha em treinos de até 11.880 etapas.'
}

// A normal set keeps its old identity. A technique adds the round and the step within that round.
export function compileSteps(block: Block, choices?: ReadonlyMap<string, string | undefined>): Step[] {
  const issue = techniqueIssue(block)
  if (issue) throw new Error(issue)
  const steps: Step[] = []
  const groups = new Map(block.techniques?.map((t) => [t.rows[0], t]))
  for (let i = 0; i < block.rows.length;) {
    const first = block.rows[i],
      group = groups.get(first.id)
    const size = group?.rows.length ?? 1
    const stages = size + (group?.drops?.length ?? 0)
    for (let set = 1; set <= Number(first.sets); set++) {
      for (let j = 0; j < stages; j++) {
        const r = block.rows[i + (group?.drops ? 0 : j)]
        const selected = r.alternatives?.find((a) => a.exercise === choices?.get(r.id))
        const { load, reps } = selected ?? group?.drops?.[j - 1] ?? r
        const step: Step = { row: r.id, set, load, reps, rest: Number(r.rest) }
        if (selected) step.alternative = selected.exercise
        if (group) {
          step.technique = group.kind
          step.round = set
          step.stage = j + 1
          step.rest = j + 1 < stages ? group.transition : group.rest
        }
        steps.push(step)
      }
    }
    i += size
  }
  if (steps.length) steps[steps.length - 1].rest = 0
  return steps
}

export function describeGroup(b: Block, t: Technique) {
  const first = b.rows.find((r) => r.id === t.rows[0])!
  const rounds = Number(first.sets)
  const drop = t.kind === 'Drop-set'
  return [
    t.kind,
    rounds + (drop ? (rounds === 1 ? ' série' : ' séries') : rounds === 1 ? ' volta' : ' voltas'),
    t.transition ? t.transition + ' s de transição' : 'Sem pausa entre ' + (drop ? 'etapas' : 'exercícios'),
    rounds === 1 && b.rows.at(-1)?.id === t.rows.at(-1)
      ? 'Fim do treino'
      : t.rest + ' s após ' + (drop ? 'a série' : 'a volta'),
  ].join(' · ')
}
export function describeStep(s: SetLog) {
  if (!s.technique) return 'Série ' + s.set
  return (
    s.technique +
    ' · ' +
    (s.technique === 'Drop-set'
      ? 'Série ' + s.set + ' · Etapa ' + s.stage
      : 'Volta ' + s.round + ' · Exercício ' + s.stage)
  )
}

export function reductions(t: Technique) {
  return t.drops?.map((d, i) => 'Etapa ' + (i + 2) + ' · ' + d.reps + ' × ' + d.load + ' kg').join('  /  ')
}
export function summaryFor(b: Block, id: string) {
  const t = techniqueFor(b, id)
  if (!t) return
  return t.rows[0] === id
    ? [describeGroup(b, t), reductions(t)].filter(Boolean).join(' · ')
    : t.kind + ' · Exercício ' + (t.rows.indexOf(id) + 1) + ' de ' + t.rows.length
}
