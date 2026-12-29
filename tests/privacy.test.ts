import { compileSteps } from '../src/techniques.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, existsSync } from 'node:fs'
import { unzipSync, strFromU8 } from 'fflate'
import { launch } from './fixture.ts'
import { seed } from '../server/seed.ts'
import { id, today } from '../src/model.ts'
import type { PilotAction } from '../src/pilotModel.ts'

function client(url: string) {
  let cookie = ''
  return async (path: string, body?: unknown, status = 200, method = body ? 'POST' : 'GET') => {
    const res = await fetch(url + '/api/' + path, {
      method,
      headers: {
        cookie,
        'X-Personal-Max': '1',
        ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body instanceof FormData ? body : JSON.stringify(body),
    })
    if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie')!.split(';')[0]
    assert.equal(res.status, status, path + ' ' + res.status)
    assert.equal(res.headers.get('cache-control'), 'no-store')
    if (res.headers.get('content-type')?.startsWith('application/zip')) {
      assert.match(res.headers.get('content-disposition')!, /^attachment;/)
      return unzipSync(new Uint8Array(await res.arrayBuffer()))
    }
    return res.json()
  }
}
test('Privacidade, arquivos e exclusão de contas', async (t) => {
  const { url, folder, stop } = await launch(3926)
  t.after(stop)
  const db = new DatabaseSync(folder + '/personal.sqlite')
  t.after(() => db.close())
  const trainer = client(url),
    teacher = client(url),
    third = client(url),
    guest = client(url)
  const current = 'senha exclusiva de teste'
  const login = { name: 'Pessoa responsável', email: 'principal@example.com', password: current }
  const { code } = await trainer('register', login)
  const second = { name: 'Outro professor', email: 'secundario@example.com', password: current }
  await teacher('register', second)
  await third('register', { ...second, email: 'terceiro@example.com' })
  const { workspaceId } = await trainer('workspace')
  const path = 'privacy/' + workspaceId
  const w = seed(true, login.name)
  w.payment = { method: 'pix', value: 'chave_financeira' }
  const [one, two] = w.students
  two.name = 'Pessoa fora do recorte'
  one.invoices = [{ id: id(), amount: 12500, due: today(), plan: 'Individual', paid: '' }]
  async function upload() {
    const f = new FormData()
    f.set('file', new Blob([readFileSync('public/people/1.jpg')], { type: 'image/jpeg' }), 'foto.jpg')
    return (await trainer('upload', f)).image
  }
  const photo = await upload()
  one.photo = photo
  two.photo = await upload()
  const b = one.weeks[0].blocks[0]
  b.techniques = [
    { kind: 'Drop-set', rows: [b.rows[0].id], transition: 5, rest: 60, drops: [{ load: '20', reps: '8' }] },
  ]
  const { revision } = await trainer('workspace', { workspaceId, revision: 1, data: w }, 200, 'PUT')
  const { token, version } = await trainer('publication/publish', {
    workspaceId,
    revision,
    block: b.id,
    student: one.id,
    previous: 0,
  })
  const sets = compileSteps(b).map((step) => ({
    ...step,
    actualReps: 8,
    feedback: { rpe: 8, difficulty: 'Difícil', discomfort: true },
  }))
  const link = 't/' + token + '?executor=2'
  await guest(link, { sets, manual: false, date: today(), version, id: id(), duration: 1300 })
  const assessmentPath = 'assessments/' + workspaceId + '/' + one.id
  const input = {
    date: today(),
    values: { weight: 77 },
    routine: 'rotina privada',
    notes: '',
    method: '',
    limits: '',
  }
  const record = await trainer(assessmentPath, input)
  await trainer('assessments/' + workspaceId + '/' + two.id, { ...input, routine: 'outra rotina' })
  const f = new FormData()
  f.set('authorized', 'yes')
  f.set('previous', '')
  f.set('photo', new Blob([readFileSync('public/icon-192.png')], { type: 'image/png' }), 'teste.png')
  await trainer(assessmentPath + '/' + record.id + '/photos/front', f)
  await trainer('studios', { name: 'Estúdio principal' })
  const invitation = await trainer('studios/invites', {
    email: second.email,
    grants: [{ role: 'publish', student: one.id }],
  })
  await teacher('studios/join', { code: invitation.code })
  const own = await teacher('workspace')
  const ownData = seed(true, second.name)
  own.data = ownData
  await teacher('workspace', own, 200, 'PUT')
  const ownStudent = ownData.students[0]
  await teacher('studios', { name: 'Outro estúdio' })
  const invite = await teacher('studios/invites', {
    email: login.email,
    grants: [{ role: 'edit', student: ownStudent.id }],
  })
  await trainer('studios/join', { code: invite.code })
  const joined = (await trainer('studios')).joined[0].id
  const shared = 'studios/joined/' + joined + '/students/' + ownStudent.id
  const sharedPlan = await trainer(shared)
  sharedPlan.weeks[0].blocks[0].note = 'Mantido no outro estúdio'
  await trainer(shared, { weeks: sharedPlan.weeks, stamp: sharedPlan.stamp }, 200, 'PUT')
  const request = { scope: 'student', student: one.id, current, revision, photos: false, files: false }
  const download = path + '/export'
  await trainer('pilot/' + workspaceId, {
    action: 'shareTest',
    consent: true,
    version: 1,
    result: {
      assemblyMs: 209000,
      firstSetMs: 9000,
      baselineSeconds: null,
      wrongRecipient: false,
      obstacle: null,
    },
  })
  const state = await trainer(path)
  assert.equal(state.mailEnabled, false)
  assert.equal(state.impact.photos, 1)
  assert.equal(state.impact.joined, 1)
  assert.equal(state.impact.uploads, 2)
  await t.test('Confere a titularidade, revisão e autenticação novamente', async () => {
    await guest(path, undefined, 401)
    await guest('demo', {})
    await guest('privacy/' + (await guest('workspace')).workspaceId, undefined, 403)
    await trainer('mail/verify', { workspaceId }, 503)
    await guest('mail/request', { email: login.email }, 503)
    await teacher(path, undefined, 403)
    await teacher(download, request, 403)
    await trainer(download, { ...request, current: 'senha incorreta' }, 401)
    await trainer(download, { ...request, revision: 1 }, 409)
    await trainer(download, { ...request, student: ownStudent.id }, 404)
    await trainer(download, { ...request, scope: 'account' }, 400)
    const outside = await third('workspace')
    outside.data.trainer.photo = photo
    await third('workspace', outside, 400, 'PUT')
  })
  await t.test(
    'ZIP individual exclui colegas, e-mails, chaves, endereços, fotos opcionais e dados de outros alunos',
    async () => {
      const zip = await trainer(download, request)
      assert.equal(zip['piloto.json'], undefined)
      const session = JSON.parse(strFromU8(zip['sessoes/1.json']))
      assert.equal(session.sets[0].feedback.discomfort, true)
      assert.equal(session.sets[1].stage, 2)
      assert.equal(session.sets[1].technique, 'Drop-set')
      assert.deepEqual(
        JSON.parse(strFromU8(zip['publicacoes/1.json'])).sheet.block.techniques,
        b.techniques,
      )
      assert.equal(session.privateFeedback, undefined)
      const text = Object.values(zip)
        .map((v) => strFromU8(v as Uint8Array))
        .join('\n')
      for (const good of [one.name, 'rotina privada', 'Individual', '12500', 'Supino reto'])
        assert.ok(text.includes(good), good)
      for (const secret of [
        login.email,
        second.email,
        token,
        code,
        current,
        'chave_financeira',
        two.name,
        'outra rotina',
        two.photo,
        invitation.code,
        'Mantido no outro estúdio',
      ])
        assert.ok(!text.includes(secret))
      assert.equal(
        Object.keys(zip).some((k) => k.endsWith('.webp')),
        false,
      )
      assert.ok(zip['publicacoes/1.json'] && zip['sessoes/1.json'])
      const withMedia = await trainer(download, { ...request, photos: true, files: true })
      assert.ok(withMedia[photo.slice(1)])
      assert.equal(withMedia[two.photo.slice(1)], undefined)
      assert.equal(strFromU8(withMedia['avaliacoes/1-front.webp'].slice(8, 12)), 'WEBP')
    },
  )
  await t.test(
    'ZIP da conta contém todos os alunos próprios e omite credenciais e fichas de outros estúdios',
    async () => {
      const zip = await trainer(download, {
        scope: 'account',
        revision,
        current,
        photos: true,
        files: true,
      })
      const text = Object.keys(zip)
        .filter((k) => k.endsWith('.json'))
        .map((k) => strFromU8(zip[k]))
        .join('\n')
      for (const good of [two.name, login.email, 'outra rotina', second.email, 'chave_financeira'])
        assert.ok(text.includes(good), good)
      for (const secret of [
        token,
        code,
        current,
        invitation.code,
        'Mantido no outro estúdio',
        String(db.prepare('SELECT hash FROM owners WHERE id=?').get(workspaceId)!.hash),
      ])
        assert.ok(!text.includes(secret))
      assert.ok(zip[two.photo.slice(1)])
      const pilot = JSON.parse(strFromU8(zip['piloto.json']))
      assert.equal(pilot.subscription.active, 'free')
      assert.equal(pilot.fieldResult.assemblyMs, 209000)
    },
  )
  const confirm = { current, email: login.email, confirm: true, confirmation: state.confirmation }
  await t.test('Recusa confirmação incompleta, conta trocada e totais desatualizados', async () => {
    await teacher(path, confirm, 403, 'DELETE')
    await trainer(path, { ...confirm, confirm: false }, 400, 'DELETE')
    await trainer(path, { ...confirm, email: second.email }, 400, 'DELETE')
    await trainer(path, { ...confirm, current: 'errado aqui' }, 401, 'DELETE')
    await trainer(assessmentPath, input)
    await trainer(path, confirm, 409, 'DELETE')
    assert.ok(await guest(link))
    assert.equal((await fetch(url + photo)).status, 200)
  })
  await t.test(
    'A exclusão é transacional, remove arquivos e acessos sem apagar fichas de outros responsáveis',
    async () => {
      const live = await trainer('workspace')
      live.data.students = live.data.students.filter((s: { id: string }) => s.id !== two.id)
      await trainer('workspace', live, 200, 'PUT')
      assert.equal((await fetch(url + two.photo)).status, 404)
      assert.equal((await fetch(url + photo)).status, 200)
      confirm.confirmation = (await trainer(path)).confirmation
      const session = client(url)
      await session('login', login)
      await trainer(path, confirm, 200, 'DELETE')
      assert.equal(await trainer('workspace'), null)
      assert.equal(await session('workspace'), null)
      await guest(link, undefined, 404)
      assert.equal((await fetch(url + photo)).status, 404)
      assert.ok(!existsSync(folder + photo))
      assert.equal((await teacher('studios')).members.length, 0)
      assert.equal((await teacher('studios')).joined.length, 0)
      assert.equal(
        (await teacher('workspace')).data.students[0].weeks[0].blocks[0].note,
        'Mantido no outro estúdio',
      )
      for (const table of [
        'sessions',
        'field_results',
        'assessments',
        'assessment_photos',
        'logs',
        'links',
        'events',
        'recovery',
        'media_owners',
        'studios',
        'team_activity',
        'verified_email',
      ])
        assert.equal(
          db.prepare('SELECT 1 FROM ' + table + ' WHERE owner=?').get(workspaceId),
          undefined,
          table,
        )
      assert.equal(db.prepare('SELECT 1 FROM team_activity WHERE teacher=?').get(workspaceId), undefined)
      assert.equal(db.prepare('SELECT 1 FROM permissions').get(), undefined)
      assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0)
      await trainer('login', login, 401)
      await trainer('recover', { email: login.email, password: current, code }, 401)
    },
  )
})

