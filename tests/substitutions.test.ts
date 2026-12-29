import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { strFromU8, unzipSync } from 'fflate'
import { seed } from '../server/seed.ts'
import { block, cloneBlock, id, newRow, today, week, type Exercise } from '../src/model.ts'
import { exerciseHistory } from '../src/evolution.ts'
import { client, launch } from './fixture.ts'

const option = (exercise: string) => ({ exercise, load: '12,5', reps: '8' })
const row = (...ids: string[]) => ({
  ...newRow('73', '2', '10', '40', '60'),
  alternatives: ids.map(option),
})
const custom = (name: string) => ({
  id: id(),
  name,
  muscle: 'Peito',
  equipment: 'Banco',
  kind: 'Força',
  image: '',
  video: '',
})

test('A opção de outra linha, ficha, versão ou pessoa não autoriza uma troca', async (t) => {
  const { url, stop } = await launch(3940)
  t.after(stop)
  const owner = client(url),
    guest = client(url)
  await owner('demo', {})
  const home = await owner('workspace')
  const [ana, bruno] = home.data.students
  const first = row('75', '1694')
  const last = newRow('73', '1', '10', '40')
  const a = block('Ficha A', [first, last])
  const b = block('Ficha B', [row('537')])
  const c = block('Outro aluno', [row('1660')])
  ana.weeks = [week([a, b])]
  bruno.weeks = [week([c])]
  const save = async () => {
    home.revision = (await owner('workspace', home, 200, 'PUT')).revision
  }
  await save()
  const publication = (student: string, block: string, previous = 0) => ({
    workspaceId: home.workspaceId,
    revision: home.revision,
    student,
    block,
    previous,
  })
  const { token, version } = await owner('publication/publish', publication(ana.id, a.id))
  const other = await owner('publication/publish', publication(ana.id, b.id))
  await owner('publication/publish', publication(bruno.id, c.id))
  const path = 't/' + token
  const sets = [
    {
      row: first.id,
      set: 1,
      alternative: '75',
      reps: '999',
      load: '12,5',
      actualReps: 8,
      feedback: { rpe: 7 },
    },
    { row: first.id, set: 2, alternative: '75', reps: '999', load: '11', actualReps: 7 },
    { row: last.id, set: 1, reps: '10', load: '40', actualReps: 10 },
  ]
  const log = {
    version,
    sets,
    date: today(),
    duration: 180,
    id: id(),
    manual: false,
    prescribed: { [first.id]: 'forjado' },
    names: { [first.id]: 'forjado' },
  }
  const replace = (alternative?: string) => ({
    ...log,
    sets: sets.map((s) => (s.row === first.id ? { ...s, alternative } : s)),
  })
  await guest(path, log)
  await guest(path, log)
  await guest(path, replace('537'), 400)
  await guest(path, replace('1660'), 400)
  await guest(path, replace('73'), 400)
  await guest(path, { ...log, version: other.version }, 409)
  await guest(path, { ...log, manual: true }, 400)
  for (const [i, alternative] of [
    [0, undefined],
    [1, undefined],
    [1, '1694'],
    [2, '75'],
  ] as const) {
    const altered = sets.map((s, j) => (i === j ? { ...s, alternative } : s))
    await guest(path, { ...log, sets: altered }, 400)
  }
  const { sheet, logs } = await guest(path)
  assert.deepEqual(sheet.block.rows[0].alternatives, first.alternatives)
  assert.deepEqual(sheet.library.map((x: Exercise) => x.id).sort(), ['1694', '73', '75'])
  assert.equal(sheet.library.find((x: Exercise) => x.id === '75').equipment, 'Halteres')
  assert.equal(logs.length, 1)
  assert.equal(logs[0].sets[0].feedback, undefined)
  assert.equal(logs[0].student, undefined)
  assert.equal(logs[0].names[first.id], 'Supino reto com halteres')
  assert.equal(logs[0].sets[0].reps, '8')
  assert.deepEqual(logs[0].prescribed[first.id], {
    exercise: '73',
    name: 'Supino reto com barra',
    load: '40',
    reps: '10',
  })
  assert.equal(logs[0].prescribed[last.id], undefined)
  const current = await owner('workspace')
  assert.equal(current.logs[0].sets[0].feedback.rpe, 7)
  const history = exerciseHistory(current.logs)
  assert.deepEqual(
    history.map((s) => [s.id, s.points.map((p) => p.volume)]),
    [
      ['75', [177]],
      ['73', [400]],
    ],
  )

  // Uma aba offline conserva a versão iniciada, mesmo após uma segunda publicação.
  first.alternatives = [option('537')]
  await save()
  assert.equal((await guest(path)).sheet.block.rows[0].alternatives[0].exercise, '75')
  const next = await owner('publication/publish', publication(ana.id, a.id, version))
  await guest(path, { ...log, id: id(), version: next.version }, 400)
  await guest(path, { ...log, id: id() })
  await guest(path, { ...replace(), id: id(), version: next.version })
  const interrupted = {
    ...log,
    id: id(),
    interrupted: true,
    sets: [{ ...sets[0], feedback: { discomfort: true } }],
  }
  await guest(path, interrupted)
  const after = await owner('workspace')
  assert.equal(after.logs.length, 3)
  assert.equal(after.logs[0].exercises[first.id], '73')
  assert.equal(after.logs[0].sets[0].reps, '10')
  assert.equal(after.logs[1].exercises[first.id], '75')
  assert.equal(after.interruptions[0].exercises[first.id], '75')
  const [interruptedMovement] = exerciseHistory(after.interruptions)
  assert.equal(interruptedMovement.points[0].prescribed?.[first.id].name, 'Supino reto com barra')
  assert.equal(interruptedMovement.points[0].volume, null)
  assert.equal(interruptedMovement.points[0].discomfort, true)
  assert.equal((await guest(path)).logs.length, 3)
  await owner('publication/revoke', publication(ana.id, a.id, next.version))
  await guest(path, log, 404)
  await guest(path, undefined, 404)
})

