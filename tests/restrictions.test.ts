import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { strFromU8, unzipSync } from 'fflate'
import { equipment } from '../src/assist.ts'
import { catalog } from '../src/catalog.ts'
import { columns, makeDrafts, materialize } from '../src/importPlan.ts'
import { block, cloneBlock, id, newRow, today, week, type Block, type Workspace } from '../src/model.ts'
import { exerciseHistory } from '../src/evolution.ts'
import { progression } from '../src/progression.ts'
import { cycleRows } from '../src/periodization.ts'
import { seed } from '../server/seed.ts'
import { client, launch } from './fixture.ts'
import { mailbox } from './mailbox.mjs'

const password = 'senha para testes'
const credentials = { name: 'Personal', email: 'responsavel@example.org', password }
const secret = 'motivo privado reservado'
const rule = (target = '75', kind: 'exercise' | 'equipment' | 'movement' = 'exercise', until = '') => ({
  target,
  kind,
  until,
  timeZone: 'America/Sao_Paulo',
  reason: secret,
})
const alternative = (exercise = '75') => ({ exercise, reps: '8', load: '12' })
const session = (version: number, row: string) => ({
  version,
  id: id(),
  date: today(),
  manual: false,
  duration: 45,
  sets: [{ row, set: 1, alternative: '75', load: '10', reps: '99', actualReps: 8, feedback: { rpe: 6 } }],
})
async function setup(t: TestContext, env = {}) {
  const { url, stop, folder } = await launch(3985, env)
  t.after(stop)
  const owner = client(url),
    guest = client(url),
    teacher = client(url)
  await owner('register', credentials)
  const { workspaceId, revision } = await owner('workspace')
  const data: Workspace = seed(true)
  const [pupil, other] = data.students
  const first = { ...newRow('73', '2', '10', '40', '0'), alternatives: [alternative()] }
  const workout = block('Treino a revisar', [first])
  const clean = block('Outra ficha', [newRow('355')])
  pupil.weeks = [week([workout, clean])]
  const home = { workspaceId, revision, data }
  async function save() {
    home.revision = (await owner('workspace', home, 200, 'PUT')).revision
  }
  await save()
  const ref = (b: Block = workout, previous = 0) => ({
    workspaceId,
    student: pupil.id,
    block: b.id,
    previous,
    revision: home.revision,
  })
  const path = 'restrictions/' + workspaceId + '/' + pupil.id
  const put = (rules: ReturnType<typeof rule>[], revision = 0, status = 200) =>
    owner(path, { revision, rules }, status, 'PUT')
  const db = new DatabaseSync(folder + '/personal.sqlite')
  t.after(() => db.close())
  return {
    url,
    db,
    home,
    workspaceId,
    owner,
    guest,
    teacher,
    pupil,
    other,
    first,
    workout,
    clean,
    save,
    ref,
    path,
    put,
  }
}

test('O assistente exige aluno da conta e aplica os mesmos vetos ao texto e à transcrição', async (t) => {
  const { owner, guest, pupil, workspaceId, put } = await setup(t)
  const q = {
    prompt: 'Peito com supino reto com halteres',
    level: 'Intermediário',
    goal: 'Força',
    available: equipment,
    exclude: [],
    minutes: 45,
    variation: 0,
  }
  const brief = { ...q, student: pupil.id, workspaceId }
  await owner('assist', q, 400)
  await owner('assist', { ...brief, workspaceId: id() }, 404)
  await owner('assist', { ...brief, student: id() }, 404)
  await guest('assist', brief, 401)
  const before = await owner('assist', brief)
  assert.ok(before.alternatives.includes('75'))
  await put([rule('73', 'movement'), rule('Polia', 'equipment')])
  for (const prompt of [q.prompt, 'Por favor incluir supino na máquina e na barra']) {
    const result = await owner('assist', { ...brief, prompt })
    assert.ok(result.block.rows.length > 0)
    for (const forbidden of ['73', '75', '537', '1694', '1691']) {
      assert.ok(!result.alternatives.includes(forbidden))
      assert.ok(result.block.rows.every((r: { exercise: string }) => r.exercise !== forbidden))
    }
  }
  const none = await owner('assist', { ...brief, available: ['Polia'] }, 422)
  assert.match(none.message, /revi/i)
  assert.ok(!JSON.stringify(none).includes(secret))
})

