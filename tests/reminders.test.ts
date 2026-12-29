import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { DatabaseSync } from 'node:sqlite'
import { createECDH, randomBytes, randomUUID } from 'node:crypto'
import { generateVAPIDKeys } from 'web-push'
import { unzipSync, strFromU8 } from 'fflate'
import { seed } from '../server/seed.ts'
import { openVault } from '../server/vault.ts'
import { client, launch } from './fixture.ts'
import { mailbox } from './mailbox.mjs'

const password = 'Teste local de lembretes'
const email = 'treinador@example.org'
const settings = {
  revision: 0,
  internal: true,
  lessons: true,
  invoices: true,
  zone: 'America/Sao_Paulo',
  quietStart: '22:00',
  quietEnd: '07:00',
  subscription: null,
}
const device = () => ({
  endpoint: 'https://fcm.googleapis.com/fcm/send/' + randomBytes(32).toString('base64url'),
  keys: { p256dh: generateVAPIDKeys().publicKey, auth: randomBytes(16).toString('base64url') },
  expirationTime: null,
})
const env = { VAPID_SUBJECT: '', VAPID_PUBLIC_KEY: '', VAPID_PRIVATE_KEY: '', PORTAL_PROXY_IP: '' }
async function fixture(t: TestContext, config = env) {
  const smtp = await mailbox()
  t.after(smtp.stop)
  const { url, stop, folder } = await launch(4012, { ...smtp.env, ...config })
  t.after(stop)
  const db = new DatabaseSync(folder + '/personal.sqlite')
  t.after(() => db.close())
  const owner = client(url)
  await owner('register', { email, password, name: 'Helena' })
  const { workspaceId } = await owner('workspace')
  const data = seed(true)
  const student = data.students[0].id
  const { revision } = await owner('workspace', { workspaceId, data, revision: 1 }, 200, 'PUT')
  const access = 'student-access/' + workspaceId + '/'
  const pupil = client(url)
  let index = 0
  async function enter(id: string, visitor = pupil) {
    const address = 'aluno' + index + '@example.org'
    const invite = await owner(access + id, { previous: null, email: address })
    const login = { invite: invite.invite, email: address }
    await visitor('portal/code', login)
    const confirmed = await visitor('portal/confirm', { ...login, code: await smtp.code(index++, address) })
    return confirmed.id as string
  }
  const binding = await enter(student)
  return { db, folder, owner, pupil, enter, access, student, data, workspaceId, revision, url, binding }
}
const path = 'portal/reminders'
const get = (binding: string) => path + '?binding=' + binding
test('O portal exige vínculo, consentimento, versão e fuso válidos mesmo sem Web Push', async (t) => {
  const { pupil, binding, owner, url, enter, data } = await fixture(t)
  assert.equal((await fetch(url + '/api/' + get(binding))).status, 401)
  const initial = await pupil(get(binding))
  assert.equal(initial.internal, false)
  assert.equal(initial.push, false)
  assert.equal(initial.publicKey, null)
  assert.deepEqual(initial.notices, [])
  const other = client(url)
  const different = await enter(data.students[1].id, other)
  await owner(get(binding), undefined, 401)
  const unknown = { tag: 'a'.repeat(22) }
  await owner(path + '/display', unknown, 401)
  assert.deepEqual(await pupil(path + '/display', unknown), { show: false })
  await other(get(binding), undefined, 401)
  const input = { ...settings, binding }
  await other(path, input, 401, 'PUT')
  await pupil(path, { ...input, binding: different }, 401, 'PUT')
  await pupil(path, { ...input, zone: 'Invalido/Teste' }, 400, 'PUT')
  await pupil(path, { ...input, zone: '+05:00' }, 400, 'PUT')
  await pupil(path, { ...input, quietStart: '24:00' }, 400, 'PUT')
  await pupil(path, { ...input, lessons: false, invoices: false }, 400, 'PUT')
  await pupil(path, { ...input, subscription: device() }, 503, 'PUT')
  const result = await pupil(path, input, 200, 'PUT')
  assert.equal(result.internal, true)
  assert.equal(result.revision, 1)
  assert.equal(result.push, false)
  await pupil(path, input, 409, 'PUT')
  assert.equal((await other(get(different))).internal, false)
  assert.ok(Array.isArray((await pupil('portal/home')).appointments))
  await pupil('portal/logout', { binding })
  await pupil(get(binding), undefined, 401)
})

