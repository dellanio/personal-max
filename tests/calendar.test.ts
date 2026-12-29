import { test } from 'node:test'
import express from 'express'
import { once } from 'node:events'
import { calendar } from '../server/calendar.ts'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { unzipSync, strFromU8 } from 'fflate'
import { client, launch } from './fixture.ts'
import { seed } from '../server/seed.ts'
import { mailbox } from './mailbox.mjs'
import type { Appointment } from '../src/calendar.ts'
const password = 'senha de teste agenda'
const account = async (api: ReturnType<typeof client>, email: string, name: string) => {
  await api('register', { name, email, password })
  const { workspaceId } = await api('workspace'),
    data = seed(true)
  data.trainer.name = name
  const { revision } = await api('workspace', { data, revision: 1, workspaceId }, 200, 'PUT')
  return {
    workspaceId,
    data,
    revision,
    student: data.students[0].id,
    other: data.students[1].id,
    route: 'calendar/' + workspaceId,
  }
}
test('Agenda transacional, sobreposições, recorrências locais, revisões e presença', async (t) => {
  const { url, stop, folder } = await launch(4008)
  t.after(stop)
  const db = new DatabaseSync(folder + '/personal.sqlite')
  t.after(() => db.close())
  const owner = client(url),
    outsider = client(url)
  const { student, other, route, workspaceId, data, revision } = await account(
    owner,
    'admin@example.org',
    'Renata',
  )
  await account(outsider, 'externo@example.org', 'Outro')
  const slot = { student, member: null, local: '2030-03-03T10:00', minutes: 60, zone: 'America/New_York' }
  await outsider(route, undefined, 403)
  await outsider(route, slot, 403)
  await owner(route, { ...slot, student: 'absent' }, 404)
  await owner(route, { ...slot, zone: 'Brasil/inválido' }, 400)
  await owner(route, { ...slot, local: '2030-03-10T02:30' }, 400)
  await owner(route, { ...slot, local: '2030-11-03T01:30' }, 400)
  await owner(route, { ...slot, local: '2030-02-31T12:00' }, 400)
  await owner(route, { ...slot, until: '2030-02-27' }, 400)
  const repeat = { ...slot, until: '2030-03-17' }
  const results = await Promise.all([owner(route, repeat, [200, 409]), owner(route, repeat, [200, 409])])
  assert.equal(results.filter((r) => r.events).length, 1)
  const events: Appointment[] = results.find((r) => r.events).events
  assert.equal(events.length, 3)
  const [first, next, last] = events
  assert.deepEqual(
    events.map((e) => new Date(e.start).toISOString()),
    ['2030-03-03T15:00:00.000Z', '2030-03-10T14:00:00.000Z', '2030-03-17T14:00:00.000Z'],
  )
  assert.ok(
    events.every((e) => e.zone === slot.zone && e.series === first.series && e.local.endsWith('10:00')),
  )
  await owner(route, { ...slot, student: other, local: '2030-03-03T09:30' }, 409)
  await owner(route, { ...slot, local: '2030-03-03T11:00' })
  await owner(route, { ...slot, local: '2030-03-17T12:30' })
  const patch = (event: Appointment, body: object, status = 200, scope = 'one') =>
    owner(route + '/' + event.id, { revision: event.revision, scope, ...body }, status, 'PATCH')
  const original = events.slice(1).map(({ id, revision }) => ({ id, revision }))
  await patch(last, { action: 'confirm' })
  await patch(next, { action: 'cancel' }, 409, 'future')
  await patch(next, { action: 'cancel', expected: original }, 409, 'future')
  const expected = [original[0], { ...original[1], revision: 2 }]
  await patch(next, { action: 'move', expected, ...slot, local: '2030-03-10T12:00' }, 409, 'future')
  const listing = async (): Promise<Appointment[]> => (await owner(route)).events
  assert.equal((await listing()).find((e) => e.id === next.id)?.revision, 1)
  const moved = await patch(
    next,
    { action: 'move', expected, ...slot, local: '2030-03-10T15:00' },
    200,
    'future',
  )
  assert.equal(moved.events.length, 2)
  const exception = (await owner(route, { ...slot, local: '2030-05-05T10:00', until: '2030-05-19' })).events
  const later = (await patch(exception[0], { action: 'move', ...slot, local: '2030-05-25T09:00' }))
    .events[0]
  const batch = [exception[1], exception[2], later].map(({ id, revision }) => ({ id, revision }))
  const series = await patch(
    exception[1],
    { action: 'move', expected: batch, ...slot, local: '2030-05-13T15:00' },
    200,
    'future',
  )
  assert.deepEqual(
    series.events.map((e: Appointment) => e.local),
    ['2030-05-13T15:00', '2030-05-20T15:00', '2030-05-26T15:00'],
  )
  assert.equal(moved.events[1].local, '2030-03-17T15:00')
  await patch(next, { action: 'confirm' }, 409)
  await patch(moved.events[0], { action: 'cancel' })
  const list = await listing()
  assert.equal(list.find((e) => e.id === next.id)?.status, 'cancelled')
  assert.equal(list.find((e) => e.id === first.id)?.local, first.local)
  assert.equal(list.find((e) => e.id === last.id)?.status, 'scheduled')
  await owner(route, { ...slot, local: '2030-03-10T15:00' })
  await patch(first, { action: 'attend' }, 409)
  db.prepare('UPDATE calendar_events SET start=?,finish=? WHERE id=?').run(
    Date.now() - 3600000,
    Date.now() - 1000,
    first.id,
  )
  const attended = await patch(first, { action: 'attend' })
  assert.equal(attended.events[0].status, 'attended')
  assert.equal((await owner('workspace')).logs.length, 0)
  await patch(attended.events[0], { action: 'cancel' }, 409)
  await owner(
    'workspace',
    { workspaceId, revision, data: { ...data, students: data.students.slice(1) } },
    200,
    'PUT',
  )
  assert.equal(db.prepare('SELECT count(*) n FROM calendar_events WHERE student=?').get(student)?.n, 0)
})
test('Professor autorizado, conflito entre contas, revogação, portal, exportação e exclusão', async (t) => {
  const smtp = await mailbox()
  t.after(smtp.stop)
  const { url, stop, folder } = await launch(4009, smtp.env)
  t.after(stop)
  const db = new DatabaseSync(folder + '/personal.sqlite')
  t.after(() => db.close())
  const a = client(url),
    b = client(url),
    p = client(url)
  const { student, other, route, workspaceId } = await account(a, 'primeira@example.org', 'Renata')
  const bob = await account(b, 'docente@example.org', 'Rafael')
  await a('studios', { name: 'Equipe' })
  const grants = [
    { student, role: 'edit' },
    { student: other, role: 'view' },
  ]
  const { code } = await a('studios/invites', { email: 'docente@example.org', grants })
  await b('studios/join', { code })
  const member = (await a('studios')).members[0]
  const slot = {
    student,
    local: '2030-06-10T12:00',
    zone: 'America/Sao_Paulo',
    minutes: 40,
    member: member.id,
  }
  await a(route, { ...slot, student: other }, 403)
  const ev = (await a(route, slot)).events[0]
  await b(bob.route, { ...slot, student: bob.student, member: null }, 409)
  await a(route, { ...slot, member: null }, 409)
  const sameTime = (await a(route, { ...slot, student: other, member: null })).events[0]
  assert.equal((await b(bob.route)).assigned.length, 1)
  await b(route + '/' + ev.id, { action: 'cancel', revision: 1, scope: 'one' }, 403, 'PATCH')
  const email = 'aluna@example.org'
  const invitation = await a('student-access/' + workspaceId + '/' + student, { previous: null, email })
  const login = { email, invite: invitation.invite }
  await p('portal/code', login)
  await p('portal/confirm', { ...login, code: await smtp.code(0, email) })
  const news = await p('portal/home')
  assert.equal(news.appointments.length, 1)
  assert.equal(news.appointments[0].teacher, 'Rafael')
  assert.ok(!JSON.stringify(news.appointments).includes(sameTime.id))
  assert.doesNotMatch(JSON.stringify(news.appointments), /member|student|example.org|workspace|owner/)
  const patch = (body: object) =>
    a(route + '/' + ev.id, { action: 'move', scope: 'one', ...slot, ...body }, 200, 'PATCH')
  const changed = (await patch({ revision: ev.revision, member: null, local: '2030-06-10T14:00' }))
    .events[0]
  assert.equal((await p('portal/home')).appointments[0].teacher, 'Renata')
  await patch({ revision: changed.revision })
  const session = await fetch(url + '/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Personal-Max': '1' },
    body: JSON.stringify({ email: 'primeira@example.org', password }),
  })
  const cookie = session.headers.get('set-cookie')!.split(';')[0]
  const result = await fetch(url + '/api/privacy/' + workspaceId + '/export', {
    method: 'POST',
    headers: { cookie, 'Content-Type': 'application/json', 'X-Personal-Max': '1' },
    body: JSON.stringify({
      scope: 'student',
      student,
      current: password,
      revision: (await a('workspace')).revision,
      files: false,
      photos: false,
    }),
  })
  assert.equal(result.status, 200)
  const archive = unzipSync(new Uint8Array(await result.arrayBuffer()))
  const history = JSON.parse(strFromU8(archive['agenda.json']))
  assert.equal(history.length, 1)
  assert.equal(history[0].start, ev.start)
  const endpoint = 'studios/members/' + member.id
  await a(endpoint, { version: member.version, grants: [{ student: other, role: 'edit' }] }, 200, 'PUT')
  assert.equal((await b(bob.route)).assigned.length, 0)
  assert.equal((await p('portal/home')).appointments.length, 0)
  assert.equal((await a(route)).events.find((s: Appointment) => s.id === ev.id).status, 'cancelled')
  await a(route, slot, 403)
  await a(route, { ...slot, student: other, local: '2030-06-11T14:00' })
  await a(endpoint, { version: member.version + 1 }, 200, 'DELETE')
  assert.equal((await b(bob.route)).assigned.length, 0)
  assert.equal((await a(route)).events.filter((s: Appointment) => s.status === 'cancelled').length, 2)
  const path = 'privacy/' + workspaceId
  await a(
    path,
    {
      email: 'primeira@example.org',
      current: password,
      confirmation: (await a(path)).confirmation,
      confirm: true,
    },
    200,
    'DELETE',
  )
  assert.equal(db.prepare('SELECT count(*) n FROM calendar_events').get()?.n, 0)
})