test('Importação, cópias e apoios incompatíveis podem ser revisados, nunca publicados', async (t) => {
  const { owner, pupil, workout, save, ref, put } = await setup(t)
  const table = { name: 'Importação', rows: [['Exercício'], ['Supino reto com halteres']] }
  const [imported] = materialize(makeDrafts(table, 0, columns(table.rows[0]), catalog)).blocks
  const duplicate = cloneBlock(workout)
  const support = block('Apoio', [newRow('238')])
  pupil.weeks[0].blocks.push(imported, duplicate, support)
  await save()
  await put([rule()])
  for (const b of [imported, duplicate, workout]) {
    const err = await owner('publication/publish', ref(b), 409)
    assert.match(err.message, /incompatível/i)
    assert.ok(!JSON.stringify(err).includes(secret))
  }
  await put([rule('Banco', 'equipment')], 1)
  await owner('publication/publish', ref(support), 409)
  await put([rule('Banco', 'equipment', '2000-01-02')], 2)
  await owner('publication/publish', ref(support))
})

test('A validade inclui o último milissegundo local e considera a família e os equipamentos auxiliares', async () => {
  const { activeRule, blockedExercises } = await import('../src/restrictions.ts')
  const dst = { ...rule('75', 'exercise', '2027-03-14'), timeZone: 'America/New_York' }
  assert.ok(activeRule(dst, new Date('2027-03-15T03:59:59.999Z')))
  assert.ok(!activeRule(dst, new Date('2027-03-15T04:00:00Z')))
  const entries = catalog.filter((e) =>
    ['73', '75', '537', '355', '238', '194', '1694', '91'].includes(e.id),
  )
  const rules = [
    rule('73', 'movement', '2027-06-10'),
    rule('Banco', 'equipment', '2027-06-10'),
    rule('Paralelas', 'equipment', '2027-06-10'),
    rule('355'),
  ]
  assert.deepEqual([...blockedExercises(entries, rules, new Date('2027-06-11T02:59:59.999Z'))].sort(), [
    '1694',
    '194',
    '238',
    '355',
    '537',
    '73',
    '75',
  ])
  assert.deepEqual([...blockedExercises(entries, rules, new Date('2027-06-11T03:00:00Z'))], ['355'])
})

test('Só o titular revisa as exclusões. A revisão concorrente não sobrescreve o cofre', async (t) => {
  const { owner, guest, teacher, workspaceId, path, pupil, put, db, other } = await setup(t)
  await guest(path, undefined, 401)
  await guest('demo', {})
  await guest(path, undefined, 404)
  await guest(path, { revision: 0, rules: [rule()] }, 404, 'PUT')
  await owner('restrictions/' + workspaceId + '/' + id(), undefined, 404)
  assert.deepEqual((await owner(path)).rules, [])
  for (const invalid of [
    rule(id()),
    rule(id(), 'movement'),
    rule('equipamento inventado', 'equipment'),
    rule('75', 'exercise', '2027-02-29'),
    { ...rule(), timeZone: 'Fuso/invalido' },
    { ...rule(), diagnosis: 'não' },
  ])
    await put([invalid], 0, 400)
  await put([rule(), rule()], 0, 400)
  await put([rule('73', 'movement'), rule('75', 'movement')], 0, 400)
  const { revision } = await put([rule()])
  assert.equal(revision, 1)
  await put([], 0, 409)
  assert.deepEqual((await owner(path)).rules, [rule()])
  assert.deepEqual((await owner('restrictions/' + workspaceId + '/' + other.id)).rules, [])
  const saved = db.prepare('SELECT * FROM restrictions WHERE student=?').get(pupil.id)!
  assert.ok(!JSON.stringify(saved).includes(secret))
  assert.match(String(saved.data), /^v1\./)
  assert.ok(!JSON.stringify(await owner('workspace')).includes(secret))

  await teacher('register', { ...credentials, email: 'equipe@example.org' })
  await owner('studios', { name: 'Equipe' })
  const { code } = await owner('studios/invites', {
    email: 'equipe@example.org',
    grants: [{ student: pupil.id, role: 'publish' }],
  })
  await teacher('studios/join', { code })
  const member = (await teacher('studios')).joined[0].id
  const shared = 'studios/joined/' + member + '/students/' + pupil.id
  await teacher(path, undefined, 404)
  await teacher(path, { revision, rules: [] }, 404, 'PUT')
  const plan = await teacher(shared)
  assert.deepEqual(plan.blocked, ['75'])
  assert.doesNotMatch(JSON.stringify(plan), /motivo privado|America\/Sao_Paulo|reason|timeZone|until/)
  const publication = { stamp: plan.stamp, block: plan.weeks[0].blocks[0].id, previous: 0 }
  await teacher(shared + '/publish', publication, 409)
  const safe = { ...publication, block: plan.weeks[0].blocks[1].id }
  await put([rule('355')], revision)
  await teacher(shared + '/publish', safe, 409)
  await put([], 2)
  await put([rule()], 0, 409)
  const updated = await teacher(shared)
  await teacher(shared + '/publish', { ...safe, stamp: updated.stamp })
  const version = (await owner('studios')).members[0].version
  await owner(
    'studios/members/' + member,
    { version, grants: [{ student: pupil.id, role: 'view' }] },
    200,
    'PUT',
  )
  await teacher(shared + '/publish', publication, 403)
  await owner('studios/members/' + member, { version: version + 1 }, 200, 'DELETE')
  await teacher(shared, undefined, 403)
})