const minute = 60000
const moment = Date.parse('2038-01-13T12:00:00Z') // 09h no fuso do aluno
async function simulation(t: TestContext, responses: number[] = []) {
  const context = await fixture(t)
  const { binding, db, folder, student, workspaceId, data, owner, revision } = context
  const { reminderQueue } = await import('../server/reminders.ts')
  const vault = openVault(db, folder)
  let now = moment
  const sent: { tag: string; endpoint: string }[] = []
  let pause: Promise<void> | undefined
  const transport = {
    publicKey: generateVAPIDKeys().publicKey,
    async send(target: import('web-push').PushSubscription, payload: string, ttl: number) {
      const notice = JSON.parse(payload)
      assert.deepEqual(Object.keys(notice), ['tag'])
      assert.match(notice.tag, /^[\w-]{22}$/)
      assert.ok(ttl > 0 && ttl <= 300)
      sent.push({ tag: notice.tag, endpoint: target.endpoint })
      if (pause) await pause
      const statusCode = responses.shift() ?? 201
      if (statusCode >= 300) throw Object.assign(new Error('transporte simulado'), { statusCode })
    },
  }
  const start = () => reminderQueue(db, vault, transport, () => now)
  const queue = start()
  db.prepare('UPDATE portal_sessions SET expires=?').run(moment + 86400000)
  const sid = String(db.prepare('SELECT digest FROM portal_sessions WHERE binding=?').get(binding)?.digest)
  const subscription = device()
  const save = (change: object = {}) => queue.save(sid, { ...settings, binding, subscription, ...change })
  const lesson = async (local = '2038-01-13T09:50') =>
    (
      await owner('calendar/' + workspaceId, {
        student,
        member: null,
        zone: settings.zone,
        minutes: 5,
        local,
      })
    ).events[0]
  async function invoice(paid = '') {
    data.students[0].invoices = [
      { id: randomUUID(), plan: 'Plano privado', amount: 93700, due: '2038-01-13', paid },
      { id: randomUUID(), plan: 'Recebida', amount: 30000, due: '2038-01-13', paid: '2038-01-12' },
    ]
    return owner('workspace', { data, workspaceId, revision }, 200, 'PUT')
  }
  return {
    ...context,
    sid,
    save,
    queue,
    start,
    sent,
    subscription,
    invoice,
    lesson,
    clock: (time: number) => {
      now = time
    },
    suspend: (pending: Promise<void>) => {
      pause = pending
    },
  }
}

test('Silêncio atravessa meia-noite local, respeita o fim e descarta lembretes vencidos', async (t) => {
  const { queue, save, lesson, clock, sent, sid, binding } = await simulation(t)
  await lesson('2038-01-13T09:15')
  await lesson()
  save({ quietEnd: '09:30' })
  await queue.process()
  assert.equal(sent.length, 0)
  assert.deepEqual(queue.read(sid, binding).notices, [])
  clock(moment + 30 * minute)
  await Promise.all([queue.process(), queue.process()])
  assert.equal(sent.length, 1)
  const active = queue.read(sid, binding).notices
  assert.equal(active.length, 1)
  assert.equal(active[0].kind, 'lesson')
  assert.equal(active[0].at, moment + 50 * minute)
  clock(moment + 50 * minute)
  await queue.process()
  assert.deepEqual(queue.read(sid, binding).notices, [])
  assert.equal(queue.deliver(sid, sent[0].tag), false)
})

test('O silêncio das 22h às 7h e a janela de 60 minutos valem no portal e na fila', async (t) => {
  const { queue, save, lesson, clock, sent, sid, binding } = await simulation(t)
  await lesson('2038-01-13T22:45')
  await lesson('2038-01-14T00:30')
  const morning = await lesson('2038-01-14T07:40')
  const next = await lesson('2038-01-14T08:45')
  save()
  async function check(time: string, total: number, scheduled?: number) {
    clock(Date.parse('2038-01-' + time + '-03:00'))
    await queue.process()
    assert.equal(sent.length, total, time)
    assert.deepEqual(
      queue.read(sid, binding).notices,
      scheduled ? [{ kind: 'lesson', at: scheduled }] : [],
      time,
    )
  }
  await check('13T22:00:00', 0)
  await check('14T00:00:00', 0)
  await check('14T06:59:59', 0)
  await check('14T07:00:00', 1, morning.start)
  assert.equal(queue.deliver(sid, sent[0].tag), true)
  await check('14T07:44:59', 1)
  await check('14T07:45:00', 2, next.start)
  assert.equal(queue.deliver(sid, sent[1].tag), true)
  await check('14T08:44:59', 2, next.start)
  await check('14T08:45:00', 2)
})

