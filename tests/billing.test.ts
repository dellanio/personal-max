import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { unzipSync, strFromU8 } from 'fflate'
import { client, launch } from './fixture.ts'
import { seed } from '../server/seed.ts'
import { stripeFixture } from './stripeFixture.ts'
const password = 'senha de testes de cobrança'
async function setup(port: number, t: import('node:test').TestContext) {
  const stripe = await stripeFixture(port)
  t.after(stripe.stop)
  const { url, folder, stop } = await launch(port, stripe.env)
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