test('Uma alternativa suspende o link e o portal até republicação compatível, sem revelar a causa', async (t) => {
  const smtp = await mailbox()
  t.after(smtp.stop)
  const { owner, guest, workspaceId, pupil, first, clean, save, ref, put, db, url } = await setup(
    t,
    smtp.env,
  )
  const access = await owner('student-access/' + workspaceId + '/' + pupil.id, {
    email: 'aluno@example.org',
    previous: null,
  })
  const address = { email: 'aluno@example.org', invite: access.invite }
  await guest('portal/code', address)
  await guest('portal/confirm', { ...address, code: await smtp.code(0, address.email) })
  const { token, version } = await owner('publication/publish', ref())
  const good = await owner('publication/publish', ref(clean))
  const path = 't/' + token
  const log = session(version, first.id)
  await guest(path, { ...log, sets: [log.sets[0], { ...log.sets[0], set: 2 }] })
  const original = db.prepare('SELECT sheet FROM events WHERE version=?').get(version)
  first.alternatives = []
  await save()
  await put([rule()])
  const unavailable = await guest(path, undefined, 423)
  assert.match(unavailable.message, /suspens/i)
  assert.doesNotMatch(JSON.stringify(unavailable), /motivo|restriç|alternativa|halteres|America|supino/i)
  assert.equal((await fetch(url + '/t/' + token + '/manifest.webmanifest')).status, 423)
  assert.equal((await guest('t/' + good.token)).sheet.version, good.version)
  const page = await guest('portal/home')
  assert.equal(page.links.length, 1)
  assert.equal(page.logs.length, 0)
  assert.ok(!JSON.stringify(page).includes(token))
  assert.ok(!JSON.stringify(page).includes(secret))
  const home = await owner('workspace')
  assert.ok(home.links.find((l: { version: number }) => l.version === version).suspended)
  assert.ok(home.events.find((e: { version: number }) => e.version === version).suspended)
  await owner('publication/undo', ref(undefined, version), 409)
  await put([], 1)
  await guest(path, undefined, 423)
  const next = await owner('publication/publish', ref(undefined, version))
  assert.equal(token, next.token)
  const restored = await guest(path)
  assert.equal(restored.sheet.version, next.version)
  assert.ok(!JSON.stringify(restored).includes(secret))
  assert.equal((await guest('portal/home')).links.length, 2)
  await owner('publication/undo', ref(undefined, next.version), 409)
  assert.deepEqual(db.prepare('SELECT sheet FROM events WHERE version=?').get(version), original)
})

