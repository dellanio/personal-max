import { createServer } from 'node:http'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import Stripe from 'stripe'

function gate() {
  let resolve!: () => void
  const promise = new Promise<void>((done) => {
    resolve = done
  })
  return { resolve, promise }
}
const platform = 'acct_pmplatform'
const secret = 'whsec_' + randomUUID(),
  connected = 'whsec_' + randomUUID()
const key = 'sk_test_' + randomUUID().replaceAll('-', '')
const sdk = new Stripe(key)
type Session = {
  id: string
  stripeAccount: string
  mode: string
  amount: number
  currency: string
  ref: string
  disputed?: boolean
  partialRefund?: number
  state: 'open' | 'failed' | 'paid' | 'cancelled' | 'refunded' | 'expired'
  until: number
  sub: string
  intent: string
  invoice: string
  sequence: number
}
const second = () => Math.floor(Date.now() / 1000)
export async function stripeFixture(port: number) {
  const sessions = new Map<string, Session>()
  const accounts = new Map<string, { id: string; binding: string; ready: boolean }>()
  const requests: { path: string; account: string; method: string; data: string }[] = []
  const keys = new Map<string, string>()
  let platformId = platform
  function hold(path: string) {
    const reached = gate(),
      release = gate()
    delay = { path, reached, release }
    return { reached: reached.promise, resume: release.resolve }
  }
  let delay:
    { path: string; reached: ReturnType<typeof gate>; release: ReturnType<typeof gate> } | undefined
  const server = createServer(async (req, res) => {
    if (req.headers.authorization !== 'Bearer ' + key) {
      res.writeHead(401)
      res.end()
      return
    }
    let data = ''
    for await (const body of req) data += body
    const path = req.url!.split('?')[0].slice(3)
    const values = new URLSearchParams(data)
    const method = req.method!
    const account = String(req.headers['stripe-account'] || platformId)
    requests.push({ path, account, method, data })
    const reply = (value: unknown, code = 200) => {
      const body = JSON.stringify(value)
      function finish() {
        res.writeHead(code, { 'Content-Type': 'application/json' })
        res.end(body)
      }
      if (delay?.path === path) {
        const wait = delay
        delay = undefined
        wait.reached.resolve()
        void wait.release.promise.then(finish)
      } else finish()
    }
    const missing = () =>
      reply({ error: { type: 'invalid_request_error', message: 'Não encontrado' } }, 404)
    if (path === '/account') return reply({ id: platformId, object: 'account', charges_enabled: true })
    if (path === '/accounts' && method === 'POST') {
      const id = 'acct_' + randomUUID().slice(0, 8)
      const binding = values.get('metadata[binding]')!
      accounts.set(id, { id, binding, ready: false })
      return reply({ id, object: 'account', metadata: { binding }, charges_enabled: false })
    }
    if (path.startsWith('/accounts/')) {
      const record = accounts.get(path.split('/')[2])
      if (!record) return missing()
      return reply({
        id: record.id,
        object: 'account',
        metadata: { binding: record.binding },
        details_submitted: record.ready,
        charges_enabled: record.ready,
      })
    }
    if (path === '/account_links')
      return reply({
        object: 'account_link',
        url: 'https://connect.stripe.com/setup/s/synthetic',
        expires_at: second() + 600,
      })
    const checkout = (s: Session) => ({
      id: s.id,
      object: 'checkout.session',
      livemode: false,
      mode: s.mode,
      client_reference_id: s.ref,
      metadata: { order: s.ref },
      currency: s.currency,
      amount_total: s.amount,
      url: s.state === 'open' ? 'https://checkout.stripe.com/c/pay/' + s.id : null,
      status: s.state === 'expired' ? 'expired' : s.state === 'open' ? 'open' : 'complete',
      payment_status: ['paid', 'refunded', 'cancelled'].includes(s.state) ? 'paid' : 'unpaid',
      subscription: s.mode === 'subscription' && s.state !== 'open' ? s.sub : null,
      payment_intent: s.mode === 'payment' && s.state !== 'open' ? s.intent : null,
      customer: 'cus_synthetic',
    })
    if (path === '/checkout/sessions' && method === 'POST') {
      const dedupe = String(req.headers['idempotency-key'] || randomUUID())
      if (keys.has(dedupe)) return reply(checkout(sessions.get(keys.get(dedupe)!)!))
      const suffix = randomUUID().slice(0, 8),
        id = 'cs_test_' + suffix
      const s: Session = {
        id,
        mode: values.get('mode')!,
        stripeAccount: account,
        amount: Number(values.get('line_items[0][price_data][unit_amount]')),
        currency: values.get('line_items[0][price_data][currency]')!,
        ref: values.get('client_reference_id')!,
        state: 'open',
        until: second() + 30 * 86400,
        sub: 'sub_' + suffix,
        invoice: 'in_' + suffix,
        intent: 'pi_' + suffix,
        sequence: 1,
      }
      sessions.set(id, s)
      keys.set(dedupe, id)
      return reply(checkout(s))
    }
    const s = [...sessions.values()].find(
      (v) =>
        v.stripeAccount === account &&
        (path.includes(v.id) ||
          path.endsWith('/' + v.intent) ||
          path.endsWith('/' + v.intent + '/cancel') ||
          path.endsWith('/' + v.sub) ||
          path.endsWith('/' + v.invoice) ||
          (path === '/invoice_payments' &&
            new URL(req.url!, 'http://localhost').searchParams.get('invoice') === v.invoice)),
    )
    if (!s) return missing()
    if (path === '/checkout/sessions/' + s.id + '/expire' && method === 'POST') s.state = 'expired'
    if (path.startsWith('/checkout/sessions/')) return reply(checkout(s))
    const paid = ['paid', 'refunded'].includes(s.state)
    const invoice = {
      id: s.invoice,
      object: 'invoice',
      livemode: false,
      customer: 'cus_synthetic',
      amount_due: s.amount,
      amount_paid: paid ? s.amount : 0,
      currency: s.currency,
      status: paid ? 'paid' : 'open',
      parent: { type: 'subscription_details', subscription_details: { subscription: s.sub } },
    }
    if (path === '/subscriptions/' + s.sub) {
      if (method === 'DELETE') s.state = 'cancelled'
      return reply({
        id: s.sub,
        object: 'subscription',
        livemode: false,
        customer: 'cus_synthetic',
        metadata: { order: s.ref },
        status: s.state === 'cancelled' ? 'canceled' : paid ? 'active' : 'past_due',
        currency: s.currency,
        latest_invoice: invoice,
        items: {
          data: [
            {
              id: 'si_synthetic',
              current_period_end: s.until,
              quantity: 1,
              price: {
                currency: s.currency,
                unit_amount: s.amount,
                recurring: { interval: 'month', interval_count: 1 },
              },
            },
          ],
        },
      })
    }
    if (path === '/invoice_payments')
      return reply({
        object: 'list',
        has_more: false,
        data: [
          {
            id: 'ip_' + s.intent,
            object: 'invoice_payment',
            invoice: s.invoice,
            status: 'paid',
            livemode: false,
            currency: s.currency,
            amount_paid: s.amount,
            payment: { type: 'payment_intent', payment_intent: s.intent },
          },
        ],
      })
    if (path === '/payment_intents/' + s.intent + '/cancel' && method === 'POST') {
      if (s.state !== 'failed')
        return reply({ error: { type: 'invalid_request_error', message: 'Pagamento foi atualizado' } }, 400)
      s.state = 'cancelled'
    }
    if (path === '/payment_intents/' + s.intent || path === '/payment_intents/' + s.intent + '/cancel')
      return reply({
        id: s.intent,
        object: 'payment_intent',
        livemode: false,
        status: s.state === 'cancelled' ? 'canceled' : paid ? 'succeeded' : 'requires_payment_method',
        amount: s.amount,
        amount_received: paid ? s.amount : 0,
        currency: s.currency,
        metadata: { order: s.ref },
        latest_charge: paid
          ? {
              id: 'ch_' + s.intent,
              object: 'charge',
              livemode: false,
              paid: true,
              amount: s.amount,
              currency: s.currency,
              payment_intent: s.intent,
              amount_refunded: s.state === 'refunded' ? s.amount : (s.partialRefund ?? 0),
              refunded: s.state === 'refunded',
              disputed: !!s.disputed,
            }
          : null,
      })
    missing()
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  if (!address || typeof address === 'string') throw Error('Porta de teste')
  const url = 'http://localhost:' + port
  const env = {
    BILLING_SANDBOX: '1',
    STRIPE_TEST_KEY: key,
    STRIPE_TEST_ACCOUNT: platform,
    STRIPE_TEST_WEBHOOK_SECRET: secret,
    STRIPE_TEST_CONNECT_SECRET: connected,
    STRIPE_TEST_PRO_CENTS: '2500',
    STRIPE_TEST_STUDIO_CENTS: '5100',
    PUBLIC_ORIGIN: 'https://localhost:' + port,
    STRIPE_FIXTURE_PORT: String(address.port),
  }
  function event(s: Session, type = 'checkout.session.completed', custom: Record<string, unknown> = {}) {
    const object = type.startsWith('customer.subscription.')
      ? { id: s.sub, object: 'subscription' }
      : type.startsWith('invoice.')
        ? { id: s.invoice, object: 'invoice', parent: { subscription_details: { subscription: s.sub } } }
        : type.startsWith('charge.')
          ? { id: 'ch_' + s.intent, object: 'charge', payment_intent: s.intent }
          : type.startsWith('payment_intent.')
            ? { id: s.intent, object: 'payment_intent' }
            : { id: s.id, object: 'checkout.session' }
    return {
      id: 'evt_' + randomUUID().replaceAll('-', ''),
      livemode: false,
      object: 'event',
      created: second() + s.sequence++,
      type,
      ...(s.stripeAccount === platform ? {} : { account: s.stripeAccount }),
      data: { object },
      ...custom,
    }
  }
  async function send(payload: object, direct = false, bad = false) {
    const raw = JSON.stringify(payload)
    const signature = sdk.webhooks.generateTestHeaderString({
      payload: raw,
      secret: bad ? 'whsec_invalid' : direct ? connected : secret,
    })
    return fetch(url + '/api/billing/' + (direct ? 'connect-events' : 'events'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'stripe-signature': signature },
      body: raw,
    })
  }
  return {
    env,
    event,
    send,
    sessions,
    accounts,
    requests,
    platform,
    hold,
    setAccount: (id: string) => {
      platformId = id
    },
    stop: () => {
      server.closeAllConnections()
      server.close()
    },
  }
}
