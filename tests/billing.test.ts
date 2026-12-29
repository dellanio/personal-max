import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { randomBytes } from 'node:crypto'
import { generateVAPIDKeys } from 'web-push'
import { unzipSync, strFromU8 } from 'fflate'
import { client, launch } from './fixture.ts'
import { seed } from '../server/seed.ts'
import { invoiceUpdate } from '../src/workspaceInvoices.ts'
import { reminderQueue } from '../server/reminders.ts'
import { openVault } from '../server/vault.ts'
import { stripeFixture } from './stripeFixture.ts'
const password = 'senha de testes de cobrança'
async function setup(port: number, t: import('node:test').TestContext) {
  const stripe = await stripeFixture(port)
  t.after(stripe.stop)
  const { url, folder, stop, restart } = await launch(port, stripe.env)
  t.after(stop)
  const db = new DatabaseSync(folder + '/personal.sqlite')
  t.after(() => db.close())
  const a = client(url),
    b = client(url)
  await a('register', { name: 'Joana', email: 'trainer@example.org', password })
  await b('register', { name: 'Rita', email: 'trainer2@example.org', password })
  const { workspaceId, revision } = await a('workspace')
  const data = seed(true)
  const student = data.students[0]
  student.invoices = [
    { id: crypto.randomUUID(), plan: 'Mensal', amount: 7500, due: '2030-05-05', paid: '' },
  ]
  const { revision: updated } = await a('workspace', { workspaceId, revision, data }, 200, 'PUT')
  const link = await a('publication/publish', {
    workspaceId,
    revision: updated,
    student: student.id,
    block: student.weeks[0].blocks[0].id,
    previous: 0,
  })
  return {
    db,
    folder,
    restart,
    a,
    b,
    stripe,
    workspaceId,
    student,
    link,
    url,
    route: 'billing/' + workspaceId,
    pilot: 'pilot/' + workspaceId,
  }
}
test('Assinatura de teste separada do piloto. Webhook autenticado, renovação e cancelamento sem afetar fichas', async (t) => {
  const { stripe, db, a, b, route, pilot, link, url, workspaceId } = await setup(4018, t)
  const config = await a(route)
  assert.equal(config.enabled, true)
  assert.deepEqual(config.prices, { pro: 2500, studio: 5100 })
  await b(route, undefined, 403)
  await b(route + '/subscription', { plan: 'studio' }, 403)
  const choose = { plan: 'pro' }
  await a(route + '/subscription', { ...choose, amount: 10 }, 400)
  const checkout = await a(route + '/subscription', choose)
  assert.match(checkout.url, /^https:\/\/checkout\.stripe\.com\//)
  assert.equal(stripe.sessions.size, 1)
  const session = [...stripe.sessions.values()][0]
  assert.equal(session.stripeAccount, stripe.platform)
  assert.equal(session.mode, 'subscription')
  assert.equal(session.amount, 2500)
  assert.equal(session.currency, 'brl')
  assert.ok(!JSON.stringify(stripe.requests).includes('Joana'))
  const order = { id: checkout.id }
  assert.equal((await a(route + '/subscription', choose)).url, checkout.url)
  await a(route + '/subscription', { plan: 'studio' }, 409)
  assert.equal(stripe.sessions.size, 1)
  session.state = 'paid'
  assert.equal((await a(route + '?success=1')).subscription.status, 'pending')
  assert.equal((await a(pilot)).subscription.active, 'free')
  const first = stripe.event(session)
  assert.equal((await stripe.send(first, false, true)).status, 400)
  assert.equal((await stripe.send({ ...first, livemode: true })).status, 400)
  assert.equal((await stripe.send({ ...first, account: 'acct_outro' })).status, 400)
  await b(route + '/reconcile', order, 403)
  session.currency = 'eur'
  assert.equal((await stripe.send(first)).status, 422)
  session.currency = 'brl'
  session.amount = 100
  assert.equal((await stripe.send(first)).status, 422)
  session.amount = 2500
  assert.equal((await a(pilot)).subscription.active, 'free')
  const pair = await Promise.all([stripe.send(first), stripe.send(first)])
  assert.deepEqual(
    pair.map((r) => r.status),
    [200, 200],
  )
  assert.equal((await a(pilot)).subscription.active, 'pro')
  assert.equal((await a(pilot)).subscription.ends, session.until * 1000)
  assert.equal(db.prepare('SELECT count(*) n FROM billing_events').get()?.n, 1)
  await a(pilot, { action: 'plan', plan: 'free', version: (await a(pilot)).subscription.version }, 409)
  session.state = 'failed'
  assert.equal((await stripe.send(stripe.event(session, 'invoice.payment_failed'))).status, 200)
  assert.equal((await a(pilot)).subscription.active, 'free')
  session.state = 'paid'
  session.until += 30 * 86400
  session.invoice = 'in_renewed'
  session.intent = 'pi_renewed'
  const renew = stripe.event(session, 'invoice.paid')
  assert.equal((await stripe.send(renew)).status, 200)
  const renewed = await a(pilot)
  assert.equal(renewed.subscription.ends, session.until * 1000)
  assert.equal(renewed.subscription.active, 'pro')
  assert.equal((await stripe.send(renew)).status, 200)
  assert.equal((await a(pilot)).subscription.version, renewed.subscription.version)
  await a(route + '/cancel', order)
  assert.equal(session.state, 'cancelled')
  assert.match((await a(pilot)).history[0].message, /Cancelada/i)
  assert.equal((await a(pilot)).subscription.active, 'free')
  session.state = 'paid'
  assert.equal(
    (await stripe.send(stripe.event(session, 'invoice.paid', { created: first.created }))).status,
    200,
  )
  assert.equal((await a(pilot)).subscription.active, 'free')
  assert.ok((await a('t/' + link.token)).sheet)
  const headers = { 'Content-Type': 'application/json', 'X-Personal-Max': '1' }
  const email = 'trainer@example.org'
  const login = await fetch(url + '/api/login', {
    method: 'POST',
    headers,
    body: JSON.stringify({ email, password }),
  })
  const cookie = login.headers.get('set-cookie')!.split(';')[0]
  const response = await fetch(url + '/api/privacy/' + workspaceId + '/export', {
    method: 'POST',
    headers: { ...headers, cookie },
    body: JSON.stringify({
      scope: 'account',
      current: password,
      revision: (await a('workspace')).revision,
      photos: false,
      files: false,
    }),
  })
  assert.equal(response.status, 200)
  const archive = unzipSync(new Uint8Array(await response.arrayBuffer()))
  assert.ok(archive['pagamentos-teste.json'])
  const contents = strFromU8(archive['pagamentos-teste.json'])
  assert.equal(JSON.parse(contents)[0].status, 'cancelled')
  assert.doesNotMatch(contents, /acct_|cs_test_|whsec_|sub_|pi_|sk_test_/)
  const privacy = 'privacy/' + workspaceId
  await a(
    privacy,
    { current: password, email, confirmation: (await a(privacy)).confirmation, confirm: true },
    200,
    'DELETE',
  )
  for (const table of ['billing_orders', 'billing_events'])
    assert.equal(db.prepare('SELECT count(*) n FROM ' + table).get()?.n, 0)
})
test('Conciliação exige a conta e o valor originais e remove o acesso no estorno', async (t) => {
  const { stripe, a, route, pilot } = await setup(4019, t)
  const order = await a(route + '/subscription', { plan: 'studio' })
  const s = [...stripe.sessions.values()][0]
  const key = { id: order.id }
  s.state = 'paid'
  s.amount++
  await a(route + '/reconcile', key, 422)
  s.amount--
  await a(route + '/reconcile', key)
  assert.equal((await a(pilot)).subscription.active, 'studio')
  s.state = 'refunded'
  assert.equal((await stripe.send(stripe.event(s, 'charge.refunded'))).status, 200)
  assert.equal((await a(route)).subscription.status, 'refunded')
  assert.match((await a(pilot)).history[0].message, /Estornada/i)
  assert.equal((await a(pilot)).subscription.active, 'free')
})
test('Sem configuração o piloto continua gratuito e não cria checkouts', async (t) => {
  const { url, stop } = await launch(4020, { BILLING_SANDBOX: '' })
  t.after(stop)
  const api = client(url)
  await api('register', { name: 'Clara', email: 'clara@example.org', password })
  const { workspaceId } = await api('workspace')
  assert.deepEqual(await api('billing/' + workspaceId), { enabled: false })
  await api('billing/' + workspaceId + '/subscription', { plan: 'pro' }, 503)
})

test('Conta da plataforma divergente bloqueia o checkout. Cancelar uma página aberta a expira sem crédito.', async (t) => {
  const { stripe, a, route, pilot } = await setup(4022, t)
  stripe.setAccount('acct_different')
  await a(route + '/subscription', { plan: 'pro' }, 422)
  assert.equal(stripe.sessions.size, 0)
  stripe.setAccount(stripe.platform)
  const { id } = await a(route + '/subscription', { plan: 'pro' })
  await a(route + '/cancel', { id })
  const session = [...stripe.sessions.values()][0]
  assert.equal(session.state, 'expired')
  assert.equal((await a(pilot)).subscription.active, 'free')
  session.state = 'paid'
  await stripe.send(stripe.event(session))
  assert.equal((await a(pilot)).subscription.active, 'free')
})

test('Recebimento direto na conta conectada. Pagamento único, assinatura separada, estorno e exclusão', async (t) => {
  const { stripe, a, b, db, route, student, workspaceId, pilot } = await setup(4023, t)
  const invoice = student.invoices![0]
  const input = { student: student.id, invoice: invoice.id, revision: (await a('workspace')).revision }
  await a(route + '/receipt', input, 409)
  await b(route + '/connect', {}, 403)
  await a(route + '/connect', { account: stripe.platform }, 400)
  const link = await a(route + '/connect', {})
  assert.match(link.url, /^https:\/\/connect.stripe.com\//)
  const connected = [...stripe.accounts.values()][0]
  assert.equal((await a(route)).connection, 'pending')
  await a(route + '/receipt', input, 409)
  connected.ready = true
  await a(route + '/account', {})
  assert.equal((await a(route)).connection, 'ready')
  await a(route + '/receipt', { ...input, amount: 1 }, 400)
  await b(route + '/receipt', input, 403)
  await a(route + '/receipt', { ...input, invoice: crypto.randomUUID() }, 404)
  const checkout = await a(route + '/receipt', input)
  const session = [...stripe.sessions.values()][0]
  assert.equal(session.stripeAccount, connected.id)
  assert.notEqual(session.stripeAccount, stripe.platform)
  assert.equal(session.mode, 'payment')
  assert.equal(session.amount, invoice.amount)
  const key = { id: checkout.id }
  assert.equal((await a(route + '/receipt', input)).url, checkout.url)
  assert.equal(stripe.sessions.size, 1)
  const state = () => a('workspace')
  const before = await state()
  session.state = 'paid'
  const stamp = stripe.event(session)
  assert.equal((await stripe.send(stamp)).status, 400)
  assert.equal((await stripe.send(stamp, true, true)).status, 400)
  assert.equal((await stripe.send({ ...stamp, account: stripe.platform }, true)).status, 400)
  assert.equal((await state()).revision, before.revision)
  session.amount++
  assert.equal((await stripe.send(stamp, true)).status, 422)
  session.amount--
  assert.equal((await stripe.send(stamp, true)).status, 200)
  assert.equal((await stripe.send(stamp, true)).status, 200)
  await a(route + '/reconcile', key)
  const settled = await state()
  assert.equal(settled.revision, before.revision + 1)
  assert.match(settled.data.students[0].invoices[0].paid, /^\d{4}-\d\d-\d\d$/)
  assert.equal((await a(pilot)).subscription.active, 'free')
  assert.equal((await a(route)).receipts[0].status, 'paid')
  settled.data.students[0].invoices[0].paid = ''
  await a('workspace', { workspaceId, data: settled.data, revision: settled.revision }, 409, 'PUT')
  session.state = 'refunded'
  const refund = stripe.event(session, 'charge.refunded')
  assert.equal((await stripe.send(refund, true)).status, 200)
  assert.equal((await stripe.send(refund, true)).status, 200)
  assert.equal((await state()).data.students[0].invoices[0].paid, '')
  assert.equal((await state()).revision, settled.revision + 1)
  session.state = 'paid'
  await stripe.send(stripe.event(session, 'payment_intent.succeeded', { created: stamp.created }), true)
  assert.equal((await state()).data.students[0].invoices[0].paid, '')
  await a(route + '/disconnect', {})
  assert.equal((await a(route)).connection, 'paused')
  await a(route + '/receipt', input, 409)
  assert.ok(!JSON.stringify(stripe.requests).includes(student.name))
  const current = await state()
  await a('publication/revoke', {
    workspaceId,
    revision: current.revision,
    previous: current.links[0].version,
    block: student.weeks[0].blocks[0].id,
    student: student.id,
  })
  const after = await state()
  after.data.students = after.data.students.slice(1)
  await a('workspace', { data: after.data, workspaceId, revision: after.revision }, 200, 'PUT')
  assert.equal(db.prepare('SELECT count(*) n FROM billing_orders WHERE student IS NOT NULL').get()?.n, 0)
  assert.equal(db.prepare('SELECT count(*) n FROM billing_events').get()?.n, 0)
})
test('A conciliação não sobrescreve o Pix manual ou as alterações da fatura', async (t) => {
  const { stripe, a, route, student, workspaceId } = await setup(4024, t)
  await a(route + '/connect', {})
  const account = [...stripe.accounts.values()][0]
  account.ready = true
  await a(route + '/account', {})
  const invoice = student.invoices![0]
  await a(route + '/receipt', {
    student: student.id,
    invoice: invoice.id,
    revision: (await a('workspace')).revision,
  })
  const current = await a('workspace')
  const manual = '2026-04-14'
  current.data.students[0].invoices[0].paid = manual
  await a('workspace', { data: current.data, workspaceId, revision: current.revision }, 200, 'PUT')
  const session = [...stripe.sessions.values()][0]
  session.state = 'paid'
  await stripe.send(stripe.event(session), true)
  assert.equal((await a(route)).receipts[0].status, 'conflict')
  session.state = 'refunded'
  await stripe.send(stripe.event(session, 'charge.refunded'), true)
  assert.equal((await a('workspace')).data.students[0].invoices[0].paid, manual)
})

async function directTest(t: import('node:test').TestContext) {
  const app = await setup(4024, t)
  const { stripe, a, route, student } = app
  await a(route + '/connect', {})
  const account = [...stripe.accounts.values()][0]
  account.ready = true
  await a(route + '/account', {})
  const input = {
    student: student.id,
    invoice: student.invoices![0].id,
    revision: (await a('workspace')).revision,
  }
  const checkout = await a(route + '/receipt', input)
  return { ...app, account, input, checkout, session: [...stripe.sessions.values()][0] }
}

test('Recebimento parcial ou disputado exige revisão sem desfazer a baixa integral', async (t) => {
  const { stripe, a, route, session } = await directTest(t)
  session.state = 'paid'
  await stripe.send(stripe.event(session), true)
  const before = await a('workspace')
  session.disputed = true
  assert.equal((await stripe.send(stripe.event(session, 'charge.dispute.created'), true)).status, 200)
  assert.equal((await a(route)).receipts[0].status, 'conflict')
  assert.equal((await a('workspace')).revision, before.revision)
  session.disputed = false
  await stripe.send(stripe.event(session, 'charge.dispute.closed'), true)
  assert.equal((await a(route)).receipts[0].status, 'paid')
  session.partialRefund = 1000
  await stripe.send(stripe.event(session, 'charge.refunded'), true)
  assert.equal((await a(route)).receipts[0].status, 'conflict')
  assert.equal((await a('workspace')).revision, before.revision)
  session.state = 'refunded'
  await stripe.send(stripe.event(session, 'charge.refunded'), true)
  assert.equal((await a('workspace')).data.students[0].invoices[0].paid, '')
})

test('Fatura editada não é liquidada pelo link antigo e admite nova cobrança após estorno integral', async (t) => {
  const { a, route, stripe, session, workspaceId, input } = await directTest(t)
  const { revision, data } = await a('workspace')
  data.students[0].invoices[0].amount = 9500
  await a('workspace', { workspaceId, revision, data }, 200, 'PUT')
  await a(route + '/receipt', input, 409)
  session.state = 'paid'
  await stripe.send(stripe.event(session), true)
  assert.equal((await a(route)).receipts[0].status, 'conflict')
  assert.equal((await a('workspace')).data.students[0].invoices[0].paid, '')
  session.state = 'refunded'
  await stripe.send(stripe.event(session, 'charge.refunded'), true)
  assert.equal((await a(route)).receipts[0].status, 'refunded')
  const next = await a(route + '/receipt', { ...input, revision: (await a('workspace')).revision })
  const latest = [...stripe.sessions.values()].at(-1)!
  assert.equal(latest.amount, 9500)
  latest.state = 'paid'
  await a(route + '/reconcile', { id: next.id })
  const paid = await a('workspace')
  assert.ok(paid.data.students[0].invoices[0].paid)
  await stripe.send(stripe.event(session, 'charge.refunded'), true)
  assert.equal((await a('workspace')).revision, paid.revision)
})

test('Evento assinado truncado não aciona o provedor nem credita uma assinatura', async (t) => {
  const { stripe, a, route, pilot } = await setup(4024, t)
  await a(route + '/subscription', { plan: 'studio' })
  const s = [...stripe.sessions.values()][0]
  s.state = 'paid'
  const count = stripe.requests.length
  for (const data of [null, {}, { object: { id: [] } }, { object: { id: '' } }])
    assert.equal((await stripe.send({ ...stripe.event(s), data })).status, 400)
  assert.equal(stripe.requests.length, count)
  assert.equal((await a(pilot)).subscription.active, 'free')
})
test('Pode cancelar uma reserva que falhou antes de emitir qualquer link', async (t) => {
  const { stripe, a, route, pilot } = await setup(4024, t)
  stripe.setAccount('acct_outra')
  await a(route + '/subscription', { plan: 'studio' }, 422)
  const pending = (await a(route)).subscription
  assert.equal(pending.status, 'pending')
  await a(route + '/cancel', { id: pending.id })
  assert.equal((await a(route)).subscription.status, 'cancelled')
  assert.equal((await a(pilot)).subscription.active, 'free')
  assert.equal(stripe.sessions.size, 0)
  stripe.setAccount(stripe.platform)
  await a(route + '/subscription', { plan: 'pro' })
  assert.equal(stripe.sessions.size, 1)
})

test('A versão da cobrança selecionada deve continuar atual após confirmar o vínculo', async (t) => {
  const { stripe, a, route, student, workspaceId } = await setup(4024, t)
  await a(route + '/connect', {})
  const account = [...stripe.accounts.values()][0]
  account.ready = true
  await a(route + '/account', {})
  const current = await a('workspace')
  const wait = stripe.hold('/accounts/' + account.id)
  const input = { student: student.id, invoice: student.invoices![0].id, revision: current.revision }
  const request = a(route + '/receipt', input, 409)
  try {
    await Promise.race([wait.reached, request])
    current.data.students[0].invoices[0].amount = 9500
    await a('workspace', { data: current.data, workspaceId, revision: current.revision }, 200, 'PUT')
  } finally {
    wait.resume()
  }
  await request
  assert.equal(stripe.sessions.size, 0)
  await a(route + '/receipt', { student: input.student, invoice: input.invoice }, 400)
})

test('Estorno concorrente à primeira conferência prevalece sem depender de reentrega', async (t) => {
  const { stripe, a, route, session, checkout } = await directTest(t)
  session.state = 'paid'
  const wait = stripe.hold('/payment_intents/' + session.intent)
  const request = a(route + '/reconcile', { id: checkout.id }, [200, 409])
  try {
    await wait.reached
    session.state = 'refunded'
    assert.equal((await stripe.send(stripe.event(session, 'charge.refunded'), true)).status, 200)
  } finally {
    wait.resume()
  }
  await request
  assert.equal((await a(route)).receipts[0].status, 'refunded')
  assert.equal((await a('workspace')).data.students[0].invoices[0].paid, '')
})

test('Falha assíncrona do checkout concluído permite encerrar e tentar de novo com segurança', async (t) => {
  const { stripe, a, route, input, session, checkout } = await directTest(t)
  session.state = 'failed'
  await stripe.send(stripe.event(session, 'checkout.session.async_payment_failed'), true)
  assert.equal((await a(route)).receipts[0].status, 'failed')
  await a(route + '/receipt', input, 409)
  const closed = await a(route + '/cancel', { id: checkout.id })
  assert.equal(closed.status, 'cancelled')
  const next = await a(route + '/receipt', input)
  assert.notEqual(next.id, checkout.id)
  assert.equal(stripe.sessions.size, 2)
  assert.equal([...stripe.sessions.values()].filter((s) => s.state === 'open').length, 1)
  await stripe.send(stripe.event(session, 'checkout.session.async_payment_failed'), true)
  assert.equal((await a(route)).receipts[0].status, 'pending')
})

test('Disputa anterior à baixa se resolve com um único recebimento e mantém o Pix manual', async (t) => {
  const { stripe, a, route, session } = await directTest(t)
  session.state = 'paid'
  session.disputed = true
  const before = await a('workspace')
  await stripe.send(stripe.event(session), true)
  assert.equal((await a('workspace')).revision, before.revision)
  session.disputed = false
  await stripe.send(stripe.event(session, 'charge.dispute.closed'), true)
  await stripe.send(stripe.event(session, 'charge.dispute.closed'), true)
  const after = await a('workspace')
  assert.equal(after.revision, before.revision + 1)
  assert.ok(after.data.students[0].invoices[0].paid)
  assert.equal((await a(route)).receipts[0].status, 'paid')
})

test('A exportação de pagamentos separa dois alunos e a exclusão da conta elimina o perfil conectado', async (t) => {
  const { stripe, a, route, url, db, workspaceId, student, session } = await directTest(t)
  session.state = 'paid'
  await stripe.send(stripe.event(session), true)
  const current = await a('workspace')
  const other = current.data.students[1]
  const invoice = { id: crypto.randomUUID(), amount: 18900, plan: 'Pilates', due: '2030-06-30', paid: '' }
  other.invoices = [invoice]
  const { revision } = await a(
    'workspace',
    { workspaceId, data: current.data, revision: current.revision },
    200,
    'PUT',
  )
  await a(route + '/receipt', { student: other.id, invoice: invoice.id, revision })
  const email = 'trainer@example.org'
  const headers = { 'Content-Type': 'application/json', 'X-Personal-Max': '1' }
  const login = await fetch(url + '/api/login', {
    method: 'POST',
    headers,
    body: JSON.stringify({ email, password }),
  })
  const cookie = login.headers.get('set-cookie')!.split(';')[0]
  for (const scope of [
    { scope: 'student', student: student.id },
    { scope: 'student', student: other.id },
    { scope: 'account' },
  ]) {
    const response = await fetch(url + '/api/privacy/' + workspaceId + '/export', {
      method: 'POST',
      headers: { ...headers, cookie },
      body: JSON.stringify({ ...scope, current: password, revision, photos: false, files: false }),
    })
    assert.equal(response.status, 200)
    const zip = unzipSync(new Uint8Array(await response.arrayBuffer()))
    const payload = strFromU8(zip['pagamentos-teste.json'])
    const rows = JSON.parse(payload)
    assert.doesNotMatch(payload, /acct_|cs_test_|whsec_|sub_|pi_|sk_test_/)
    assert.deepEqual(
      rows.map((r: { amount: number }) => r.amount).sort((x: number, y: number) => x - y),
      scope.scope === 'account' ? [7500, 18900] : [scope.student === student.id ? 7500 : 18900],
    )
    if (scope.scope === 'account')
      assert.deepEqual(JSON.parse(strFromU8(zip['recebimento-teste.json'])), { status: 'ready' })
    else assert.equal(zip['recebimento-teste.json'], undefined)
  }
  const privacy = 'privacy/' + workspaceId
  await a(
    privacy,
    { current: password, email, confirmation: (await a(privacy)).confirmation, confirm: true },
    200,
    'DELETE',
  )
  for (const table of ['billing_orders', 'billing_events', 'billing_profiles'])
    assert.equal(db.prepare('SELECT count(*) n FROM ' + table).get()?.n, 0)
})

test('Encerrar uma tentativa recusada exige nova leitura e conserva o pagamento confirmado no intervalo', async (t) => {
  const { stripe, a, route, session, checkout } = await directTest(t)
  session.state = 'failed'
  await stripe.send(stripe.event(session, 'checkout.session.async_payment_failed'), true)
  session.state = 'paid'
  const result = await a(route + '/cancel', { id: checkout.id })
  assert.equal(result.status, 'paid')
  const state = await a('workspace')
  const student = state.data.students[0]
  assert.ok(student.invoices[0].paid)
  await a(
    route + '/receipt',
    { student: student.id, invoice: student.invoices[0].id, revision: state.revision },
    409,
  )
  assert.equal(stripe.sessions.size, 1)
})

test('Pagamento durante o encerramento recusado continua conciliável e impede um segundo link', async (t) => {
  const { stripe, a, route, input, session, checkout } = await directTest(t)
  session.state = 'failed'
  await stripe.send(stripe.event(session, 'checkout.session.async_payment_failed'), true)
  const wait = stripe.hold('/payment_intents/' + session.intent)
  const request = a(route + '/cancel', { id: checkout.id }, 409)
  try {
    await wait.reached
    session.state = 'paid'
  } finally {
    wait.resume()
  }
  await request
  await a(route + '/receipt', input, 409)
  await stripe.send(stripe.event(session, 'payment_intent.succeeded'), true)
  assert.equal((await a(route)).receipts[0].status, 'paid')
  const state = await a('workspace')
  assert.ok(state.data.students[0].invoices[0].paid)
  await a(route + '/receipt', { ...input, revision: state.revision }, 409)
  assert.equal(stripe.sessions.size, 1)
})
test('A confirmação de exclusão acompanha o cadastro de recebimentos e novos pedidos de teste', async (t) => {
  const { a, route, workspaceId } = await setup(4024, t)
  const privacy = 'privacy/' + workspaceId
  const before = await a(privacy)
  await a(route + '/connect', {})
  const email = 'trainer@example.org'
  const stale = (confirmation: string) =>
    a(privacy, { current: password, email, confirmation, confirm: true }, 409, 'DELETE')
  await stale(before.confirmation)
  const next = await a(privacy)
  assert.equal(next.impact.paymentProfiles, 1)
  await a(route + '/subscription', { plan: 'pro' })
  await stale(next.confirmation)
  assert.equal((await a(privacy)).impact.payments, 1)
})
test('A baixa automática interrompe o aviso do aluno e um estorno integral reabre a pendência sem expor valores', async (t) => {
  const { stripe, db, folder, workspaceId, student, session } = await directTest(t)
  const now = Date.parse(student.invoices![0].due + 'T12:00:00Z')
  const expires = now + 24 * 3600000
  const binding = crypto.randomUUID(),
    sid = crypto.randomUUID()
  db.prepare(
    'INSERT INTO portal_access(id,owner,student,email,created,verified,expires) VALUES(?,?,?,?,?,?,?)',
  ).run(
    binding,
    workspaceId,
    student.id,
    'pupil@example.org',
    new Date().toISOString(),
    new Date().toISOString(),
    expires,
  )
  // Keep one notification pending and one already shown for the same due date.
  const second = crypto.randomUUID()
  const tags = new Map<string, string>()
  let sent = 0
  const queue = reminderQueue(
    db,
    openVault(db, folder),
    {
      publicKey: generateVAPIDKeys().publicKey,
      async send(target, payload) {
        const message = JSON.parse(payload)
        assert.deepEqual(Object.keys(message), ['tag'])
        tags.set(target.endpoint, message.tag)
        sent++
      },
    },
    () => now,
  )
  const endpoint = (id: string) => 'https://fcm.googleapis.com/fcm/send/' + id
  for (const [revision, device] of [sid, second].entries()) {
    db.prepare('INSERT INTO portal_sessions(digest,binding,expires) VALUES(?,?,?)').run(
      device,
      binding,
      expires,
    )
    queue.save(device, {
      binding,
      revision,
      internal: true,
      lessons: false,
      invoices: true,
      zone: 'America/Sao_Paulo',
      quietStart: '22:00',
      quietEnd: '07:00',
      subscription: {
        endpoint: endpoint(device),
        keys: { p256dh: generateVAPIDKeys().publicKey, auth: randomBytes(16).toString('base64url') },
        expirationTime: null,
      },
    })
  }
  await queue.process()
  assert.equal(sent, 2)
  const pending = tags.get(endpoint(sid))!,
    shown = tags.get(endpoint(second))!
  assert.equal(queue.deliver(second, shown), true)
  const notices = () => queue.read(sid, binding).notices
  const due = [{ kind: 'invoice', at: now }]
  assert.deepEqual(notices(), due)
  session.state = 'paid'
  assert.equal((await stripe.send(stripe.event(session), true)).status, 200)
  assert.deepEqual(notices(), [])
  assert.equal(queue.deliver(sid, pending), false, 'Revalidar a baixa no momento de exibir')
  session.state = 'refunded'
  assert.equal((await stripe.send(stripe.event(session, 'charge.refunded'), true)).status, 200)
  assert.deepEqual(notices(), due)
  await queue.process()
  assert.equal(sent, 2, 'O estorno não duplica lembretes para o mesmo aparelho e vencimento')
  assert.equal(queue.deliver(second, shown), false)
  assert.equal(queue.deliver(sid, pending), true)
  assert.equal(queue.deliver(sid, pending), false)
})

async function interrupt(
  hold: { reached: Promise<void>; resume: () => void },
  request: Promise<unknown>,
  during: () => Promise<unknown>,
) {
  try {
    await Promise.race([hold.reached, request])
    await during()
  } finally {
    hold.resume()
  }
  await request
}

for (const operation of ['expirar checkout', 'cancelar assinatura', 'encerrar pagamento recusado']) {
  test('Logout durante a consulta impede ' + operation, async (t) => {
    const direct = operation === 'encerrar pagamento recusado'
    const app = direct ? await directTest(t) : await setup(4025, t)
    const { stripe, a, route, db } = app
    if (!direct) await a(route + '/subscription', { plan: 'pro' })
    const session = [...stripe.sessions.values()][0]
    const open = operation === 'expirar checkout'
    if (!open) {
      session.state = direct ? 'failed' : 'paid'
      assert.equal((await stripe.send(stripe.event(session), direct)).status, 200)
    }
    const path = open
      ? '/checkout/sessions/' + session.id
      : direct
        ? '/payment_intents/' + session.intent
        : '/subscriptions/' + session.sub
    const before = stripe.requests.length
    await interrupt(stripe.hold(path), a(route + '/cancel', { id: session.ref }, 401), () =>
      a('logout', {}),
    )
    assert.equal(session.state, open ? 'open' : direct ? 'failed' : 'paid')
    assert.ok(stripe.requests.slice(before).every((r) => r.method === 'GET'))
    assert.equal(
      db.prepare('SELECT status FROM billing_orders WHERE id=?').get(session.ref)?.status,
      open ? 'pending' : direct ? 'failed' : 'active',
    )
    // An authenticated provider event remains independent of the trainer's session.
    session.state = direct ? 'paid' : 'cancelled'
    assert.equal((await stripe.send(stripe.event(session), direct)).status, 200)
    assert.equal(
      db.prepare('SELECT status FROM billing_orders WHERE id=?').get(session.ref)?.status,
      direct ? 'paid' : 'cancelled',
    )
  })
}

for (const action of ['subscription', 'connect']) {
  test(
    'Logout durante a consulta da plataforma impede criar ' + (action === 'connect' ? 'conta' : 'checkout'),
    async (t) => {
      const { stripe, a, route } = await setup(4025, t)
      await interrupt(
        stripe.hold('/account'),
        a(route + '/' + action, action === 'connect' ? {} : { plan: 'studio' }, 401),
        () => a('logout', {}),
      )
      assert.equal(stripe.accounts.size, 0)
      assert.equal(stripe.sessions.size, 0)
    },
  )
}

test('Nova revisão por evento assinado impede cancelamento com leitura antiga', async (t) => {
  const { stripe, a, route } = await setup(4025, t)
  const { id } = await a(route + '/subscription', { plan: 'pro' })
  const session = [...stripe.sessions.values()][0]
  session.state = 'paid'
  await stripe.send(stripe.event(session))
  await interrupt(
    stripe.hold('/subscriptions/' + session.sub),
    a(route + '/cancel', { id }, 409),
    async () => assert.equal((await stripe.send(stripe.event(session, 'invoice.paid'))).status, 200),
  )
  assert.equal(session.state, 'paid')
  assert.equal((await a(route)).subscription.status, 'active')
})

test('Alterar o vínculo durante a consulta exige conferir o pedido antes de expirar o checkout', async (t) => {
  const { stripe, a, route, session, checkout } = await directTest(t)
  await interrupt(
    stripe.hold('/checkout/sessions/' + session.id),
    a(route + '/cancel', { id: checkout.id }, 409),
    () => a(route + '/disconnect', {}),
  )
  assert.equal(session.state, 'open')
  await a(route + '/cancel', { id: checkout.id })
  assert.equal(session.state, 'expired')
})

test('Só uma mudança remota restrita às faturas aceita os rascunhos e históricos intactos', () => {
  const original = seed(true)
  const [a, b] = original.students
  a.invoices = [{ id: crypto.randomUUID(), plan: 'Grupo', due: '2030-05-01', amount: 9900, paid: '' }]
  b.invoices = [{ ...a.invoices[0], id: crypto.randomUUID() }]
  const remote = structuredClone(original)
  remote.students[0].invoices![0].paid = '2030-04-22'
  const apply = invoiceUpdate(original, remote)!
  const draft = structuredClone(original)
  draft.students[1].weeks[0].blocks[0].note = 'Em edição'
  draft.students.reverse()
  const merged = apply(draft)!
  assert.equal(merged.students.find((s) => s.id === a.id)?.invoices?.[0].paid, '2030-04-22')
  assert.equal(merged.students.find((s) => s.id === b.id)?.weeks[0].blocks[0].note, 'Em edição')
  assert.equal(a.invoices[0].paid, '')
  assert.equal(apply({ ...draft, students: draft.students.filter((s) => s.id !== a.id) }), undefined)
  draft.students.find((s) => s.id === b.id)!.invoices![0].amount = 8500
  assert.equal(apply(draft), undefined, 'Uma alteração local até em outra fatura impede a conciliação')
  assert.equal(invoiceUpdate(original, original), undefined)
  remote.students[1].weeks[0].blocks[0].note = 'Equipe'
  assert.equal(invoiceUpdate(original, remote), undefined)
})

async function removalTest(t: import('node:test').TestContext) {
  const app = await directTest(t)
  const { a, route, student, workspaceId, link } = app
  await a('publication/revoke', {
    workspaceId,
    revision: (await a('workspace')).revision,
    previous: link.version,
    block: student.weeks[0].blocks[0].id,
    student: student.id,
  })
  const current = await a('workspace')
  const data = { ...current.data, students: current.data.students.slice(1) }
  const remove = (studentRemoval?: unknown, status = 409) =>
    a(
      'workspace',
      {
        workspaceId,
        data,
        revision: current.revision,
        studentRemoval,
      },
      status,
      'PUT',
    )
  const path = route + '/student-removal/' + student.id
  return { ...app, path, remove, other: data.students[0] }
}

test('Excluir aluno com recebimento pendente exige confirmação local independente da conta', async (t) => {
  const { a, b, db, path, route, workspaceId, student, other, remove, session, stripe } =
    await removalTest(t)
  await remove()
  assert.equal((await a('workspace')).data.students[0].id, student.id)
  await b(path, undefined, 403)
  await a(route + '/student-removal/inexistente', undefined, 404)
  const check = await a(path)
  assert.deepEqual(check.pending, [{ amount: 7500, status: 'pending', invoice: student.invoices![0].id }])
  assert.doesNotMatch(JSON.stringify(check), /acct_|cs_test_|whsec_|sub_|pi_|sk_test_/)
  const consent = { student: student.id, localOnly: true, confirmation: check.confirmation }
  await remove({ ...consent, localOnly: false }, 400)
  await remove({ ...consent, student: other.id })
  await remove({ ...consent, confirmation: (await a('privacy/' + workspaceId)).confirmation })
  assert.equal((await a('workspace')).data.students[0].id, student.id)
  const requests = stripe.requests.length
  await remove(consent, 200)
  assert.equal(stripe.requests.length, requests)
  assert.equal(session.state, 'open')
  assert.equal((await a('workspace')).data.students[0].id, other.id)
  assert.equal((await a(route)).connection, 'ready')
  assert.equal(db.prepare('SELECT count(*) n FROM billing_orders WHERE student=?').get(student.id)?.n, 0)
  await a(path, undefined, 404)
})

test('Trocar uma tentativa por outra de mesmo valor e mudar a situação invalidam a confirmação do aluno', async (t) => {
  const { stripe, a, route, path, student, remove, checkout, input, db } = await removalTest(t)
  const confirm = async () => ({
    student: student.id,
    localOnly: true,
    confirmation: (await a(path)).confirmation,
  })
  await remove({ student: student.id, localOnly: true, confirmation: '0'.repeat(64) })
  const stale = await confirm()
  await a(route + '/cancel', { id: checkout.id })
  await a(route + '/receipt', input)
  const fresh = await confirm()
  assert.notEqual(fresh.confirmation, stale.confirmation)
  await remove(stale)
  const session = [...stripe.sessions.values()].at(-1)!
  session.state = 'failed'
  assert.equal(
    (await stripe.send(stripe.event(session, 'checkout.session.async_payment_failed'), true)).status,
    200,
  )
  await remove(fresh)
  const latest = await confirm()
  assert.notEqual(latest.confirmation, fresh.confirmation)
  assert.equal((await a(path)).pending[0].status, 'failed')
  const requests = stripe.requests.length
  await remove(latest, 200)
  assert.equal(stripe.requests.length, requests)
  assert.equal(session.state, 'failed')
  assert.equal(db.prepare('SELECT count(*) n FROM billing_orders').get()?.n, 0)
  assert.equal(db.prepare('SELECT count(*) n FROM billing_events').get()?.n, 0)
})

test('Mesmo sem o sandbox, a exclusão exige ciência do pedido aberto após a primeira consulta', async (t) => {
  const { stripe, a, route, path, student, remove, checkout, input, restart } = await removalTest(t)
  await a(route + '/cancel', { id: checkout.id })
  const empty = await a(path)
  assert.equal(empty.confirmation, null)
  await a(route + '/receipt', input)
  await restart({ BILLING_SANDBOX: '' })
  await remove()
  const check = await a(path)
  assert.equal(check.pending.length, 1)
  assert.equal(check.canReview, false)
  const requests = stripe.requests.length
  await remove({ student: student.id, localOnly: true, confirmation: check.confirmation }, 200)
  assert.equal(stripe.requests.length, requests)
  assert.equal([...stripe.sessions.values()].at(-1)?.state, 'open')
})