test('Rascunhos e modelos aceitam até três opções completas e distintas só em linhas simples', async (t) => {
  const { url, stop } = await launch(3940)
  t.after(stop)
  const owner = client(url)
  await owner('demo', {})
  const home = await owner('workspace')
  const first = row('75', '537', '1694')
  const b = block('Limites', [first])
  home.data.students[0].weeks = [week([b])]
  const valid = first.alternatives
  const rejected = () => owner('workspace', home, 400, 'PUT')
  for (const options of [
    [...valid, option('1660')],
    [option('73')],
    [option('75'), option('75')],
    [option(id())],
    [{ ...option('75'), reps: '  ' }],
    [{ ...option('75'), load: '5,' }],
    [{ ...option('75'), image: '/uploads/abc.webp' }],
  ]) {
    first.alternatives = options
    await rejected()
  }
  first.alternatives = valid
  b.techniques = [
    { kind: 'Drop-set', rows: [first.id], transition: 0, rest: 10, drops: [{ load: '20', reps: '8' }] },
  ]
  await rejected()
  delete b.techniques
  b.rows.push({ ...first })
  await rejected()
  b.rows.pop()
  home.data.templates.push(block('Modelo', [row(id())]))
  await rejected()
  home.data.templates.pop()
  // Um cadastro próprio com o mesmo ID mudaria a mídia e o nome no histórico.
  home.data.custom = [{ ...custom('Cadastro ambíguo'), id: '75' }]
  await rejected()
  home.data.custom = [{ ...custom('Arquivo de outra conta'), image: '/uploads/' + id() + '.webp' }]
  first.alternatives = [option(home.data.custom[0].id)]
  await rejected()
  home.data.custom = []
  first.alternatives = valid
  await owner('workspace', home, 200, 'PUT')
  const stored = (await owner('workspace')).data.students[0].weeks[0].blocks[0]
  assert.deepEqual(stored.rows[0].alternatives, valid)
})