test('Sessão anterior só envia prefixo validado, uma vez, sem progressão e nunca após revogação', async (t) => {
  const { owner, guest, first, workout, clean, save, ref, put } = await setup(t)
  const { token, version } = await owner('publication/publish', ref())
  const path = 't/' + token
  const before = session(version, first.id)
  const partial = { ...before, partial: true }
  await guest(path, partial, 400)
  const second = await owner('publication/publish', ref(clean))
  first.alternatives = []
  await save()
  const next = await owner('publication/publish', ref(workout, version))
  await put([rule()])
  assert.equal((await guest(path)).sheet.version, next.version)
  await guest(path + '?active=' + version, undefined, 423)
  await guest(path + '?active=' + second.version, undefined, 409)
  await guest(path, { ...before, sets: [before.sets[0], { ...before.sets[0], set: 2 }] }, 423)
  await guest(path, { ...partial, version: second.version }, 409)
  for (const attempt of [
    { ...partial, manual: true },
    { ...partial, sets: [] },
    { ...partial, sets: [{ ...before.sets[0], set: 2 }] },
    { ...partial, sets: [{ ...before.sets[0], alternative: '537' }] },
    { ...partial, sets: [{ ...before.sets[0], row: clean.rows[0].id }] },
    { ...partial, sets: [{ ...before.sets[0], stage: 2 }] },
    { ...partial, version: next.version },
  ])
    await guest(path, attempt, 400)
  await guest(path, partial)
  await guest(path, partial)
  await guest(path, { ...partial, duration: 60 }, 409)
  const state = await owner('workspace')
  assert.equal(state.logs.length, 0)
  assert.equal(state.interruptions.length, 1)
  const [saved] = state.interruptions
  assert.equal(saved.partial, true)
  assert.equal(saved.interrupted, true)
  assert.equal(saved.exercises[first.id], '75')
  assert.equal(saved.sets[0].reps, '8')
  assert.deepEqual(saved.sets[0].feedback, { rpe: 6 })
  assert.deepEqual((await guest(path)).logs, [])
  const [{ points }] = exerciseHistory(state.interruptions)
  assert.equal(points[0].volume, null)
  assert.match(progression(points).reason, /parcial/i)
  const rows = cycleRows(week([block('Carga', [newRow('75', '2', '8', '12')])]), state.interruptions)
  assert.match(rows[0].reason!, /parcial/i)
  await owner('publication/revoke', ref(workout, next.version))
  await guest(path, partial, 404)
  await guest(path, undefined, 404)
})

test('A exportação respeita o aluno, e excluir aluno e conta apaga os novos registros', async (t) => {
  const { owner, workspaceId, url, home, pupil, other, save, db, ref, put } = await setup(t)
  const link = await owner('publication/publish', ref())
  await put([rule()])
  await owner(
    'restrictions/' + workspaceId + '/' + other.id,
    { revision: 0, rules: [{ ...rule(), reason: 'outro segredo' }] },
    200,
    'PUT',
  )
  const path = 'privacy/' + workspaceId
  const headers = { 'X-Personal-Max': '1', 'Content-Type': 'application/json' }
  const login = await fetch(url + '/api/login', {
    method: 'POST',
    headers,
    body: JSON.stringify(credentials),
  })
  for (const scope of ['student', 'account']) {
    const result = await fetch(url + '/api/' + path + '/export', {
      method: 'POST',
      headers: { ...headers, cookie: login.headers.get('set-cookie')!.split(';')[0] },
      body: JSON.stringify({
        scope,
        student: scope === 'student' ? pupil.id : undefined,
        current: password,
        revision: home.revision,
        photos: false,
        files: false,
      }),
    })
    assert.equal(result.status, 200)
    const zip = unzipSync(new Uint8Array(await result.arrayBuffer()))
    const entries = strFromU8(zip['restricoes.json'])
    assert.ok(entries.includes(secret))
    assert.equal(entries.includes('outro segredo'), scope === 'account')
    assert.ok(!entries.includes(link.token))
    assert.ok(JSON.parse(strFromU8(zip['links-ativos.json']))[0].suspended)
    assert.equal(JSON.parse(strFromU8(zip['publicacoes/1.json'])).suspended, true)
  }
  await owner('publication/revoke', ref(undefined, link.version))
  home.data.students.shift()
  await save()
  assert.equal(db.prepare('SELECT 1 FROM restrictions WHERE student=?').get(pupil.id), undefined)
  assert.equal(db.prepare('SELECT 1 FROM suspended_versions WHERE version=?').get(link.version), undefined)
  const details = await owner(path)
  await owner(
    path,
    { email: credentials.email, current: password, confirm: true, confirmation: details.confirmation },
    200,
    'DELETE',
  )
  assert.equal(db.prepare('SELECT 1 FROM restrictions WHERE owner=?').get(workspaceId), undefined)
})

test('Reenvio após resposta perdida reconhece somente o registro já gravado antes da suspensão', async (t) => {
  const { owner, guest, first, ref, put } = await setup(t)
  const { token, version } = await owner('publication/publish', ref())
  const entry = session(version, first.id)
  const complete = { ...entry, sets: [...entry.sets, { ...entry.sets[0], set: 2 }] }
  const path = 't/' + token
  await guest(path, complete)
  await put([rule()])
  await guest(path, complete)
  await guest(path, { ...complete, duration: 77 }, 409)
  await guest(path, { ...complete, id: id() }, 423)
  const state = await owner('workspace')
  assert.equal(state.logs.length, 1)
  assert.equal(state.interruptions.length, 0)
})

