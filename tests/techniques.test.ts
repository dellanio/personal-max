import { client, launch } from './fixture.ts'
import { exerciseHistory, shift, signals } from '../src/evolution.ts'
import { progression } from '../src/progression.ts'

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { id, today, block, newRow, cloneBlock, stats, week, type Block } from '../src/model.ts'
import {
  describeGroup,
  kinds,
  compileSteps,
  techniqueIssue,
  type Technique,
  type Kind,
} from '../src/techniques.ts'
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
  bad((b) => {
    b.rows[0].sets = '3'
    b.rows[1].sets = '4'
  })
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

test('Volume considera cada etapa uma vez e mantém os alertas sem sugerir progressão linear', () => {
  for (const kind of kinds) {
    const n = kind === 'Drop-set' ? 1 : kind === 'Tri-set' ? 3 : kind === 'Circuito' ? 4 : 2
    const b = prescription(kind, n)
    const logs = Array.from({ length: 4 }, (_, i) => ({
      date: shift(today(), -i),
      student: 'aluno',
      id: id(),
      version: 1,
      title: b.title,
      label: 'A',
      manual: false,
      duration: 300,
      sets: compileSteps(b).map((s) => ({ ...s, actualReps: +s.reps, feedback: { rpe: 6 } })),
      names: Object.fromEntries(b.rows.map((r) => [r.id, r.exercise])),
      exercises: Object.fromEntries(b.rows.map((r) => [r.id, r.exercise])),
    }))
    const [first, other] = exerciseHistory(logs)
    assert.equal(first.points[0].volume, n === 1 ? 1560 : 800)
    if (n > 1) assert.equal(other.points[0].volume, 800 * (n - 1))
    assert.equal(signals(first.points).plateau, false)
    assert.match(progression(first.points).reason, /técnica/i)
    first.points[0].discomfort = true
    assert.match(progression(first.points).reason, /desconforto/)
  }
})
test('API valida grupos, versão, ordem e prefixos e recupera metas da publicação original', async (t) => {
  const { url, stop } = await launch(3938)
  t.after(stop)
  const owner = client(url),
    guest = client(url)
  await owner('demo', {})
  const h = await owner('workspace'),
    s = h.data.students[0]
  const b = prescription('Drop-set', 1)
  const pair = prescription()
  pair.rows.forEach((r, i) => (r.id = 'P' + i))
  pair.techniques![0].rows = pair.rows.map((r) => r.id)
  b.rows.push(...pair.rows)
  b.techniques!.push(...pair.techniques!)
  s.weeks[0].blocks = [b]
  b.rows[2].sets = '3'
  await owner('workspace', h, 400, 'PUT')
  b.rows[2].sets = '2'
  const saved = await owner('workspace', h, 200, 'PUT')
  const publication = {
    workspaceId: h.workspaceId,
    revision: saved.revision,
    student: s.id,
    block: b.id,
    previous: 0,
  }
  const { token, version } = await owner('publication/publish', publication)
  const old = 't/' + token,
    path = old + '?executor=2'
  await guest(old, undefined, 409)
  assert.deepEqual((await guest(path)).sheet.block.techniques, b.techniques)
  const sets = compileSteps(b).map((x) => ({
    ...x,
    actualReps: +x.reps,
    feedback: { rpe: 6 },
    reps: '1',
    technique: 'falso',
  }))
  const log = { sets, version, id: id(), date: today(), manual: false, duration: 300 }
  await guest(old, log, 409)
  for (const patch of [{ stage: 3 }, { round: 2 }, { set: 2 }, { row: 'P0' }, { stage: undefined }])
    await guest(path, { ...log, sets: [{ ...sets[0], ...patch }, ...sets.slice(1)] }, 400)
  await guest(path, { ...log, sets: [...sets.slice(0, 6), sets[7], sets[6], ...sets.slice(8)] }, 400)
  await guest(path, { ...log, sets: sets.slice(0, 2) }, 400)
  const discomfort = { ...sets[1], feedback: { discomfort: true } }
  await guest(path, { ...log, interrupted: true, sets: [discomfort] }, 400)
  await guest(path, { ...log, interrupted: true, sets: [sets[0]] }, 400)
  await guest(path, { ...log, interrupted: true, id: id(), sets: [sets[0], discomfort] })
  await guest(path, { ...log, manual: true, id: id(), sets: sets.map((s) => ({ ...s, load: '77' })) })
  h.revision = saved.revision
  delete b.techniques
  const newer = await owner('workspace', h, 200, 'PUT')
  await owner('publication/publish', { ...publication, revision: newer.revision, previous: version })
  assert.equal((await guest(old)).sheet.block.techniques, undefined)
  await guest(old, log, 409)
  await guest(path, log)
  await guest(path, log)
  const pub = await guest(path)
  assert.equal(pub.logs.length, 2)
  assert.equal(pub.logs[0].sets[1].reps, '8')
  assert.equal(pub.logs[0].sets[1].technique, 'Drop-set')
  assert.equal(pub.logs[0].sets[6].technique, 'Bi-set')
  assert.equal(pub.logs[0].sets[1].feedback, undefined)
  assert.equal(pub.logs[1].sets[1].load, '32,5')
  const home = await owner('workspace')
  assert.equal(home.interruptions.length, 1)
  assert.equal(home.interruptions[0].sets.length, 2)
  assert.equal(home.logs[0].sets[1].feedback.rpe, 6)
  const [first] = exerciseHistory(home.logs)
  assert.equal(first.points.length, 1)
  assert.equal(first.points[0].volume, 2360)
})

test('Última volta única não anuncia um descanso inexistente', () => {
  for (const kind of kinds) {
    const b = prescription(kind, kind === 'Drop-set' ? 1 : kind === 'Tri-set' ? 3 : 2)
    b.rows.forEach((r) => (r.sets = '1'))
    const t = b.techniques![0]
    assert.doesNotMatch(describeGroup(b, t), /60 s após/)
    b.rows.push(newRow('73'))
    assert.match(describeGroup(b, t), /60 s após/)
  }
})
