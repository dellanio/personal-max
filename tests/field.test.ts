import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DatabaseSync } from 'node:sqlite'
import { launch, client } from './fixture.ts'
import { block, newRow } from '../src/model.ts'
import { reference, checkTask } from '../src/fieldTask.ts'
import { readBaseline, duration, difference, type FieldResult } from '../src/fieldModel.ts'
import { summarize } from '../server/field.ts'

const example: FieldResult = {
  assemblyMs: 135000,
  firstSetMs: 8500,
  baselineSeconds: 180,
  wrongRecipient: false,
  obstacle: 'editing',
}
test('Oito exercícios em ordem, carga em branco e prescrição completa', () => {
  const b = block(
    'A',
    reference.map((r) => newRow(r.exercise, String(r.sets), String(r.reps), '', String(r.rest))),
  )
  assert.equal(checkTask(b).next, -1)
  assert.equal(checkTask(b).count, 8)
  for (const change of [{ exercise: '91' }, { sets: '2' }, { reps: '10' }, { load: '2' }, { rest: '90' }]) {
    const copy = structuredClone(b)
    Object.assign(copy.rows[0], change)
    assert.equal(checkTask(copy).next, 0)
    assert.equal(checkTask(copy).count, 7)
  }
  const copy = structuredClone(b)
  copy.rows.push(newRow('91'))
  assert.equal(checkTask(copy).next, 8)
  copy.rows.length = 3
  assert.equal(checkTask(copy).next, 3)
})
test('Validação do tempo e diferenças pareadas com amostra mínima', () => {
  for (const value of ['', '0:0', '00:00', '2:60', '-1:00', '120:01', 'ABC'])
    assert.equal(readBaseline(value), null)
  assert.equal(readBaseline('1:01'), 61)
  assert.equal(readBaseline('120:00'), 7200)
  assert.equal(duration(59790), '01:00')
  assert.equal(difference(-2200), '00:02 a mais')
  assert.equal(difference(420), 'Mesmo tempo')
  const samples = [
    example,
    { ...example, assemblyMs: 26000, baselineSeconds: 20 },
    { ...example, baselineSeconds: null, assemblyMs: 60000 },
  ]
  assert.deepEqual(summarize(samples.slice(0, 2)), { count: 2 })
  assert.equal(summarize(samples).metrics?.comparison, null)
  samples.push({ ...example, assemblyMs: 100000, baselineSeconds: 180 })
  assert.deepEqual(summarize(samples).metrics?.comparison, { count: 3, savedMs: 45000 })
  assert.equal(summarize(samples).metrics?.assemblyMs, 80000)
})
test('Teste de montagem, consentimento e limites de acesso', async (t) => {
  const { url, stop, restart, folder } = await launch(3932)
  t.after(stop)
  const db = new DatabaseSync(folder + '/personal.sqlite')
  t.after(() => db.close())
  const password = 'Senha de teste 8'
  async function create(n: number) {
    const request = client(url)
    await request('register', { name: 'Personal ' + n, email: 'teste' + n + '@example.com', password })
    return { request, uid: (await request('workspace')).workspaceId }
  }
  const admin = await create(0)
  const users = await Promise.all([1, 2, 3].map(create))
  await restart({ PILOT_ADMIN_IDS: admin.uid })
  const { request, uid } = users[0],
    path = 'pilot/' + uid
  const share = { action: 'shareTest', consent: true, result: example, version: 1 }
  const who = client(url)
  const dashboard = 'pilot/' + admin.uid + '/admin'
  await t.test('Exige autorização específica e rejeita conteúdo arbitrário', async () => {
    await who(path, share, 401)
    await who('demo', {})
    await who('pilot/' + (await who('workspace')).workspaceId, share, 403)
    await request(dashboard, undefined, 403)
    await admin.request(dashboard, undefined, 401)
    await users[1].request(path, share, 403)
    await request(path, { ...share, consent: false }, 400)
    await request(path, { ...share, consent: undefined }, 400)
    for (const fields of [
      { assemblyMs: -1 },
      { assemblyMs: 1.5 },
      { firstSetMs: 0 },
      { firstSetMs: 7200001 },
      { baselineSeconds: 7201 },
      { obstacle: 'outro' },
      { student: 'Nome privado' },
    ])
      await request(path, { ...share, result: { ...example, ...fields } }, 400)
    assert.equal((await request(path)).fieldResult, null)
  })
  await admin.request(dashboard + '/unlock', { current: password })
  await t.test(
    'Compartilhamento não habilita rastreamento e uma nova tentativa substitui a anterior',
    async () => {
      const answer = await request(path, share)
      assert.equal(answer.subscription.consent, null)
      assert.equal(answer.fieldResult.assemblyMs, example.assemblyMs)
      assert.equal((await users[1].request('pilot/' + users[1].uid)).fieldResult, null)
      assert.deepEqual((await admin.request(dashboard)).field, { count: 1 })
      await request(path, share, 409)
      await request(path, {
        ...share,
        version: 2,
        result: { ...example, assemblyMs: 45000, wrongRecipient: true },
      })
      await request(path, { action: 'removeTest', version: 2 }, 409)
      assert.equal((await request(path)).fieldResult.assemblyMs, 45000)
      assert.deepEqual((await admin.request(dashboard)).field, { count: 1 })
    },
  )
  await t.test('Painel restrito com medianas, sem resultados individuais ou identificadores', async () => {
    await users[1].request('pilot/' + users[1].uid, share)
    assert.deepEqual((await admin.request(dashboard)).field, { count: 2 })
    await users[2].request('pilot/' + users[2].uid, {
      ...share,
      result: { ...example, assemblyMs: 187000, obstacle: null },
    })
    const panel = await admin.request(dashboard)
    assert.equal(panel.field.count, 3)
    assert.equal(panel.field.metrics.assemblyMs, 135000)
    assert.equal(panel.field.metrics.wrongRecipients, 1)
    assert.equal(panel.field.metrics.obstacles.editing, 2)
    assert.equal(panel.field.metrics.comparison.savedMs, 45000)
    assert.equal(panel.participating, 0)
    for (const word of [uid, users[1].uid, 'teste1@example.com', 'sharedAt', '187000'])
      assert.ok(!JSON.stringify(panel).includes(word))
    db.prepare('UPDATE field_results SET sharedAt=? WHERE owner=?').run(Date.now() - 8 * 86400000, uid)
    assert.deepEqual((await admin.request(dashboard + '?days=7')).field, { count: 2 })
    assert.equal((await admin.request(dashboard + '?days=30')).field.count, 3)
  })
  await t.test('Remoção voluntária e expiração retiram resultados do painel e do banco', async () => {
    const removed = await request(path, { action: 'removeTest', version: 3 })
    assert.equal(removed.fieldResult, null)
    assert.deepEqual((await admin.request(dashboard)).field, { count: 2 })
    db.prepare('UPDATE field_results SET sharedAt=1').run()
    assert.equal((await users[1].request('pilot/' + users[1].uid)).fieldResult, null)
    assert.deepEqual((await admin.request(dashboard + '?days=90')).field, { count: 0 })
    await restart({})
    assert.equal(db.prepare('SELECT 1 FROM field_results').get(), undefined)
  })
})
