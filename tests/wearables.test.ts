import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { mailbox } from './mailbox.mjs'
import { client, launch } from './fixture.ts'
import { block, id, newRow } from '../src/model.ts'
import { seed } from '../server/seed.ts'
import { openVault } from '../server/vault.ts'
import { exerciseHistory } from '../src/evolution.ts'

function gate() {
  let resolve!: () => void
  const promise = new Promise<void>((done) => {
    resolve = done
  })
  return { resolve, promise }
}
const day = 86400000
const consent = { source: 'simulator', authorized: true, zone: 'America/Sao_Paulo', previous: null }
async function setup(t: TestContext, enabled = true) {
  const mail = await mailbox()
  t.after(mail.stop)
  const { url, folder, stop, restart } = await launch(4040, {
    ...mail.env,
    WEARABLES_SIMULATOR: enabled ? '1' : '',
  })
  t.after(stop)
  const db = new DatabaseSync(folder + '/personal.sqlite')
  t.after(() => db.close())
  const owner = client(url),
    user = client(url),
    guest = client(url)
  await owner('register', {
    name: 'Personal',
    email: 'coach@example.org',
    password: 'teste ambiente privado',
  })
  const { workspaceId, revision } = await owner('workspace')
  const data = seed(true)
  const student = data.students[0],
    routine = block('Supino do aluno', [newRow('73', '1')])
  student.weeks[0].blocks = [routine]
  const saved = await owner('workspace', { workspaceId, revision, data }, 200, 'PUT')
  const link = await owner('publication/publish', {
    workspaceId,
    revision: saved.revision,
    student: student.id,
    block: routine.id,
    previous: 0,
  })
  const date = new Date(Date.now() - day - 2 * 3600000).toISOString().slice(0, 10)
  await guest('t/' + link.token, {
    id: id(),
    version: link.version,
    date,
    duration: 1200,
    manual: false,
    sets: [
      { row: routine.rows[0].id, set: 1, reps: '12', load: '25', actualReps: 8, feedback: { rpe: 8 } },
    ],
  })
  const path = 'student-access/' + workspaceId + '/' + student.id
  const email = 'aluna@example.org'
  const access = await owner(path, { email, previous: null })
  const ticket = { email, invite: access.invite }
  await user('portal/code', ticket)
  await user('portal/confirm', { ...ticket, code: await mail.code(0, email) })
  const root = 'portal/wearables/' + access.id
  const verify = () => ({ id: access.id, owner: workspaceId, student: student.id })
  const connect = async () => {
    const view = await user(root + '/authorize', consent)
    return { grant: view.grant.id }
  }
  return {
    mail,
    second: data.students[1],
    user,
    guest,
    owner,
    verify,
    db,
    root,
    folder,
    path,
    date,
    link,
    workspaceId,
    student,
    routine,
    access,
    url,
    connect,
    restart,
  }
}