test('Duplicar uma ficha mantém as autorizações independentes da origem', () => {
  const original = row('75')
  const copy = cloneBlock(block('Original', [original]))
  const [duplicate] = copy.rows
  assert.notEqual(duplicate.id, original.id)
  duplicate.alternatives![0].load = '15'
  assert.equal(original.alternatives[0].load, '12,5')
})

test('A equipe, a exportação e a exclusão respeitam os limites da ficha e das mídias próprias', async (t) => {
  const { url, stop, folder } = await launch(3940)
  t.after(stop)
  const owner = client(url),
    teammate = client(url),
    guest = client(url)
  const current = 'senha de teste'
  const login = { email: 'a@example.com', password: current, name: 'Responsável' }
  await owner('register', login)
  await teammate('register', { ...login, email: 'b@example.com' })
  const home = await owner('workspace')
  const data = seed(true)
  const [one, two] = data.students
  const allowed = custom('Alternativa com banco'),
    hidden = custom('Privado de outro aluno')
  data.custom = [allowed, hidden]
  const first = row(allowed.id)
  const a = block('Ficha A', [first])
  one.weeks = [week([a])]
  two.weeks = [week([block('Ficha secreta', [row(hidden.id)])])]
  const { revision } = await owner('workspace', { ...home, data }, 200, 'PUT')
  await owner('studios', { name: 'Equipe' })
  const { code } = await owner('studios/invites', {
    email: 'b@example.com',
    grants: [{ student: one.id, role: 'edit' }],
  })
  await teammate('studios/join', { code })
  const path = 'studios/joined/' + (await teammate('studios')).joined[0].id + '/students/' + one.id
  const { custom: shared, weeks, stamp } = await teammate(path)
  assert.deepEqual(shared, [allowed])
  weeks[0].blocks[0].rows[0].alternatives = [option(hidden.id)]
  await teammate(path, { weeks, stamp }, 400, 'PUT')
  const publication = { workspaceId: home.workspaceId, revision, student: one.id, block: a.id, previous: 0 }
  await teammate('publication/publish', publication, 409)
  const { token, version } = await owner('publication/publish', publication)
  const link = 't/' + token
  const sets = [1, 2].map((set) => ({ row: first.id, set, alternative: allowed.id, reps: '8', load: '10' }))
  await guest(link, { id: id(), version, sets, duration: 100, manual: false, date: today() })
  assert.ok(!JSON.stringify(await guest(link)).includes(hidden.id))
  const headers = { 'X-Personal-Max': '1', 'Content-Type': 'application/json' }
  const session = await fetch(url + '/api/login', { method: 'POST', headers, body: JSON.stringify(login) })
  const response = await fetch(url + '/api/privacy/' + home.workspaceId + '/export', {
    method: 'POST',
    headers: { ...headers, cookie: session.headers.get('set-cookie')!.split(';')[0] },
    body: JSON.stringify({
      scope: 'student',
      student: one.id,
      revision,
      current,
      photos: false,
      files: false,
    }),
  })
  assert.equal(response.status, 200)
  const zip = unzipSync(new Uint8Array(await response.arrayBuffer()))
  assert.ok(JSON.parse(strFromU8(zip['exercicios.json'])).some((e: Exercise) => e.id === allowed.id))
  assert.ok(Object.values(zip).every((v) => !strFromU8(v).includes(hidden.id)))
  const saved = JSON.parse(strFromU8(zip['sessoes/1.json']))
  assert.equal(saved.exercises[first.id], allowed.id)
  assert.equal(saved.prescribed[first.id].exercise, '73')
  await owner('publication/revoke', { ...publication, previous: version })
  data.students.shift()
  await owner('workspace', { ...home, data, revision }, 200, 'PUT')
  const db = new DatabaseSync(folder + '/personal.sqlite')
  t.after(() => db.close())
  for (const table of ['logs', 'events', 'links']) {
    assert.equal(db.prepare('SELECT 1 FROM ' + table + ' WHERE student=?').get(one.id), undefined)
  }
  await guest(link, undefined, 404)
  await teammate(path, undefined, 403)
})