test('O registro parcial da versão anterior sobrevive à revisão do link suspenso durante o envio', async (t) => {
  const { owner, guest, first, ref, put, save, workspaceId, db } = await setup(t)
  await owner('pilot/' + workspaceId, { action: 'metrics', enabled: true, version: 1 })
  first.alternatives = []
  await save()
  const { token, version } = await owner('publication/publish', ref())
  first.alternatives = [alternative()]
  await save()
  const next = await owner('publication/publish', ref(undefined, version))
  await put([rule()])
  await guest('t/' + token + '?active=' + version, undefined, 423)
  first.alternatives = []
  await save()
  await owner('publication/publish', ref(undefined, next.version))
  const log = session(version, first.id)
  const partial = { ...log, partial: true, sets: [{ ...log.sets[0], alternative: undefined }] }
  await guest('t/' + token, partial)
  assert.equal((await owner('workspace')).interruptions.length, 1)
  const metrics = db.prepare('SELECT signal,day FROM pilot_usage').all()
  assert.deepEqual(metrics.map((x) => x.signal).sort(), ['draft', 'publish'])
  assert.ok(!JSON.stringify(metrics).includes(secret))
  assert.ok(!JSON.stringify(metrics).includes(token))
})

test('Material principal, apoio, movimento sem classificação e cadastro próprio respeitam a mesma revisão', async (t) => {
  const { owner, pupil, workspaceId, home, ref, put } = await setup(t)
  await put([rule('73', 'movement')])
  const custom = {
    id: id(),
    name: 'Novo movimento',
    muscle: 'Peito',
    kind: 'Força',
    equipment: 'Máquina',
    image: '',
    video: '',
  }
  home.data.custom.push(custom)
  const own = block('Novo movimento', [newRow(custom.id)])
  pupil.weeks[0].blocks.push(own)
  const result = await owner('workspace', home, 200, 'PUT')
  home.revision = result.revision
  assert.ok(
    result.incompatible?.find((x: { student: string }) => x.student === pupil.id)?.ids.includes(custom.id),
  )
  await owner('publication/publish', ref(own), 409)
  await put([rule('Máquina', 'equipment')], 1)
  await owner('publication/publish', ref(own), 409)
  await put([rule(custom.id)], 2)
  await owner('publication/publish', ref(own), 409)
  await put([rule('355')], 3)
  await owner('publication/publish', ref(own))
  const other = await owner('restrictions/' + workspaceId + '/' + home.data.students[1].id)
  assert.deepEqual(other.rules, [])
})

test('Desfazer dois cadastros permite manter ou remover suas exclusões e suspender outra ficha', async (t) => {
  const { owner, home, save, ref, path, put } = await setup(t)
  const { token } = await owner('publication/publish', ref())
  const removed = ['A', 'B'].map((name) => ({
    id: id(),
    name: 'Exercício próprio ' + name,
    muscle: 'Peito',
    kind: 'Força',
    equipment: 'Máquina',
    image: '',
    video: '',
  }))
  home.data.custom.push(...removed)
  await save()
  const [a, b] = removed.map((e) => rule(e.id))
  await put([a, b])
  home.data.custom.splice(-2)
  await save()

  const urgent = rule('73')
  await put([a, b, urgent], 1)
  await owner('t/' + token, undefined, 423)
  assert.deepEqual((await owner(path)).rules, [a, b, urgent])
  await put([a, b, urgent, rule(id())], 2, 400)
  await put([a, b, b, urgent], 2, 400)
  await put([{ ...a, reason: 'Alterado' }, b, urgent], 2, 400)
  await put([a, { ...b, until: '2099-01-01' }, urgent], 2, 400)
  await put([a, { ...b, timeZone: 'UTC' }, urgent], 2, 400)
  await put([a, { ...b, kind: 'movement' }, urgent], 2, 400)
  await put([a, b, urgent], 1, 409)
  await put([b, urgent], 2)
  await put([a, b, urgent], 3, 400)
  await put([urgent], 3)
  assert.deepEqual((await owner(path)).rules, [urgent])
})
