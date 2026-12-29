import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { mailbox } from './mailbox.mjs'
import { client, launch } from './fixture.ts'
import { seed } from '../server/seed.ts'
import { id, block, newRow, today } from '../src/model.ts'
import { exerciseHistory } from '../src/evolution.ts'

test('Cotas do portal isolam os clientes de um proxy conhecido e ignoram cabeçalhos de outras origens', async (t) => {
  const smtp = await mailbox()
  t.after(smtp.stop)
  const { url, stop, restart } = await launch(3981, { ...smtp.env, PORTAL_PROXY_IP: '127.0.0.1' })
  t.after(stop)
  const request = async (ip: string, i: number, email = 'aluno' + i + '@example.org') => {
    const res = await fetch(url + '/api/portal/code', {
      method: 'POST',
      headers: {
        'X-Personal-Max': '1',
        'Content-Type': 'application/json',
        'X-Real-IP': ip,
        'X-Forwarded-For': '192.0.2.' + i,
      },
      body: JSON.stringify({ email }),
    })
    if (res.ok) assert.deepEqual(await res.json(), { ok: true })
    return res.status
  }
  for (let i = 1; i <= 10; i++) assert.equal(await request('192.0.2.50', i), 200)
  assert.equal(await request('192.0.2.50', 11), 429)
  assert.equal(await request('192.0.2.51', 12), 200, 'outro cliente ainda pode pedir o código')
  assert.equal(await request('192.0.2.50, 192.0.2.51', 13), 503)
  const email = 'mesmo@example.org'
  for (let i = 1; i <= 10; i++) assert.equal(await request('192.0.2.' + i, i, email), 200)
  assert.equal(await request('192.0.2.11', 11, email.toUpperCase()), 429)
  for (const proxy of ['', '192.0.2.100']) {
    await restart({ PORTAL_PROXY_IP: proxy })
    for (let i = 1; i <= 10; i++) assert.equal(await request('192.0.2.' + i, i), 200)
    assert.equal(await request('192.0.2.11', 11), 429)
  }
})

