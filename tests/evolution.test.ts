import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { client, launch } from './fixture.ts'
import { id, today, type RecordLog, type SetLog, type Row } from '../src/model.ts'
import {
  activeDays,
  bestOf,
  changeLabel,
  exerciseHistory,
  missedGoal,
  monday,
  shift,
  signals,
  weeksOf,
} from '../src/evolution.ts'
import { progression } from '../src/progression.ts'
import { catalog } from '../src/catalog.ts'
import { alternatives, technique } from '../src/technique.ts'

const day = '2026-01-05'
function session(offset: number, values: Partial<SetLog> = {}): RecordLog {
  const row = id()
  return {
    id: id(),
    student: 'aluno',
    label: 'A',
    title: 'A',
    version: 1,
    manual: false,
    duration: 90,
    date: shift(day, offset),
    names: { [row]: 'Remada' },
    exercises: { [row]: 'remada' },
    sets: [{ row, set: 1, load: '40', reps: '8-10', actualReps: 10, feedback: { rpe: 6 }, ...values }],
  }
}
const pointsOf = (logs: RecordLog[]) => exerciseHistory(logs, day)[0].points
const four = () => [0, -2, -5, -8].map((d) => session(d))

test('Calendário cruza o ano, conta dias distintos e exclui interrupções e datas futuras', () => {
  const logs = [
    session(-8),
    session(-7),
    session(-7),
    { ...session(-2), manual: true },
    { ...session(-1), interrupted: true },
    session(1),
  ]
  assert.equal(monday('2026-01-04'), '2025-12-29')
  assert.equal(activeDays(logs, '2025-12-29', day).size, 2)
  assert.deepEqual(
    weeksOf(logs, day, 2).map((w) => w.days.size),
    [2, 0],
  )
  assert.equal(missedGoal(logs, 2, day), false)
  assert.equal(missedGoal(logs, 3, day), true)
  assert.equal(missedGoal([session(-3)], 3, day), false)
  assert.equal(missedGoal(logs, undefined, day), false)
})

test('Histórico usa a identidade do movimento e só calcula volume com repetições realizadas', () => {
  const a = session(-4, { load: '32,5', actualReps: 9 })
  a.sets.push({ ...a.sets[0], set: 2, load: '30', actualReps: 8 })
  const b = session(-3, { load: '50', actualReps: undefined })
  const c = session(-2, { actualReps: 0, load: '99' })
  const d = session(-1, { reps: '20 s', actualReps: 20, load: '' })
  const e = session(0)
  e.exercises = { [e.sets[0].row]: 'outra-remada' }
  const logs = [a, b, c, d, { ...session(0), manual: true }, session(1)]
  const points = pointsOf(logs)
  assert.deepEqual(
    points.map((p) => p.volume),
    [null, 0, null, 532.5],
  )
  assert.deepEqual(bestOf(points), { load: 50, volume: 532.5 })
  assert.equal(exerciseHistory([...logs, e], day).length, 2)
  assert.equal(changeLabel(32.5, 30, 'kg'), '+2,5 kg')
  assert.equal(changeLabel(32.5, undefined, 'kg'), 'Sem comparação')
})

test('Avisos consideram esforço recorrente, desconforto e estabilidade em quatro dias recentes', () => {
  const logs = four()
  assert.deepEqual(signals(pointsOf(logs), day), { plateau: true, discomfort: false, difficult: false })
  logs[0].sets[0].feedback = { rpe: 9 }
  logs[1].sets[0].feedback = { difficulty: 'Difícil' }
  logs[2].sets[0].feedback = { discomfort: true }
  logs[2].interrupted = true
  const points = pointsOf(logs)
  assert.deepEqual(signals(points, day), { plateau: false, discomfort: true, difficult: true })
  assert.equal(points[2].volume, null)
  assert.equal(points[2].load, 0)
  assert.deepEqual(signals(points, shift(day, 42)), { plateau: false, discomfort: false, difficult: false })
  assert.equal(signals(pointsOf([...four(), session(0)]), day).plateau, false)
})

