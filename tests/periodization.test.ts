import { test } from 'node:test'
import assert from 'node:assert/strict'
import { block, id, newRow, week, type RecordLog, type Week } from '../src/model.ts'
import {
  cycleRows,
  planCycle,
  createWeeks,
  fitsWorkspace,
  type CycleOptions,
} from '../src/periodization.ts'

const settings: CycleOptions = { name: '  Força A  ', total: 4, stepBps: 250, recoveryBps: 1000 }
function base() {
  const a = block('Peito', [newRow('73', '3', '8-10', '40'), newRow('537', '2', '8', '32,50')])
  a.note = 'Aquecimento'
  a.rows[0].tempo = '2020'
  a.rows[0].note = 'Pés apoiados'
  return week([a, block('Outro dia', [newRow('73', '4', '8', '20')])])
}
function preview(w: Week, options: Partial<CycleOptions> = {}) {
  const rows = cycleRows(w, [])
  return planCycle(w, rows, { ...settings, ...options }, new Set(rows.map((x) => x.key)))
}
function generate(w: Week, options: Partial<CycleOptions> = {}) {
  const plan = preview(w, options)
  if ('error' in plan) assert.fail(plan.error)
  return createWeeks(w, plan)
}
test('O ciclo parte da carga original, usa centésimos e substitui a última semana pela recuperação', () => {
  const w = base()
  const copies = generate(w)
  assert.deepEqual(
    copies.map((s) => s.blocks[0].rows[0].load),
    ['41', '42', '43', '36'],
  )
  assert.deepEqual(
    copies.map((s) => s.blocks[0].rows[1].load),
    ['33,31', '34,12', '34,93', '29,25'],
  )
  assert.deepEqual(
    copies.map((s) => s.cycle?.changeBps),
    [250, 500, 750, -1000],
  )
  assert.deepEqual(
    copies.map((s) => s.cycle?.position),
    [1, 2, 3, 4],
  )
  assert.equal(new Set(copies.map((s) => s.cycle?.id)).size, 1)
  assert.equal(copies[0].cycle?.name, 'Força A')
  assert.equal(copies[0].cycle?.total, 4)
  assert.equal(generate(w, { total: 8, stepBps: 50, recoveryBps: 0 })[7].blocks[0].rows[0].load, '41,6')
})
test('Cópias são independentes e preservam observações, tempos e a prescrição com 0%', () => {
  const w = base()
  const snapshot = structuredClone(w)
  const copies = generate(w, { stepBps: 0, recoveryBps: 0 })
  const ids = [w, ...copies].flatMap((s) => [
    s.id,
    ...s.blocks.flatMap((b) => [b.id, ...b.rows.map((r) => r.id)]),
  ])
  assert.equal(new Set(ids).size, ids.length)
  const first = copies[0].blocks[0]
  assert.equal(first.note, 'Aquecimento')
  assert.deepEqual(first.rows[0], { ...w.blocks[0].rows[0], id: first.rows[0].id })
  assert.equal(first.rows[1].load, '32,50')
  first.rows[0].load = '80'
  assert.equal(copies[1].blocks[0].rows[0].load, '40')
  assert.deepEqual(w, snapshot)
})
test('A seleção é por linha e a mesma carga vista na prévia vai ao editor', () => {
  const w = base(),
    rows = cycleRows(w, [])
  const result = planCycle(w, rows, settings, new Set([rows[0].key]))
  if ('error' in result) assert.fail(result.error)
  assert.deepEqual(
    result.weeks.map((x) => x.loads.get(rows[0].key)),
    ['41', '42', '43', '36'],
  )
  const copies = createWeeks(w, result)
  assert.equal(copies[0].blocks[0].rows[0].load, '41')
  assert.equal(copies[0].blocks[0].rows[1].load, '32,50')
  assert.equal(copies[0].blocks[1].rows[0].load, '20')
  assert.ok('error' in planCycle(w, rows, settings, new Set()))
})
test('Tempo, peso corporal, carga ausente, exercício próprio e alertas impedem o ajuste automático', () => {
  const w = base()
  w.blocks[0].rows.push(
    newRow('73', '3', '30 s', '12'),
    newRow('f4', '3', '12', '10'),
    newRow('73'),
    newRow('custom', '3', '10', '20'),
  )
  const day = '2026-05-12'
  function log(exercise: string, date: string, discomfort = false): RecordLog {
    return {
      id: id(),
      date,
      student: 'a',
      version: 1,
      title: 'A',
      label: 'A',
      manual: false,
      duration: 10,
      names: { r: 'Exercício' },
      exercises: { r: exercise },
      sets: [
        { row: 'r', set: 1, reps: '10', load: '10', feedback: discomfort ? { discomfort } : { rpe: 9 } },
      ],
    }
  }
  const reports = [log('73', day, true), log('537', day), log('537', '2026-05-10')]
  const rows = cycleRows(w, reports, day)
  assert.deepEqual(
    cycleRows(w, [], day).map((row) => !!row.reason),
    [false, false, true, true, true, true, false],
  )
  assert.ok(rows.every((row) => row.reason))
  assert.ok('error' in planCycle(w, rows, settings, new Set(rows.map((x) => x.key))))
  assert.equal(cycleRows(w, reports, '2026-07-12')[0].reason, undefined)
})
test('Rejeita semanas incompletas, opções inválidas e resultados acima ou abaixo do intervalo', () => {
  const w = base()
  for (const options of [
    { name: ' ' },
    { name: 'a'.repeat(49) },
    { total: 1 },
    { total: 9 },
    { total: 2.5 },
    { stepBps: 251 },
    { stepBps: -50 },
    { recoveryBps: 900 },
  ])
    assert.ok('error' in preview(w, options), JSON.stringify(options))
  assert.ok('error' in preview(week([])))
  assert.ok('error' in preview(week()))
  for (const load of ['9999,99', '0,01', 'abc']) {
    w.blocks[0].rows[0].load = load
    assert.ok('error' in preview(w), load)
  }
  w.blocks[0].rows[0].load = '40'
  w.blocks[1].rows[0].sets = '0'
  assert.ok('error' in preview(w))
})
test('O tamanho da requisição considera os bytes UTF-8 e o envelope de revisão', () => {
  const envelope = { workspaceId: id(), revision: 1, data: { name: 'ação' } }
  const size = Buffer.byteLength(JSON.stringify(envelope))
  assert.equal(fitsWorkspace(envelope, size), true)
  assert.equal(fitsWorkspace(envelope, size - 1), false)
  assert.equal(fitsWorkspace({ name: 'x'.repeat(8 * 1024 * 1024) }), false)
})
