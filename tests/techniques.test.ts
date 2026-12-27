import { test } from 'node:test'
import assert from 'node:assert/strict'
import { block, newRow, cloneBlock, stats, week, type Block } from '../src/model.ts'
import { compileSteps, techniqueIssue, type Technique, type Kind } from '../src/techniques.ts'
import { cycleRows, createWeeks, planCycle } from '../src/periodization.ts'

function prescription(kind: Kind = 'Bi-set', n = 2) {
  const b = block(
    'Técnicas',
    Array.from({ length: n }, (_, i) => ({
      ...newRow(i ? '537' : '73', '2', '10', '40', '90'),
      id: String.fromCharCode(65 + i),
    })),
  )
  const technique: Technique = { kind, rows: b.rows.map((r) => r.id), transition: 5, rest: 60 }
  if (kind === 'Drop-set')
    technique.drops = [
      { load: '32,5', reps: '8' },
      { load: '20', reps: '6' },
    ]
  b.techniques = [technique]
  return b
}
test('Bi-set e supersérie intercalam A e B com pausa por volta e fim imediato', () => {
  for (const kind of ['Bi-set', 'Supersérie'] as const) {
    const b = prescription(kind)
    const steps = compileSteps(b)
    assert.deepEqual(
      steps.map((x) => x.row + x.set),
      ['A1', 'B1', 'A2', 'B2'],
    )
    assert.deepEqual(
      steps.map((x) => x.rest),
      [5, 60, 5, 0],
    )
    assert.deepEqual(
      steps.map((x) => x.round),
      [1, 1, 2, 2],
    )
    assert.deepEqual(
      steps.map((x) => x.stage),
      [1, 2, 1, 2],
    )
    assert.ok(steps.every((x) => x.technique === kind))
  }
})
test('Tri-set e circuito preservam linhas avulsas e a ordem de cada volta', () => {
  for (const [kind, count] of [
    ['Tri-set', 3],
    ['Circuito', 12],
  ] as const) {
    const b = prescription(kind, count)
    b.rows.unshift({ ...newRow('73', '1'), id: 'X' })
    b.rows.push({ ...newRow('73', '1'), id: 'Y' })
    const steps = compileSteps(b)
    const members = b.rows.slice(1, -1).map((r) => r.id)
    assert.deepEqual(
      steps.map((s) => s.row),
      ['X', ...members, ...members, 'Y'],
    )
    assert.equal(steps[0].technique, undefined)
    assert.equal(steps[count].rest, 60)
    assert.equal(steps.at(-1)!.rest, 0)
  }
})
test('Drop-set mantém a série, repete a escada de carga e calcula o total de etapas', () => {
  const b = prescription('Drop-set', 1)
  assert.deepEqual(
    compileSteps(b).map((s) => [s.set, s.stage, s.load, s.reps, s.rest]),
    [
      [1, 1, '40', '10', 5],
      [1, 2, '32,5', '8', 5],
      [1, 3, '20', '6', 60],
      [2, 1, '40', '10', 5],
      [2, 2, '32,5', '8', 5],
      [2, 3, '20', '6', 0],
    ],
  )
  assert.deepEqual(stats(b), { sets: 6, minutes: 10 })
})
test('Reprova sobreposição, intervalos inválidos, séries incompatíveis e grupos desconexos', () => {
  const bad = (patch: (b: Block, t: Technique) => void) => {
    const b = prescription()
    patch(b, b.techniques![0])
    assert.ok(techniqueIssue(b))
  }
  bad((b, t) => b.techniques!.push(t))
  bad((_, t) => t.rows.reverse())
  bad((b) => (b.rows[1].sets = '3'))
  bad((b) => b.rows.splice(1, 0, newRow('73')))
  bad((_, t) => (t.rows = ['A', 'A']))
  bad((_, t) => (t.rows = ['A', 'outro']))
  bad((_, t) => (t.transition = -1))
  bad((_, t) => (t.rest = 3601))
  bad((_, t) => (t.drops = [{ load: '1', reps: '2' }]))
  for (const [kind, n] of [
    ['Bi-set', 3],
    ['Supersérie', 1],
    ['Tri-set', 2],
    ['Circuito', 1],
    ['Circuito', 13],
    ['Drop-set', 2],
  ] as const)
    assert.ok(techniqueIssue(prescription(kind, n)))
})
test('Reduções precisam ser de 1 a 3, com repetições e cargas positivas estritamente decrescentes', () => {
  for (const loads of [
    [],
    ['41'],
    ['40'],
    ['35', '35'],
    ['35', '36'],
    ['30', ''],
    ['30', '0'],
    ['30', '20', '10', '5'],
  ]) {
    const b = prescription('Drop-set', 1)
    b.techniques![0].drops = loads.map((load) => ({ load, reps: '8' }))
    assert.ok(techniqueIssue(b))
  }
  for (const reps of ['', '0', '30 s', '12+']) {
    const b = prescription('Drop-set', 1)
    b.techniques![0].drops![0].reps = reps
    assert.ok(techniqueIssue(b))
  }
  const full = prescription('Drop-set', 1)
  while (full.rows.length < 120) full.rows.push(newRow('73', '99'))
  full.rows[0].sets = '99'
  assert.match(techniqueIssue(full)!, /11.880/)
})
test('Modelo e ciclo remapeiam os IDs sem reajustar cargas agrupadas', () => {
  const b = prescription('Drop-set', 1)
  b.rows.push(newRow('73', '2', '10', '20'))
  const c = cloneBlock(b)
  assert.notEqual(c.rows[0].id, b.rows[0].id)
  assert.deepEqual(c.techniques![0].rows, [c.rows[0].id])
  c.techniques![0].drops![0].load = '25'
  assert.equal(b.techniques![0].drops![0].load, '32,5')
  const base = week([b]),
    rows = cycleRows(base, [])
  assert.ok(rows[0].reason)
  const plan = planCycle(
    base,
    rows,
    { name: 'Ciclo', total: 2, stepBps: 250, recoveryBps: 0 },
    new Set(rows.map((x) => x.key)),
  )
  if ('error' in plan) assert.fail(plan.error)
  const next = createWeeks(base, plan)[0].blocks[0]
  assert.deepEqual(
    next.rows.map((r) => r.load),
    ['40', '20,5'],
  )
  assert.equal(compileSteps(next)[1].load, '32,5')
})