test('Apenas a fatura em aberto do vínculo, às 09h locais, sem dados financeiros na resposta', async (t) => {
  const { queue, invoice, save, sent, sid, binding, clock, data, owner, workspaceId } = await simulation(t)
  const { revision } = await invoice()
  save({ lessons: false })
  clock(moment - minute)
  await queue.process()
  assert.deepEqual(queue.read(sid, binding).notices, [])
  clock(moment)
  await queue.process()
  await queue.process()
  assert.equal(sent.length, 1)
  const notices = queue.read(sid, binding).notices
  assert.deepEqual(notices, [{ kind: 'invoice', at: moment }])
  data.students[0].invoices![0].paid = '2038-01-13'
  await owner('workspace', { data, revision, workspaceId }, 200, 'PUT')
  assert.equal(queue.deliver(sid, sent[0].tag), false)
  assert.deepEqual(queue.read(sid, binding).notices, [])
})

test('A fila sobrevive à reinicialização, usa a mesma tag e só confirma uma exibição', async (t) => {
  const { save, lesson, sent, start, subscription, sid, clock, queue, db } = await simulation(t, [503])
  await lesson()
  save()
  await queue.process()
  assert.equal(sent.length, 1)
  assert.equal(sent[0].endpoint, subscription.endpoint)
  const row = db.prepare('SELECT * FROM reminder_devices').get()!
  const stored = JSON.stringify(row)
  for (const secret of [subscription.endpoint, ...Object.values(subscription.keys)]) {
    assert.ok(!stored.includes(secret))
    assert.ok(!Buffer.from(row.content as Uint8Array).includes(secret))
  }
  const restarted = start()
  await restarted.process()
  assert.equal(sent.length, 1)
  clock(moment + minute)
  await Promise.all([queue.process(), restarted.process()])
  assert.deepEqual(
    sent.map((s) => s.tag),
    [sent[0].tag, sent[0].tag],
  )
  assert.equal(queue.deliver('outro-aparelho', sent[0].tag), false)
  assert.equal(restarted.deliver(sid, sent[0].tag), true)
  assert.equal(queue.deliver(sid, sent[0].tag), false)
  clock(moment + 15 * minute)
  await restarted.process()
  assert.equal(sent.length, 2)
})

test('No máximo três tentativas e remoção de inscrições expiradas sem perder avisos internos', async (t) => {
  const { save, lesson, queue, sent, clock, sid, binding, db } = await simulation(t, [503, 429, 500, 410])
  await lesson()
  await lesson('2038-01-13T10:30')
  save()
  for (const elapsed of [0, 1, 6, 12, 20]) {
    clock(moment + elapsed * minute)
    await queue.process()
  }
  assert.equal(sent.length, 3)
  assert.equal(new Set(sent.map((item) => item.tag)).size, 1)
  clock(moment + 30 * minute)
  await queue.process()
  assert.equal(sent.length, 4)
  assert.equal(queue.read(sid, binding).push, false)
  assert.equal(queue.read(sid, binding).notices.length, 2)
  assert.equal(db.prepare('SELECT COUNT(*) n FROM reminder_devices').get()?.n, 0)
})

test('Revalida a revisão e a sessão entre dois envios, inclusive com o primeiro em trânsito', async (t) => {
  const { save, queue, sent, suspend, clock, owner, workspaceId, pupil, binding, sid, lesson, db } =
    await simulation(t)
  const early = await lesson('2038-01-13T09:15')
  const late = await lesson()
  save()
  let resume!: () => void
  const pending = new Promise<void>((resolve) => {
    resume = resolve
  })
  suspend(pending)
  const processing = queue.process()
  assert.equal(sent.length, 1)
  for (const event of [early, late])
    await owner(
      'calendar/' + workspaceId + '/' + event.id,
      {
        action: 'move',
        scope: 'one',
        revision: 1,
        zone: settings.zone,
        member: null,
        minutes: 5,
        student: event.student,
        local: event === early ? '2038-01-13T11:00' : '2038-01-13T11:10',
      },
      200,
      'PATCH',
    )
  resume()
  await processing
  assert.equal(sent.length, 1)
  assert.equal(queue.deliver(sid, sent[0].tag), false)
  clock(moment + 65 * minute)
  await queue.process()
  assert.equal(sent.length, 2)
  await owner(
    'calendar/' + workspaceId + '/' + early.id,
    { action: 'cancel', revision: 2, scope: 'one' },
    200,
    'PATCH',
  )
  assert.equal(queue.deliver(sid, sent[1].tag), false)
  await pupil('portal/logout', { binding })
  clock(moment + 70 * minute)
  await queue.process()
  assert.equal(sent.length, 2)
  assert.equal(db.prepare('SELECT COUNT(*) n FROM reminder_devices').get()?.n, 0)
  assert.equal(db.prepare('SELECT COUNT(*) n FROM reminder_jobs').get()?.n, 0)
})