test('Relógio exige vínculo do aluno, origem, consentimento e fuso. Exportação e exclusão são privadas', async (t) => {
  const { user, guest, owner, db, root, url, connect, access, path, link } = await setup(t)
  const anonymous = await fetch(url + '/api/' + root)
  assert.equal(anonymous.status, 401)
  assert.equal(anonymous.headers.get('cache-control'), 'no-store')
  await owner(root, undefined, 401)
  await user('portal/wearables/' + id(), undefined, 401)
  const initial = await user(root)
  assert.equal(initial.enabled, true)
  assert.equal(initial.grant, null)
  for (const bad of [
    { authorized: false },
    { source: 'unknown' },
    { zone: 'UTC-03' },
    { token: 'secret' },
    { previous: undefined },
  ])
    await user(root + '/authorize', { ...consent, ...bad }, 400)
  const key = await connect()
  await user(root + '/authorize', consent, 409)
  await guest(root + '/sync', key, 401)
  await user(root + '/sync', { grant: id() }, 409)
  const synced = await user(root + '/sync', key)
  assert.equal(synced.activities.length, 2)
  assert.equal(synced.grant.zone, consent.zone)
  const row = db.prepare('SELECT secret FROM watch_consents').get()
  assert.ok(row?.secret instanceof Uint8Array)
  assert.doesNotMatch(
    JSON.stringify(synced),
    /secret|cursor|external|latitude|heartRate|accessToken|feedback|"sets"|pm_portal/,
  )
  assert.doesNotMatch(JSON.stringify(await guest('t/' + link.token)), /simulator|watch_|wearable|external/)
  assert.doesNotMatch(JSON.stringify(await owner('workspace')), /simulator|watch_|wearable|external/)
  const exported = await user(root + '/export')
  assert.equal(exported.activities.length, 2)
  assert.ok(exported.activities[0].external)
  assert.equal(exported.source, 'simulator')
  assert.doesNotMatch(JSON.stringify(exported), /secret|token|grantId|cursor|credential|feedback/i)
  await owner(root + '/export', undefined, 401)
  await user(root + '/disconnect', { grant: id() }, 409)
  await user(root + '/disconnect', key)
  assert.equal((await user(root)).grant, null)
  assert.equal(db.prepare('SELECT count(*) n FROM watch_activities').get()?.n, 0)
  await user(root + '/sync', key, 409)
  const fresh = await connect()
  assert.notEqual(fresh.grant, key.grant)
  await user(root + '/sync', fresh)
  await user(root + '/disconnect', key, 409)
  await owner(path, { previous: access.id }, 200, 'DELETE')
  await user(root, undefined, 401)
  for (const table of ['watch_consents', 'watch_activities'])
    assert.equal(db.prepare('SELECT count(*) n FROM ' + table).get()?.n, 0)
})

test('Sessão perto da meia-noite usa o fuso escolhido. Reenvio e associação nunca criam séries ou alteram o recorde', async (t) => {
  const { user, owner, connect, root, date, link, workspaceId, student, routine, db } = await setup(t)
  const home = () => user('portal/home')
  const before = await home()
  assert.equal(before.logs.length, 1)
  const bench = exerciseHistory(before.logs)
  assert.equal(bench[0].id, '73')
  const key = await connect()
  const first = await user(root + '/sync', key)
  assert.equal(first.added, 2)
  const run = first.activities.find((a: { kind: string }) => a.kind === 'running')
  assert.equal(run.localDate, date)
  assert.ok(run.started.endsWith('Z'))
  assert.notEqual(run.started.slice(0, 10), date)
  assert.equal(run.session, null)
  assert.equal(run.suggestions.length, 1)
  assert.equal(run.suggestions[0].title, 'Supino do aluno')
  const again = await user(root + '/sync', key)
  assert.equal(again.added, 0)
  assert.deepEqual(again.activities, first.activities)
  const action = { ...key, activity: run.id, revision: run.revision, session: run.suggestions[0].id }
  await user(root + '/review', { ...action, session: '0'.repeat(64) }, 409)
  await user(root + '/review', { ...action, activity: id() }, 404)
  const approved = await user(root + '/review', action)
  assert.equal(approved.activities.find((a: { id: string }) => a.id === run.id).session, action.session)
  await user(root + '/review', action, 409)
  const after = await home()
  assert.deepEqual(after.logs, before.logs)
  assert.deepEqual(exerciseHistory(after.logs), bench)
  assert.equal(db.prepare('SELECT count(*) n FROM logs').get()?.n, 1)
  const current = await owner('workspace')
  await owner('publication/revoke', {
    workspaceId,
    revision: current.revision,
    student: student.id,
    block: routine.id,
    previous: link.version,
  })
  const redacted = await user(root)
  assert.doesNotMatch(JSON.stringify(redacted), /Supino do aluno/)
  assert.doesNotMatch(JSON.stringify(await user(root + '/export')), /Supino do aluno/)
  await user(root + '/review', { ...action, revision: action.revision + 1 }, 409)
  await user(root + '/review', { ...action, revision: action.revision + 1, session: 'skip' })
  assert.equal((await user(root)).activities.find((a: { id: string }) => a.id === run.id).dismissed, true)
})