test('Estimativa local respeita o teto de 2,5%, a meta e os limites de esforço e de comparabilidade', () => {
  const estimate = (logs: RecordLog[]) => progression(pointsOf(logs), day)
  const logs = four()
  assert.equal(estimate(logs).load, 41)
  assert.equal(estimate(logs).estimate, 6)
  for (const log of logs) log.sets[0].load = '32,5'
  assert.equal(estimate(logs).load, 33.31)
  for (const values of [
    { feedback: undefined },
    { actualReps: 9 },
    { actualReps: undefined },
    { feedback: { discomfort: true } },
    { feedback: { rpe: 8 } },
    { load: '20' },
    { reps: '30 s' },
  ]) {
    const samples = four()
    samples[0] = session(0, values)
    assert.equal(estimate(samples).load, undefined)
  }
  const weighted = four()
  for (const i of [2, 3]) weighted[i].sets[0].feedback = { rpe: 10 }
  assert.equal(estimate(weighted).load, undefined)
  const difficult = four()
  difficult[0].sets[0].feedback = { rpe: 6, difficulty: 'Difícil' }
  assert.equal(estimate(difficult).load, undefined)
  for (const entries of [
    logs.slice(0, 3),
    [...logs, session(0)],
    [...four().slice(0, 3), session(-5)],
    [...four().slice(0, 3), session(-6, { load: '5' })],
    [...four().slice(0, 3), session(-56)],
  ]) {
    assert.equal(estimate(entries).load, undefined)
  }
  assert.equal(progression(pointsOf(logs), shift(day, 14)).load, undefined)
})

test('Todos os exercícios têm instruções e as alternativas mudam de equipamento na mesma família', () => {
  let count = 0
  for (const e of catalog) {
    const cue = technique(e.id)
    assert.ok(cue?.execution && cue.mistake && cue.family, e.name)
    assert.ok(technique(e.id)?.family.split(' ').includes(e.id), e.name)
    const options = alternatives(e, catalog)
    if (options.length) count++
    for (const alt of options) {
      assert.notEqual(e.equipment, alt.equipment)
      assert.equal(technique(alt.id)?.family, cue.family)
    }
  }
  assert.ok(count >= 169)
})