test('Desativar, trocar de conta no aparelho, revogar e expirar interrompem a entrega', async (t) => {
  const { save, lesson, queue, sent, sid, db, enter, data, access, owner, binding, student, clock } =
    await simulation(t, [503])
  await lesson()
  save()
  await queue.process()
  save({ subscription: null, revision: 1 })
  clock(moment + 2 * minute)
  await queue.process()
  assert.equal(sent.length, 1)
  assert.equal(queue.deliver(sid, sent[0].tag), false)
  save({ revision: 2 })
  await enter(data.students[1].id)
  await queue.process()
  assert.equal(sent.length, 1)
  assert.equal(db.prepare('SELECT COUNT(*) n FROM reminder_devices').get()?.n, 0)
  await owner(access + student, { previous: binding }, 200, 'DELETE')
  assert.equal(db.prepare('SELECT COUNT(*) n FROM reminder_settings').get()?.n, 0)
  assert.equal(queue.deliver(sid, sent[0].tag), false)
})

test('A sessão expirada elimina a fila e bloqueia novas tentativas', async (t) => {
  const { save, queue, sent, clock, db, lesson, sid } = await simulation(t, [503])
  await lesson()
  save()
  await queue.process()
  db.prepare('UPDATE portal_sessions SET expires=? WHERE digest=?').run(moment + minute, sid)
  clock(moment + minute)
  await queue.process()
  assert.equal(sent.length, 1)
  assert.equal(queue.deliver(sid, sent[0].tag), false)
  assert.equal(db.prepare('SELECT COUNT(*) n FROM reminder_devices').get()?.n, 0)
})

test('Somente endpoints reais dos provedores e exportação sem credenciais, com exclusão em cascata', async (t) => {
  // Uma chave válida de 32 bytes pode começar por zero.
  const curve = createECDH('prime256v1')
  const privateKey = Buffer.concat([Buffer.from([0, 1]), randomBytes(30)])
  curve.setPrivateKey(privateKey)
  const vapid = { publicKey: curve.getPublicKey('base64url'), privateKey: privateKey.toString('base64url') }
  const { url, db, pupil, binding, owner, student, workspaceId, revision } = await fixture(t, {
    ...env,
    VAPID_PUBLIC_KEY: vapid.publicKey,
    VAPID_PRIVATE_KEY: vapid.privateKey,
    VAPID_SUBJECT: 'mailto:suporte@example.org',
  })
  assert.equal((await pupil(get(binding))).publicKey, vapid.publicKey)
  const subscription = device()
  const write = (change: object, status: number) =>
    pupil(path, { ...settings, binding, subscription: { ...subscription, ...change } }, status, 'PUT')
  for (const endpoint of [
    'http://fcm.googleapis.com/fcm/send/abc',
    'https://127.0.0.1/fcm/send/abc',
    'https://fcm.googleapis.com.evil.example.org/fcm/send/abc',
    'https://user@fcm.googleapis.com/fcm/send/abc',
    'https://fcm.googleapis.com@127.0.0.1/fcm/send/abc',
    'https://fcm.googleapis.com:443/fcm/send/abc',
    'https://fcm.googleapis.com:444/fcm/send/abc',
    'https://fcm.googleapis.com/fcm/send/../redirect',
    'https://fcm.googleapis.com/fcm/send/abc?url=https://127.0.0.1',
    'https://updates.push.services.mozilla.com/not-push/abc',
    'https://web.push.apple.com/redirect/foo',
  ])
    await write({ endpoint }, 400)
  await write({ expirationTime: Date.now() - 1000 }, 400)
  await write({ keys: { ...subscription.keys, p256dh: 'a'.repeat(87) } }, 400)
  const result = await write({}, 200)
  assert.equal(result.push, true)
  assert.ok(!JSON.stringify(result).includes(subscription.endpoint))
  const login = await fetch(url + '/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Personal-Max': '1' },
    body: JSON.stringify({ email, password }),
  })
  const cookie = login.headers.get('set-cookie')!.split(';')[0]
  for (const scope of ['student', 'account']) {
    const zip = await fetch(url + '/api/privacy/' + workspaceId + '/export', {
      method: 'POST',
      headers: { cookie, 'Content-Type': 'application/json', 'X-Personal-Max': '1' },
      body: JSON.stringify({
        scope,
        student: scope === 'student' ? student : undefined,
        current: password,
        revision,
        photos: false,
        files: false,
      }),
    })
    assert.equal(zip.status, 200)
    const docs = unzipSync(new Uint8Array(await zip.arrayBuffer()))
    const exported = JSON.parse(strFromU8(docs['lembretes.json']))
    assert.equal(exported.length, 1)
    assert.equal(exported[0].student, student)
    assert.equal(exported[0].devices, 1)
    assert.equal(exported[0].zone, settings.zone)
    const serialized = JSON.stringify(exported)
    for (const secret of [
      binding,
      vapid.privateKey,
      subscription.endpoint,
      ...Object.values(subscription.keys),
    ])
      assert.ok(!serialized.includes(secret))
  }
  const route = 'privacy/' + workspaceId
  await owner(
    route,
    { email, current: password, confirm: true, confirmation: (await owner(route)).confirmation },
    200,
    'DELETE',
  )
  for (const table of ['reminder_settings', 'reminder_devices', 'reminder_jobs'])
    assert.equal(db.prepare('SELECT count(*) n FROM ' + table).get()?.n, 0)
})