test('Aulas novas invalidam a confirmação de exclusão do titular e do professor', async (t) => {
  const { url, stop } = await launch(3926)
  t.after(stop)
  const owner = client(url)
  const teacher = client(url)
  const current = 'senha da agenda de teste'
  const register = async (user: ReturnType<typeof client>, email: string) => {
    await user('register', { name: 'Professor', email, password: current })
    const { workspaceId, revision } = await user('workspace')
    const path = 'privacy/' + workspaceId
    return {
      workspaceId,
      revision,
      details: () => user(path),
      remove: (confirmation: string, status: number) =>
        user(path, { current, email, confirm: true, confirmation }, status, 'DELETE'),
    }
  }
  const studio = await register(owner, 'studio@example.org')
  const email = 'professor@example.org'
  const external = await register(teacher, email)
  const data = seed(true)
  const student = data.students[0].id
  const { workspaceId, revision } = studio
  const calendar = 'calendar/' + workspaceId
  await owner('workspace', { workspaceId, revision, data }, 200, 'PUT')
  await owner('studios', { name: 'Estúdio de teste' })
  const { code } = await owner('studios/invites', { email, grants: [{ student, role: 'edit' }] })
  await teacher('studios/join', { code })
  const member = (await owner('studios')).members[0].id
  const slot = { student, local: '2038-01-01T15:00', zone: 'UTC', minutes: 45 }
  const before = await studio.details()
  const outside = await external.details()
  await owner(calendar, { ...slot, member: null })
  await studio.remove(before.confirmation, 409)
  assert.equal((await studio.details()).impact.lessons, 1)
  assert.equal((await external.details()).confirmation, outside.confirmation)
  const series = await owner(calendar, { ...slot, member, local: '2038-01-01T16:00', until: '2038-01-15' })
  await external.remove(outside.confirmation, 409)
  assert.equal((await external.details()).impact.assigned, 3)
  for (const [i, action] of ['cancel', 'confirm'].entries()) {
    const lesson = series.events[i]
    await owner(
      calendar + '/' + lesson.id,
      { revision: lesson.revision, action, scope: 'one' },
      200,
      'PATCH',
    )
  }
  const after = await external.details()
  assert.equal(after.impact.assigned, 2)
  assert.equal(after.impact.lessons, 0)
  const zip = await teacher('privacy/' + external.workspaceId + '/export', {
    scope: 'account',
    current,
    revision: after.revision,
    files: false,
    photos: false,
  })
  assert.deepEqual(JSON.parse(strFromU8(zip['agenda.json'])), [])
  assert.ok(zip['lembretes.json'])
  const assignments = JSON.parse(strFromU8(zip['agenda-professor.json']))
  assert.equal(assignments.length, 3)
  for (const lesson of assignments)
    assert.deepEqual(Object.keys(lesson).sort(), ['finish', 'start', 'status', 'zone'])
  const own = await studio.details()
  assert.equal(own.impact.lessons, 4)
  assert.equal(own.impact.assigned, 0)
  await external.remove(after.confirmation, 200)
  assert.deepEqual(
    (await owner(calendar)).events.map((lesson: { status: string }) => lesson.status),
    ['scheduled', 'cancelled', 'cancelled', 'cancelled'],
  )
})