test('Protótipo desligado impede nova permissão e preserva exportação e exclusão de vínculos existentes', async (t) => {
  const { user, root, restart, connect } = await setup(t, false)
  assert.equal((await user(root)).enabled, false)
  await user(root + '/authorize', consent, 503)
  await restart({ WEARABLES_SIMULATOR: '1' })
  const key = await connect()
  await user(root + '/sync', key)
  await restart({ WEARABLES_SIMULATOR: '' })
  await user(root + '/sync', key, 503)
  assert.equal((await user(root + '/export')).activities.length, 2)
  await user(root + '/disconnect', key)
  assert.equal((await user(root)).grant, null)
})

const reject = (status: number, message: string): never => {
  throw Object.assign(Error(message), { status })
}
test('Desvincular durante o segundo lote descarta a resposta atrasada, inclusive após nova permissão', async (t) => {
  const { db, verify, folder, user, root, connect } = await setup(t)
  const { watchStore } = await import('../server/wearables.ts')
  const { grant } = await connect()
  const vault = openVault(db, folder)
  const entered = gate(),
    exit = gate()
  const started = new Date(Date.now() - day).toISOString()
  const first = { external: 'external-1', kind: 'walking', duration: 1300, started }
  const source = {
    async authorize() {
      return 'fixture-secret'
    },
    async revoke() {},
    async read(_key: string, cursor: string | null) {
      if (cursor === null) return { items: [first, first], cursor: '1', more: true }
      entered.resolve()
      await exit.promise
      return { items: [{ ...first, external: 'external-2' }], cursor: '2', more: false }
    },
  }
  const store = watchStore(db, vault, source, reject)
  const sync = store.sync(verify, grant)
  await entered.promise
  assert.equal(db.prepare('SELECT count(*) n FROM watch_activities').get()?.n, 1)
  await user(root + '/disconnect', { grant })
  const replacement = await connect()
  exit.resolve()
  await assert.rejects(sync, { status: 409 })
  assert.equal((await user(root)).grant.id, replacement.grant)
  assert.equal(db.prepare('SELECT count(*) n FROM watch_activities').get()?.n, 0)
})