test('Confirmar uma aula no mesmo horário não repete um aviso já exibido', async (t) => {
  const { queue, lesson, save, owner, workspaceId, sid, sent } = await simulation(t)
  const event = await lesson()
  save()
  await queue.process()
  assert.equal(queue.deliver(sid, sent[0].tag), true)
  await owner(
    'calendar/' + workspaceId + '/' + event.id,
    { action: 'confirm', scope: 'one', revision: event.revision },
    200,
    'PATCH',
  )
  await queue.process()
  assert.equal(sent.length, 1)
})

test('Revogar durante uma espera ou excluir o aluno elimina entregas e inscrições', async (t) => {
  const {
    queue,
    lesson,
    save,
    owner,
    workspaceId,
    sid,
    sent,
    binding,
    clock,
    access,
    student,
    db,
    data,
    revision,
  } = await simulation(t, [503])
  await lesson()
  save()
  await queue.process()
  assert.equal(sent.length, 1)
  await owner(access + student, { previous: binding }, 200, 'DELETE')
  clock(moment + 6 * minute)
  await queue.process()
  assert.equal(sent.length, 1)
  assert.equal(queue.deliver(sid, sent[0].tag), false)
  await owner(
    'workspace',
    { workspaceId, revision, data: { ...data, students: data.students.slice(1) } },
    200,
    'PUT',
  )
  for (const table of ['reminder_settings', 'reminder_devices', 'reminder_jobs'])
    assert.equal(db.prepare('SELECT count(*) n FROM ' + table).get()?.n, 0)
})

test('Um 410 atrasado não exclui o novo consentimento neste mesmo endpoint', async (t) => {
  const { queue, sid, binding, lesson, save, suspend, sent } = await simulation(t, [410])
  await lesson()
  save()
  let resume!: () => void
  suspend(
    new Promise<void>((resolve) => {
      resume = resolve
    }),
  )
  const previous = queue.process()
  assert.equal(sent.length, 1)
  save({ revision: 1, subscription: null })
  save({ revision: 2 })
  resume()
  await previous
  assert.equal(queue.read(sid, binding).push, true)
  assert.equal(queue.deliver(sid, sent[0].tag), false)
})