test('A cópia da conta separa a retirada da pesquisa e a do teste de montagem', async (t) => {
  const { url, stop, folder } = await launch(4159)
  t.after(stop)
  const trainer = client(url)
  const current = 'senha fictícia de validação'
  const email = 'pesquisa@example.org'
  await trainer('register', { name: 'Personal', email, password: current })
  const { workspaceId } = await trainer('workspace')
  const pilot = 'pilot/' + workspaceId
  const privacy = 'privacy/' + workspaceId
  const change = async (action: PilotAction) =>
    trainer(pilot, { ...action, version: (await trainer(pilot)).subscription.version })
  const exported = async () => {
    const zip = await trainer(privacy + '/export', {
      revision: (await trainer('workspace')).revision,
      scope: 'account',
      current,
      photos: false,
      files: false,
    })
    return JSON.parse(strFromU8(zip['piloto.json']))
  }
  const share: PilotAction = {
    action: 'shareTest',
    consent: true,
    result: {
      assemblyMs: 83000,
      firstSetMs: 8500,
      baselineSeconds: null,
      wrongRecipient: false,
      obstacle: null,
    },
  }
  const data = seed(true)
  async function research() {
    await change({ action: 'metrics', enabled: true })
    const { revision } = await trainer('workspace')
    await trainer('workspace', { workspaceId, revision, data }, 200, 'PUT')
    await change({ action: 'feedback', answer: 'maybe' })
    const record = await exported()
    assert.ok(record.subscription.consent)
    assert.equal(record.subscription.feedback, 'maybe')
    assert.ok(record.metrics.some((m: { signal: string }) => m.signal === 'draft'))
    return record
  }

  await research()
  await change(share)
  const both = await exported()
  assert.equal(both.fieldResult.assemblyMs, share.result.assemblyMs)
  await change({ action: 'metrics', enabled: false })
  const onlyTest = await exported()
  assert.equal(onlyTest.subscription.consent, null)
  assert.equal(onlyTest.subscription.feedback, null)
  assert.deepEqual(onlyTest.metrics, [])
  assert.deepEqual(onlyTest.fieldResult, both.fieldResult)

  data.students[0].weeks[0].blocks[0].note = 'Segunda atividade'
  const again = await research()
  assert.deepEqual(again.fieldResult, both.fieldResult)
  await change({ action: 'removeTest' })
  const onlyResearch = await exported()
  assert.equal(onlyResearch.fieldResult, null)
  assert.equal(onlyResearch.subscription.consent, again.subscription.consent)
  assert.equal(onlyResearch.subscription.feedback, again.subscription.feedback)
  assert.deepEqual(onlyResearch.metrics, again.metrics)

  await change(share)
  const db = new DatabaseSync(folder + '/personal.sqlite', { readOnly: true })
  t.after(() => db.close())
  const queries = ['pilot', 'pilot_usage', 'field_results'].map((table) =>
    db.prepare('SELECT 1 FROM ' + table + ' WHERE owner=?'),
  )
  for (const query of queries) assert.ok(query.get(workspaceId))
  const { confirmation } = await trainer(privacy)
  await trainer(privacy, { current, email, confirm: true, confirmation }, 200, 'DELETE')
  for (const query of queries) assert.equal(query.get(workspaceId), undefined)
})