test('Relatos ficam cifrados e isolados, com reenvio idempotente e migração da versão 0.9', async (t) => {
  const { url, stop, folder, restart } = await launch(3934)
  t.after(stop)
  const owner = client(url),
    guest = client(url),
    other = client(url)
  await owner('demo', {})
  await other('demo', {})
  const { workspaceId, revision, data } = await owner('workspace')
  const s = data.students[0],
    block = s.weeks[0].blocks[0]
  const { token, version } = await owner('publication/publish', {
    workspaceId,
    revision,
    student: s.id,
    block: block.id,
    previous: 0,
  })
  const path = 't/' + token
  const sets = block.rows.flatMap((r: Row) =>
    Array.from({ length: +r.sets }, (_, i) => ({
      row: r.id,
      set: i + 1,
      load: '32,5',
      reps: '4',
      actualReps: 8,
      feedback: { rpe: 6, difficulty: 'Adequada', discomfort: true },
    })),
  )
  const log = { sets, version, id: id(), date: today(), manual: false, duration: 300 }
  for (const invalid of [
    { feedback: { rpe: 11 } },
    { feedback: { rpe: 0 } },
    { feedback: { difficulty: 'teste' } },
    { actualReps: 1000 },
    { actualReps: -1 },
    { actualReps: 2.5 },
  ]) {
    await guest(path, { ...log, sets: [{ ...sets[0], ...invalid }, ...sets.slice(1)] }, 400)
  }
  await guest(path, { ...log, interrupted: true, sets: [sets[1]] }, 400)
  await guest(path, { ...log, interrupted: true, sets: [{ ...sets[0], feedback: { rpe: 8 } }] }, 400)
  await guest(path, { ...log, interrupted: true, manual: true }, 400)
  await guest(path, { ...log, exercises: { [sets[0].row]: 'falso' }, names: { [sets[0].row]: 'falso' } })
  await guest(path, log)
  await guest(path, { ...log, id: id(), interrupted: true, sets: [sets[0]] })
  const pub = await guest(path)
  assert.equal(pub.logs.length, 1)
  assert.equal(pub.logs[0].sets[0].actualReps, 8)
  assert.equal(pub.logs[0].sets[0].reps, block.rows[0].reps)
  assert.equal(pub.logs[0].exercises[sets[0].row], block.rows[0].exercise)
  assert.notEqual(pub.logs[0].names[sets[0].row], 'falso')
  assert.doesNotMatch(JSON.stringify(pub), /privateFeedback|feedback|discomfort|difficulty|"rpe"/)
  const home = await owner('workspace')
  assert.equal(home.logs.length, 1)
  assert.deepEqual(home.logs[0].sets[0].feedback, sets[0].feedback)
  assert.equal(home.interruptions.length, 1)
  assert.equal(home.interruptions[0].sets[0].feedback.discomfort, true)
  const isolated = await other('workspace')
  assert.deepEqual([isolated.logs, isolated.interruptions], [[], []])
  const legacy = id()
  await guest(path, {
    ...log,
    id: legacy,
    sets: sets.map(({ set, row, reps, load }: SetLog) => ({ set, row, reps, load })),
  })
  const db = new DatabaseSync(folder + '/personal.sqlite')
  try {
    const stored = db.prepare('SELECT data FROM logs WHERE id=?').get(log.id)!
    assert.ok(JSON.parse(String(stored.data)).privateFeedback)
    assert.doesNotMatch(String(stored.data), /discomfort|difficulty|"rpe"|"feedback"/)
    db.prepare("UPDATE logs SET data=json_remove(data,'$.exercises') WHERE id=?").run(legacy)
  } finally {
    db.close()
  }
  await restart({})
  const restored = await owner('workspace')
  const old = restored.logs.find((l: RecordLog) => l.id === legacy)
  assert.deepEqual(old.exercises, home.logs[0].exercises)
  assert.equal(old.sets[0].actualReps, undefined)
  assert.deepEqual(restored.logs.find((l: RecordLog) => l.id === log.id).sets[0].feedback, sets[0].feedback)
})

test('As variações 3D conservam instruções próprias ao trocar de equipamento', () => {
  for (const [id, option] of [
    ['pm087', 'f57'],
    ['pm093', 'f4'],
    ['pm094', 'f82'],
    ['pm097', 'f95'],
    ['pm102', 'f84'],
  ]) {
    const entry = catalog.find((e) => e.id === id)
    assert.ok(entry, id)
    assert.ok(
      alternatives(entry, catalog).some((e) => e.id === option),
      id,
    )
    assert.notEqual(technique(id)?.execution, technique(option)?.execution)
  }
})

test('Alternativas distinguem direções, apoios e regiões específicas da mesma família', () => {
  const byId = new Map(catalog.map((entry) => [entry.id, entry]))
  for (const [target, compatible, incompatible] of [
    ['f85', 'pm212', 'pm327'],
    ['f86', 'pm327', 'pm212'],
    ['pm327', 'f86', 'f85'],
    ['pm326', 'f85', 'f86'],
    ['pm329', 'f136', 'f135'],
    ['pm292', 'f100', 'f102'],
    ['pm285', 'f23', 'pm184'],
    ['pm184', 'pm284', 'f23'],
    ['pm288', 'f66', 'f65'],
    ['pm286', 'pm182', 'pm285'],
  ]) {
    const choices = alternatives(byId.get(target)!, catalog).map((entry) => entry.id)
    assert.ok(choices.includes(compatible), target + ' deve sugerir ' + compatible)
    assert.ok(!choices.includes(incompatible), target + ' não deve sugerir ' + incompatible)
  }
})