test('Aluno com o mesmo identificador em outra conta não recebe nem expõe eventos alheios', async (t) => {
  const { queue, sid, binding, data, student, save, sent, url, owner, workspaceId, revision } =
    await simulation(t)
  const outsider = client(url)
  await outsider('register', { email: 'outra-conta@example.org', name: 'João', password })
  const other = await outsider('workspace')
  const copy = structuredClone(data)
  copy.students[0].invoices = [
    { id: randomUUID(), plan: 'Plano de outra conta', amount: 18200, due: '2038-01-13', paid: '' },
  ]
  await outsider(
    'workspace',
    { workspaceId: other.workspaceId, revision: other.revision, data: copy },
    200,
    'PUT',
  )
  await outsider('calendar/' + other.workspaceId, {
    student,
    member: null,
    zone: 'UTC',
    local: '2038-01-13T12:40',
    minutes: 5,
  })
  await outsider(get(binding), undefined, 401)
  await outsider(path, { ...settings, binding }, 401, 'PUT')
  save()
  await queue.process()
  assert.deepEqual(queue.read(sid, binding).notices, [])
  assert.equal(sent.length, 0)
  await owner(
    'workspace',
    { workspaceId, revision, data: { ...data, students: data.students.slice(1) } },
    200,
    'PUT',
  )
  assert.throws(() => queue.read(sid, binding), { status: 401 })
})

test('Trocar o fuso não repete a mesma fatura, inclusive depois de terminar o dia no fuso anterior', async (t) => {
  const { queue, invoice, save, sent, sid, clock } = await simulation(t)
  await invoice()
  save()
  await queue.process()
  assert.equal(queue.deliver(sid, sent[0].tag), true)
  save({ revision: 1, zone: 'UTC' })
  await queue.process()
  assert.equal(sent.length, 1)
  clock(Date.parse('2038-01-14T03:30Z'))
  save({ revision: 2, zone: 'Pacific/Honolulu' })
  await queue.process()
  assert.equal(sent.length, 1)
})
test('Ao voltar ao fuso anterior, um envio antigo não pode confirmar uma segunda exibição', async (t) => {
  const { queue, invoice, save, sent, sid } = await simulation(t)
  await invoice()
  save()
  await queue.process()
  save({ revision: 1, zone: 'UTC' })
  await queue.process()
  assert.equal(sent.length, 2)
  assert.equal(queue.deliver(sid, sent[1].tag), true)
  save({ revision: 2 })
  assert.equal(queue.deliver(sid, sent[0].tag), false)
})
test('A renovação direta das chaves protege o mesmo endpoint de um 410 tardio', async (t) => {
  const { queue, subscription, sid, binding, lesson, save, suspend, sent } = await simulation(t, [410])
  await lesson()
  save()
  let release!: () => void
  suspend(
    new Promise<void>((resolve) => {
      release = resolve
    }),
  )
  const previous = queue.process()
  assert.equal(sent.length, 1)
  save({ revision: 1, subscription: { ...subscription, keys: device().keys } })
  release()
  await previous
  assert.equal(queue.read(sid, binding).push, true)
  assert.equal(queue.deliver(sid, sent[0].tag), false)
  await queue.process()
  assert.equal(sent.length, 2)
  assert.notEqual(sent[0].tag, sent[1].tag)
  assert.equal(queue.deliver(sid, sent[1].tag), true)
})
test('Excluir o aluno diretamente elimina inscrição, preferências e tentativas pendentes', async (t) => {
  const { queue, invoice, save, owner, workspaceId, data, db } = await simulation(t, [503])
  const { revision } = await invoice()
  save()
  await queue.process()
  const counts = () =>
    ['reminder_settings', 'reminder_devices', 'reminder_jobs'].map(
      (table) => db.prepare('SELECT count(*) n FROM ' + table).get()?.n,
    )
  assert.deepEqual(counts(), [1, 1, 1])
  await owner(
    'workspace',
    { workspaceId, revision, data: { ...data, students: data.students.slice(1) } },
    200,
    'PUT',
  )
  assert.deepEqual(counts(), [0, 0, 0])
})

test('Normalizar a validade da mesma inscrição não renova o limite de tentativas', async (t) => {
  const { save, queue, subscription, lesson, clock, sent } = await simulation(t, [503, 503, 503, 503])
  await lesson()
  save()
  for (const elapsed of [0, 1, 6]) {
    clock(moment + elapsed * minute)
    await queue.process()
  }
  assert.equal(sent.length, 3)
  const { endpoint, keys } = subscription
  for (const [i, device] of [
    { endpoint, keys },
    { endpoint, keys, expirationTime: moment + 60 * minute },
  ].entries()) {
    clock(moment + (16 + i) * minute)
    save({ revision: i + 1, subscription: device })
    await queue.process()
    assert.equal(sent.length, 3)
    assert.equal(new Set(sent.map((item) => item.tag)).size, 1)
  }
})