test('A leitura do vínculo deve observar a exclusão confirmada por outra conexão antes de BEGIN', async (t) => {
  const { url, stop, folder } = await launch(4011)
  t.after(stop)
  const { workspaceId, student, route } = await account(client(url), 'personal@example.org', 'Juliana')
  const file = folder + '/personal.sqlite'
  const db = new DatabaseSync(file)
  const other = new DatabaseSync(file)
  t.after(() => {
    db.close()
    other.close()
  })
  const app = express()
  app.use(express.json())
  calendar(
    app,
    db,
    () =>
      db.prepare('SELECT id,data FROM owners WHERE id=?').get(workspaceId) as { id: string; data: string },
    (status, message) => {
      throw Object.assign(new Error(message), { status })
    },
  )
  const onError: import('express').ErrorRequestHandler = (e, _req, res, _next) => {
    res.sendStatus(e.status || 500)
  }
  app.use(onError)
  const server = app.listen(0, '127.0.0.1')
  t.after(() => {
    server.close()
  })
  await once(server, 'listening')
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  // Commit the second connection's change exactly before the writer takes the lock.
  const raw = db.exec.bind(db)
  let deleted = false
  db.exec = (sql: string) => {
    if (sql === 'BEGIN IMMEDIATE' && !deleted) {
      other
        .prepare("UPDATE owners SET data=json_set(data,'$.students',json('[]')) WHERE id=?")
        .run(workspaceId)
      deleted = true
    }
    raw(sql)
  }
  const response = await fetch('http://127.0.0.1:' + address.port + '/api/' + route, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ student, member: null, local: '2030-09-20T08:00', minutes: 45, zone: 'UTC' }),
  })
  assert.equal(deleted, true)
  assert.equal(response.status, 404)
  assert.equal(db.prepare('SELECT count(*) n FROM calendar_events').get()?.n, 0)
})