test('Perda de autorização, resposta malformada e expiração impedem novas importações', async (t) => {
  const { user, root, db, verify, folder, connect } = await setup(t)
  const { watchStore } = await import('../server/wearables.ts')
  const { grant } = await connect()
  await user(root + '/sync', { grant })
  let lost = false
  const source = {
    async authorize() {
      return 'secret'
    },
    async revoke() {},
    async read() {
      return lost
        ? { denied: true }
        : {
            items: [{ external: 'bad', kind: 'walking', duration: -1, started: 'amanhã', heartRate: 70 }],
            cursor: 'bad',
            more: false,
          }
    },
  }
  const store = watchStore(db, openVault(db, folder), source, reject)
  await assert.rejects(store.sync(verify, grant), { status: 502 })
  lost = true
  await assert.rejects(store.sync(verify, grant), { status: 403 })
  assert.equal(db.prepare('SELECT secret FROM watch_consents').get()?.secret, null)
  await user(root + '/sync', { grant }, 403)
  assert.equal((await user(root)).grant.lost, true)
  const renewed = await user(root + '/authorize', { ...consent, previous: grant })
  assert.notEqual(renewed.grant.id, grant)
  db.prepare('UPDATE watch_consents SET expires=?').run(Date.now() - 1)
  await user(root + '/sync', { grant: renewed.grant.id }, 403)
  assert.equal((await user(root + '/export')).activities.length, 2)
  db.prepare('UPDATE watch_consents SET expires=?').run(Date.now() - 31 * day)
  assert.equal((await user(root)).grant, null)
  assert.equal(db.prepare('SELECT count(*) n FROM watch_activities').get()?.n, 0)
})
test('Renovar em outro fuso preserva o dia e a associação já confirmada. O mesmo treino não recebe duas atividades', async (t) => {
  const { user, root, db, date, connect } = await setup(t)
  const key = await connect()
  const { activities } = await user(root + '/sync', key)
  const first = activities.find((a: { kind: string }) => a.kind === 'running')
  const other = activities.find((a: { kind: string }) => a.kind === 'walking')
  const session = first.suggestions[0].id
  await user(root + '/review', { ...key, activity: first.id, revision: 1, session })
  await user(root + '/review', { ...key, activity: other.id, revision: 1, session }, 409)
  db.prepare('UPDATE watch_consents SET expires=?').run(Date.now() - 1)
  const renewed = await user(root + '/authorize', { ...consent, zone: 'UTC', previous: key.grant })
  const kept = renewed.activities.find((a: { id: string }) => a.id === first.id)
  assert.equal(kept.localDate, date)
  assert.equal(kept.zone, consent.zone)
  assert.equal(kept.session, session)
  assert.equal(
    (await user(root + '/export')).activities.find((a: { kind: string }) => a.kind === 'running').zone,
    consent.zone,
  )
  assert.equal((await user(root + '/sync', { grant: renewed.grant.id })).added, 0)
})
test('A sessão é reconferida depois de consultar a origem. Sair durante a leitura impede a gravação', async (t) => {
  const { db, verify, folder, connect } = await setup(t)
  const { watchStore } = await import('../server/wearables.ts')
  const { grant } = await connect()
  let active = true
  const live = () => (active ? verify() : reject(401, 'Sessão encerrada'))
  const source = {
    async authorize() {
      return 'fixture'
    },
    async read() {
      active = false
      return {
        items: [
          {
            external: 'one',
            started: new Date(Date.now() - day).toISOString(),
            kind: 'running',
            duration: 55,
          },
        ],
        cursor: '1',
        more: false,
      }
    },
    async revoke() {},
  }
  const store = watchStore(db, openVault(db, folder), source, reject)
  await assert.rejects(store.sync(live, grant), { status: 401 })
  assert.equal(db.prepare('SELECT count(*) n FROM watch_activities').get()?.n, 0)
  assert.equal(db.prepare('SELECT last_sync FROM watch_consents').get()?.last_sync, null)
})
test('A mesma origem em dois vínculos isola as atividades, as sugestões e o direito de apagar', async (t) => {
  const { user, owner, mail, second, db, workspaceId, root, url, connect } = await setup(t)
  const firstKey = await connect()
  const first = await user(root + '/sync', firstKey)
  const other = client(url)
  const email = 'segundo@example.org'
  const access = await owner('student-access/' + workspaceId + '/' + second.id, { email, previous: null })
  const ticket = { email, invite: access.invite }
  await other('portal/code', ticket)
  await other('portal/confirm', { ...ticket, code: await mail.code(1, email) })
  const alternate = 'portal/wearables/' + access.id
  const key = { grant: (await other(alternate + '/authorize', consent)).grant.id }
  const result = await other(alternate + '/sync', key)
  assert.equal(result.added, 2)
  assert.equal(result.activities[0].suggestions.length, 0)
  assert.equal(db.prepare('SELECT count(*) n FROM watch_activities').get()?.n, 4)
  assert.notEqual(first.activities[0].id, result.activities[0].id)
  await user(alternate + '/export', undefined, 401)
  await other(root + '/disconnect', firstKey, 401)
  await other(
    alternate + '/review',
    { ...key, activity: first.activities[0].id, session: 'skip', revision: 1 },
    404,
  )
  await other(alternate + '/disconnect', key)
  assert.deepEqual((await user(root)).activities, first.activities)
})
