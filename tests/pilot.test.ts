import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { launch, client } from './fixture.ts'
import { seed } from '../server/seed.ts'
import { id } from '../src/model.ts'
import type { PilotAction, Report, Dashboard } from '../src/pilotModel.ts'

const password = 'Minha senha de teste'
const owner = { name: 'Luciana', email: 'lu@example.com', password }
const manager = { name: 'Alice', email: 'admin@example.com', password }
const day = 86400000
test('Piloto comercial, migração e proteção das fichas entregues', async (t) => {
  const { url, stop, folder, restart } = await launch(3928)
  t.after(stop)
  const a = client(url),
    b = client(url),
    guest = client(url)
  const db = new DatabaseSync(folder + '/personal.sqlite')
  t.after(() => db.close())
  await a('register', owner)
  const { workspaceId, guide } = await a('workspace')
  assert.equal(guide, true)
  const path = 'pilot/' + workspaceId
  await a(path + '/guide', { hidden: true }, 200, 'PUT')
  assert.equal((await a('workspace')).guide, false)
  await b('register', manager)
  const managerId = (await b('workspace')).workspaceId
  const root = 'pilot/' + managerId + '/admin'
  const admin = (): Promise<Dashboard> => b(root)
  const report = (): Promise<Report> => a(path)
  async function change(op: PilotAction, status = 200): Promise<Report> {
    return a(path, { ...op, version: (await report()).subscription!.version }, status)
  }
  const data = seed(true, owner.name)
  const student = data.students[0],
    block = student.weeks[0].blocks[0]
  const publish = { workspaceId, revision: 2, student: student.id, block: block.id, previous: 0 }
  await a('workspace', { workspaceId, revision: 1, data }, 200, 'PUT')
  const first = await a('publication/publish', publish)
  const link = 't/' + first.token
  await t.test('Demonstrações, isolamento entre contas e ausência de adesão automática', async () => {
    await guest(path, undefined, 401)
    await guest('demo', {})
    const demo = 'pilot/' + (await guest('workspace')).workspaceId
    assert.equal((await guest(demo)).subscription, null)
    await guest(demo, { action: 'plan', plan: 'studio', version: 1 }, 403)
    await b(path, undefined, 403)
    await a(root, undefined, 403)
    await b(root, undefined, 403)
    await a(path + '?days=365', undefined, 400)
    await change({ action: 'feedback', answer: 'yes' }, 403)
    const r = await report()
    assert.equal(r.subscription?.consent, null)
    assert.equal(r.renewals, false)
    assert.equal(r.links, 1)
    assert.equal(r.publications, 1)
    assert.equal(r.people, undefined)
    assert.equal(db.prepare('SELECT 1 FROM pilot_usage').get(), undefined)
  })
  await t.test('Atualiza uma conta existente no Essencial e preserva a ficha', async () => {
    db.prepare('DELETE FROM pilot WHERE owner=?').run(workspaceId)
    await restart({ PILOT_ADMIN_IDS: managerId })
    assert.equal((await a('workspace')).guide, false)
    assert.equal((await report()).subscription?.active, 'free')
    assert.equal((await guest(link)).sheet.version, first.version)
    await b(root, undefined, 401)
    await b(root + '/unlock', { current: 'senha errada' }, 401)
    await b(root + '/unlock', { current: password })
    const other = client(url)
    await other('login', manager)
    await other(root, undefined, 401)
    await a(path + '/admin/unlock', { current: password }, 403)
    assert.equal((await admin()).total, 2)
  })
  await t.test('Participação opcional, agregação, reenvio e retirada de consentimento', async () => {
    await change({ action: 'metrics', enabled: true })
    await change({ action: 'feedback', answer: 'maybe' })
    const second = await a('publication/publish', { ...publish, previous: first.version })
    await a('publication/publish', { ...publish, previous: second.version })
    const date = (await report()).end
    const workout = {
      id: id(),
      version: first.version,
      date,
      duration: 1200,
      manual: false,
      sets: block.rows.flatMap((row) =>
        Array.from({ length: +row.sets }, (_, i) => ({
          row: row.id,
          set: i + 1,
          reps: row.reps,
          load: row.load,
        })),
      ),
    }
    await guest(link, workout)
    await guest(link, workout)
    const r = await a(path + '?days=7')
    assert.equal(r.trend.length, 7)
    assert.equal(r.sessions, 1)
    assert.equal(r.participants, 1)
    assert.equal(r.publications, 3)
    const panel = await admin()
    assert.equal(panel.participating, 1)
    assert.equal(panel.answers.maybe, 1)
    assert.deepEqual(panel.usage, { roster: 0, draft: 0, ai: 0, publish: 1, session: 1 })
    assert.equal(db.prepare('SELECT count(*) n FROM pilot_usage').get()!.n, 2)
    for (const text of [owner.name, owner.email, student.name, student.id, workspaceId, first.token])
      assert.ok(!JSON.stringify(panel).includes(text))
    await change({ action: 'metrics', enabled: false })
    assert.equal((await admin()).answers.maybe, 0)
    assert.equal((await admin()).usage.publish, 0)
    assert.equal(db.prepare('SELECT 1 FROM pilot_usage').get(), undefined)
  })
  await t.test('Direitos por plano, versão obsoleta e fim do período gratuito', async () => {
    const initial = (await report()).subscription!
    const pro = await change({ action: 'plan', plan: 'pro' })
    assert.equal(pro.people?.[0].sessions, 1)
    assert.equal(pro.people?.[0].last, pro.end)
    assert.equal(pro.teachers, undefined)
    await a(path, { action: 'plan', version: initial.version, plan: 'free' }, 409)
    const studio = await change({ action: 'plan', plan: 'studio' })
    assert.deepEqual(studio.teachers, [])
    assert.equal(studio.subscription?.ends, pro.subscription?.ends)
    assert.equal((await admin()).distribution.studio, 1)
    await change({ action: 'request', plan: 'pro' }, 409)
    await change({ action: 'request', plan: 'studio' })
    const ticket = (await admin()).requests[0]
    await change({ action: 'withdraw' })
    await b(root + '/review', { ticket: ticket.ticket, version: ticket.version, approve: true }, 409)
    await change({ action: 'plan', plan: 'free' })
    assert.equal((await report()).people, undefined)
    assert.equal(
      (await change({ action: 'plan', plan: 'studio' })).subscription?.ends,
      pro.subscription?.ends,
    )
    db.prepare('UPDATE pilot SET ends=? WHERE owner=?').run(Date.now() - day, workspaceId)
    const ended = await report()
    assert.equal(ended.subscription?.active, 'free')
    assert.equal(ended.teachers, undefined)
    assert.equal(ended.people, undefined)
    assert.equal(ended.sessions, 1)
    await change({ action: 'plan', plan: 'pro' }, 409)
    assert.equal((await guest(link)).logs.length, 1)
  })
  await t.test(
    'Decisão única por pedido, renovação de ciclo encerrado e limite de antecipação',
    async () => {
      await change({ action: 'request', plan: 'studio' })
      const review = async (approve: boolean) => {
        const { ticket, version } = (await admin()).requests[0]
        const args = { ticket, version, approve }
        await a(path + '/admin/review', args, 403)
        await b(root + '/review', args)
        await b(root + '/review', args, 409)
      }
      await review(false)
      assert.equal((await report()).subscription?.active, 'free')
      await change({ action: 'request', plan: 'pro' })
      await review(true)
      const pro = await report()
      assert.equal(pro.subscription?.active, 'pro')
      assert.ok(pro.subscription!.ends! > Date.now() + 29 * day)
      await change({ action: 'request', plan: 'pro' })
      await review(true)
      assert.equal((await report()).subscription!.ends, pro.subscription!.ends! + 30 * day)
      await change({ action: 'request', plan: 'pro' }, 409)
      await change({ action: 'plan', plan: 'free' })
      db.prepare('UPDATE pilot SET ends=? WHERE owner=?').run(Date.now() - day, workspaceId)
      const reentry = await change({ action: 'request', plan: 'studio' })
      assert.equal(reentry.subscription!.active, 'free')
      assert.equal(reentry.teachers, undefined)
      await review(true)
      assert.equal((await report()).subscription!.active, 'studio')
    },
  )
  await t.test('Limpeza por idade e exclusão da conta', async () => {
    await change({ action: 'metrics', enabled: true })
    db.prepare("INSERT INTO pilot_usage VALUES(?,'2000-01-01','draft')").run(workspaceId)
    await restart({})
    assert.equal(db.prepare('SELECT 1 FROM pilot_usage').get(), undefined)
    await b(root, undefined, 401)
    await a('publication/publish', { ...publish, previous: (await a('workspace')).links[0].version })
    assert.ok(db.prepare('SELECT 1 FROM pilot_usage').get())
    const privacy = 'privacy/' + workspaceId
    await a(
      privacy,
      {
        email: owner.email,
        current: password,
        confirm: true,
        confirmation: (await a(privacy)).confirmation,
      },
      200,
      'DELETE',
    )
    for (const table of ['pilot', 'pilot_usage', 'pilot_changes'])
      assert.equal(db.prepare('SELECT 1 FROM ' + table + ' WHERE owner=?').get(workspaceId), undefined)
  })
})