test('Convite pessoal, confirmação, revogação e histórico por dia entre vínculos isolados', async (t) => {
  const smtp = await mailbox()
  t.after(smtp.stop)
  const { url, stop, folder } = await launch(3980, { ...smtp.env, PORTAL_PROXY_IP: '' })
  t.after(stop)
  const db = new DatabaseSync(folder + '/personal.sqlite')
  t.after(() => db.close())
  const owner = client(url),
    other = client(url),
    pupil = client(url),
    otherDevice = client(url)
  const email = 'aluna@example.org'
  const setup = async (api: ReturnType<typeof client>, address: string) => {
    await api('register', { email: address, password: 'testes do portal', name: 'Personal' })
    const { workspaceId, revision } = await api('workspace')
    const data = seed(true)
    const first = data.students[0]
    first.weeklyGoal = 3
    first.phone = '5511987654321'
    first.invoices = [{ id: id(), amount: 9800, due: today(), plan: 'mensalidade privada', paid: '' }]
    data.students[1].name = first.name
    first.weeks[0].blocks = ['Força', 'Cardio', 'Mobilidade', 'Rascunho privado'].map((n) =>
      block(n, [newRow('73', '1')]),
    )
    first.weeks[0].blocks[0].rows[0].alternatives = [{ exercise: '75', load: '12,5', reps: '8' }]
    const saved = await api('workspace', { workspaceId, revision, data }, 200, 'PUT')
    return { student: first.id, data, workspaceId, revision: saved.revision }
  }
  const state = await setup(owner, 'coach@example.org')
  const second = await setup(other, 'second@example.org')
  const { student, workspaceId, data, revision } = state
  const path = 'student-access/' + workspaceId + '/' + student
  const otherPath = 'student-access/' + second.workspaceId + '/' + second.student
  const issue = (previous: string | null = null, mail = email) => owner(path, { email: mail, previous })
  const noAccess = () => pupil('portal/home', undefined, 401)
  await noAccess()
  await other(path, { email, previous: null }, 404)
  assert.equal(await pupil('workspace'), null)
  const old = await issue()
  assert.ok(old.invite && old.id)
  assert.equal((await owner(path)).invite, undefined)
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM portal_access').all()).includes(old.invite))
  db.prepare('UPDATE portal_access SET expires=?').run(Date.now() - 20)
  await pupil('portal/code', { email, invite: old.invite }, 410)
  assert.equal((await owner(path)).status, 'expired')
  db.prepare('UPDATE portal_access SET expires=?').run(Date.now() - 8 * 86400000)
  assert.equal(await owner(path), null)
  const access = await issue(null)
  await owner(path, { email, previous: old.id }, 409)
  const input = { email, invite: access.invite }
  await pupil('portal/code', { ...input, email: 'other@example.org' }, 410)
  assert.equal((await pupil('portal/code', input)).id, access.id)
  const code = await smtp.code(0, email)
  await pupil('portal/confirm', { ...input, code: code === '11111111' ? '22222222' : '11111111' }, 400)
  await noAccess()
  const linked = await pupil('portal/confirm', { ...input, code })
  assert.equal(linked.id, access.id)
  assert.equal((await owner(path)).status, 'active')
  await otherDevice('portal/confirm', { ...input, code }, 410)
  await otherDevice('portal/code', input, 410)
  assert.equal((await pupil('portal/home')).links.length, 0)
  assert.equal(await pupil('workspace'), null)
  const links = []
  const blocks = data.students[0].weeks[0].blocks
  for (const [i, b] of blocks.slice(0, 3).entries()) {
    const result = await owner('publication/publish', {
      student,
      workspaceId,
      revision,
      previous: 0,
      block: b.id,
    })
    links.push(result)
    await client(url)('t/' + result.token, {
      id: id(),
      version: result.version,
      duration: 60,
      manual: false,
      date: i === 2 ? '2026-02-02' : '2026-02-01',
      sets: [
        {
          row: b.rows[0].id,
          set: 1,
          reps: '12',
          load: '10',
          ...(i === 0 && { alternative: '75', load: '12,5', actualReps: 7 }),
          feedback: { rpe: 8 },
        },
      ],
    })
  }
  const hidden = await owner('publication/publish', {
    student: data.students[1].id,
    block: data.students[1].weeks[0].blocks[0].id,
    workspaceId,
    revision,
    previous: 0,
  })
  const page = await pupil('portal/home')
  assert.equal(page.goal, 3)
  assert.equal(page.links.length, 3)
  assert.deepEqual(
    page.links.map((link: { label: string }) => link.label),
    ['Treino A', 'Treino B', 'Treino C'],
  )
  assert.equal(page.logs.length, 3)
  assert.equal(page.days, 2)
  assert.equal(new Set(page.logs.map((l: { date: string }) => l.date)).size, 2)
  const swap = exerciseHistory(page.logs).find((s) => s.id === '75')
  assert.equal(swap?.name, 'Supino reto com halteres')
  assert.equal(swap.points.length, 1)
  assert.equal(swap.points[0].sets[0].alternative, '75')
  assert.equal(swap.points[0].sets[0].reps, '8')
  assert.equal(swap.points[0].volume, 87.5)
  assert.deepEqual(swap.points[0].prescribed?.[blocks[0].rows[0].id], {
    exercise: '73',
    name: 'Supino reto com barra',
    load: '',
    reps: '12',
  })
  assert.doesNotMatch(
    JSON.stringify(page),
    /privad|5511987654321|invoice|feedback|Feedback|email|aluna@|records|assessment/i,
  )
  assert.ok(!JSON.stringify(page).includes(hidden.token))
  const foreign = await other(otherPath, { email, previous: null })
  await pupil('portal/home?binding=' + foreign.id, undefined, 401)
  await pupil('portal/logout', { binding: foreign.id }, 401)
  assert.deepEqual(await otherDevice('portal/code', { email }), { ok: true })
  const next = await smtp.code(1, email)
  await otherDevice('portal/confirm', { email, binding: access.id, code: next })
  await client(url)('portal/confirm', { email, binding: access.id, code: next }, 400)
  await owner('publication/revoke', {
    student,
    workspaceId,
    revision,
    previous: links[0].version,
    block: blocks[0].id,
  })
  assert.equal((await otherDevice('portal/home')).links.length, 2)
  assert.equal((await pupil('portal/home')).logs.length, 2)
  await otherDevice('portal/logout', { binding: access.id })
  await otherDevice('portal/home', undefined, 401)
  await pupil('portal/home')
  db.prepare('UPDATE portal_sessions SET expires=? WHERE binding=?').run(Date.now() - 1, access.id)
  await noAccess()
  await pupil('portal/code', { email, binding: access.id })
  await pupil('portal/confirm', { email, binding: access.id, code: await smtp.code(2, email) })
  await pupil('portal/home')
  const update = await issue(access.id, 'nova@example.org')
  await noAccess()
  const changing = { email: 'nova@example.org', invite: update.invite }
  await pupil('portal/code', changing)
  const waiting = await smtp.code(3, changing.email)
  await owner(path, { previous: update.id }, 200, 'DELETE')
  await pupil('portal/confirm', { ...changing, code: waiting }, 410)
  await noAccess()
  await pupil('portal/code', { email: 'nova@example.org', invite: update.invite }, 410)
  assert.equal((await pupil('t/' + links[1].token)).sheet.block.title, 'Cardio')
  await other(
    'workspace',
    { ...second, data: { ...second.data, students: second.data.students.slice(1) } },
    200,
    'PUT',
  )
  assert.ok(!db.prepare('SELECT id FROM portal_access WHERE id=?').get(foreign.id))
  const final = await issue(null)
  await pupil('portal/code', { email, invite: final.invite })
  await pupil('portal/confirm', { email, invite: final.invite, code: await smtp.code(4, email) })
  const privacy = 'privacy/' + workspaceId
  const { confirmation } = await owner(privacy)
  await owner(
    privacy,
    { confirmation, confirm: true, email: 'coach@example.org', current: 'testes do portal' },
    200,
    'DELETE',
  )
  await noAccess()
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM portal_access').get()?.n, 0)
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM portal_sessions').get()?.n, 0)
})
test('Portal exige conta do titular e envio configurado para usar os convites', async (t) => {
  const { url, stop } = await launch(3981)
  t.after(stop)
  const api = client(url)
  await api('demo', {})
  const { workspaceId, data } = await api('workspace')
  await api(
    'student-access/' + workspaceId + '/' + data.students[0].id,
    { email: 'aluna@example.com', previous: null },
    403,
  )
  await api('portal/code', { email: 'nome@example.org' }, 503)
})
