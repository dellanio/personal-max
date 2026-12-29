import Stripe from 'stripe'
import type { PaidPlan, PaymentState } from '../src/billingModel.ts'

export type Order = {
  id: string
  owner: string
  plan: PaidPlan | null
  account: string
  amount: number
  session: string | null
  subscription: string | null
  intent: string | null
  until: number | null
  status: PaymentState
  created: number
  revision: number
  lastEvent: number
  student: string | null
  invoice: string | null
  invoiceKey: string | null
  settled: string | null
}
export type Snapshot = { status: PaymentState; until?: number; subscription?: string; intent?: string }
export type Failure = (code: number, message: string) => never
export type Notice = {
  key: string
  account: string
  time: number
  by: 'session' | 'subscription' | 'intent'
  reference: string
}
const official = (url: string | null, host: string) => {
  if (!url) return false
  try {
    const link = new URL(url)
    return link.origin === 'https://' + host && !link.username && !link.password
  } catch {
    return false
  }
}
const ref = (value: unknown): string =>
  typeof value === 'string'
    ? value
    : value && typeof value === 'object' && 'id' in value && typeof value.id === 'string'
      ? value.id
      : ''
export function testPayments(fail: Failure) {
  const e = process.env
  if (e.BILLING_SANDBOX !== '1') return null
  const key = e.STRIPE_TEST_KEY || '',
    account = e.STRIPE_TEST_ACCOUNT || '',
    secret = e.STRIPE_TEST_WEBHOOK_SECRET || ''
  const origin = e.PUBLIC_ORIGIN || ''
  const prices = { pro: Number(e.STRIPE_TEST_PRO_CENTS), studio: Number(e.STRIPE_TEST_STUDIO_CENTS) }
  if (
    !key.startsWith('sk_test_') ||
    !/^acct_[a-zA-Z0-9]+$/.test(account) ||
    !secret.startsWith('whsec_') ||
    !origin.startsWith('https://') ||
    new URL(origin).origin !== origin ||
    Object.values(prices).some((n) => !Number.isInteger(n) || n < 100 || n > 99999999)
  )
    throw Error('Configure valores, origem e credenciais de teste da assinatura.')
  const fixture = e.NODE_ENV === 'test' ? Number(e.STRIPE_FIXTURE_PORT) : 0
  const sdk = new Stripe(key, {
    timeout: 8000,
    maxNetworkRetries: 1,
    ...(fixture ? { host: '127.0.0.1', protocol: 'http' as const, port: fixture } : {}),
  })
  function expect(valid: unknown): asserts valid {
    if (!valid)
      fail(422, 'Conta, moeda, identificador ou valor divergente. Confira a operação no provedor.')
  }
  const settings = (o: Order) => (o.plan ? {} : { stripeAccount: o.account })
  async function merchant() {
    const current = await sdk.accounts.retrieve(null)
    expect(current.id === account)
  }
  function checkSession(o: Order, s: Stripe.Checkout.Session) {
    expect(
      !s.livemode &&
        s.id.startsWith('cs_test_') &&
        (!o.session || s.id === o.session) &&
        s.mode === (o.plan ? 'subscription' : 'payment') &&
        s.client_reference_id === o.id &&
        s.metadata?.order === o.id &&
        s.currency === 'brl' &&
        s.amount_total === o.amount,
    )
  }
  async function checkout(o: Order, authorize: () => void) {
    await merchant()
    expect(o.plan ? o.account === account : o.account !== account)
    const metadata = { order: o.id }
    if (!o.session) authorize()
    const s = o.session
      ? await sdk.checkout.sessions.retrieve(o.session, {}, settings(o))
      : await sdk.checkout.sessions.create(
          {
            mode: o.plan ? 'subscription' : 'payment',
            client_reference_id: o.id,
            metadata,
            success_url: origin + (o.plan ? '/?assinatura=retorno' : '/pagamento.html'),
            cancel_url: origin + (o.plan ? '/?assinatura=cancelado' : '/pagamento.html'),
            line_items: [
              {
                quantity: 1,
                price_data: {
                  currency: 'brl',
                  unit_amount: o.amount,
                  product_data: {
                    name: o.plan
                      ? 'PersonalMax · ' + (o.plan === 'pro' ? 'Profissional' : 'Estúdio')
                      : 'Serviços de treinamento',
                  },
                  ...(o.plan ? { recurring: { interval: 'month' as const } } : {}),
                },
              },
            ],
            ...(o.plan ? { subscription_data: { metadata } } : { payment_intent_data: { metadata } }),
          },
          { ...settings(o), idempotencyKey: 'pm-' + o.id },
        )
    checkSession(o, s)
    if (s.status !== 'open' || !s.url) fail(409, 'A página de pagamento mudou. Atualize a conciliação.')
    expect(official(s.url, 'checkout.stripe.com'))
    return { session: s.id, url: s.url }
  }
  async function payment(o: Order, id: string, closeFailure?: () => void): Promise<PaymentState> {
    const intent = await sdk.paymentIntents.retrieve(id, { expand: ['latest_charge'] }, settings(o))
    expect(intent.id === id && !intent.livemode && intent.currency === 'brl' && intent.amount === o.amount)
    if (!o.plan) expect(intent.metadata?.order === o.id)
    if (intent.status === 'canceled') return 'cancelled'
    if (intent.status === 'requires_payment_method') {
      // A failed read is not final. Only an acknowledged cancellation can
      // release this invoice. A provider refusal must keep the old link reconcilable.
      if (
        closeFailure &&
        intent.amount_received === 0 &&
        (!intent.latest_charge || (typeof intent.latest_charge === 'object' && !intent.latest_charge.paid))
      ) {
        closeFailure()
        const cancellation = await sdk.paymentIntents
          .cancel(
            id,
            { cancellation_reason: 'abandoned' },
            {
              ...settings(o),
              idempotencyKey: 'pm-close-' + o.id,
            },
          )
          .catch(() =>
            fail(
              409,
              'O provedor não confirmou o encerramento. Confira o recebimento antes de tentar de novo.',
            ),
          )
        expect(
          cancellation.id === intent.id &&
            !cancellation.livemode &&
            cancellation.metadata?.order === o.id &&
            cancellation.amount === o.amount &&
            cancellation.currency === 'brl' &&
            cancellation.amount_received === 0 &&
            cancellation.status === 'canceled',
        )
        return 'cancelled'
      }
      return 'failed'
    }
    if (intent.status !== 'succeeded') return 'pending'
    const c = intent.latest_charge
    expect(
      intent.amount_received === o.amount &&
        c &&
        typeof c !== 'string' &&
        !c.livemode &&
        c.paid &&
        c.amount === o.amount &&
        c.currency === 'brl' &&
        ref(c.payment_intent) === id,
    )
    expect(
      Number.isSafeInteger(c.amount_refunded) && c.amount_refunded >= 0 && c.amount_refunded <= o.amount,
    )
    if (c.refunded && c.amount_refunded === o.amount) return 'refunded'
    if (c.amount_refunded || c.refunded || c.disputed) return o.plan ? 'refunded' : 'conflict'
    return o.plan ? 'active' : 'paid'
  }
  async function snapshot(
    o: Order,
    cancel: (() => void) | undefined,
    correlate: (kind: 'intent' | 'subscription', reference: string) => void,
  ): Promise<Snapshot> {
    await merchant()
    expect(o.session && (o.plan ? o.account === account : o.account !== account))
    let s = await sdk.checkout.sessions.retrieve(o.session, {}, settings(o))
    checkSession(o, s)
    if (cancel && s.status === 'open') {
      cancel()
      s = await sdk.checkout.sessions.expire(o.session, {}, settings(o))
      checkSession(o, s)
      expect(s.status === 'expired')
    }
    if (s.status === 'expired') return { status: 'expired' }
    if (s.status === 'open') return { status: 'pending' }
    expect(s.status === 'complete')
    if (!o.plan) {
      const intent = ref(s.payment_intent)
      expect(intent && (!o.intent || intent === o.intent))
      correlate('intent', intent)
      const status = await payment(
        o,
        intent,
        o.status === 'failed' && s.payment_status === 'unpaid' && !s.url ? cancel : undefined,
      )
      if (status === 'paid') expect(s.payment_status === 'paid')
      return { status, intent }
    }
    const id = ref(s.subscription)
    expect(id && (!o.subscription || o.subscription === id))
    correlate('subscription', id)
    let sub = await sdk.subscriptions.retrieve(id, { expand: ['latest_invoice'] })
    expect(
      sub.id === id &&
        !sub.livemode &&
        sub.metadata?.order === o.id &&
        ref(sub.customer) &&
        ref(sub.customer) === ref(s.customer) &&
        sub.currency === 'brl',
    )
    if (cancel && !['canceled', 'incomplete_expired'].includes(sub.status)) {
      cancel()
      sub = await sdk.subscriptions.cancel(id)
      expect(sub.id === id && !sub.livemode && sub.status === 'canceled')
    }
    if (sub.status === 'canceled' || sub.status === 'incomplete_expired')
      return { status: 'cancelled', subscription: id }
    const line = sub.items.data[0]
    expect(
      sub.items.data.length === 1 &&
        !sub.items.has_more &&
        line.quantity === 1 &&
        line.price.currency === 'brl' &&
        line.price.unit_amount === o.amount &&
        line.price.recurring?.interval === 'month' &&
        line.price.recurring.interval_count === 1,
    )
    if (sub.status !== 'active') return { status: 'failed', subscription: id }
    const bill = sub.latest_invoice
    expect(
      bill &&
        typeof bill !== 'string' &&
        !bill.livemode &&
        bill.currency === 'brl' &&
        bill.amount_due === o.amount &&
        ref(bill.customer) === ref(sub.customer) &&
        ref(bill.parent?.subscription_details?.subscription) === id,
    )
    if (bill.status !== 'paid') return { status: 'failed', subscription: id }
    expect(bill.amount_paid === o.amount)
    const paid = await sdk.invoicePayments.list({ invoice: bill.id, status: 'paid', limit: 2 })
    const p = paid.data[0]
    expect(
      !paid.has_more &&
        paid.data.length === 1 &&
        p.status === 'paid' &&
        !p.livemode &&
        p.currency === 'brl' &&
        p.amount_paid === o.amount &&
        ref(p.invoice) === bill.id &&
        p.payment.type === 'payment_intent',
    )
    const intent = ref(p.payment.payment_intent)
    expect(intent)
    correlate('intent', intent)
    const status = await payment(o, intent)
    const until = line.current_period_end * 1000
    expect(Number.isSafeInteger(until))
    return {
      status: status === 'active' && until <= Date.now() ? 'failed' : status,
      subscription: id,
      intent,
      ...(status === 'active' ? { until } : {}),
    }
  }
  function notice(raw: Buffer, signature: string, direct: boolean): Notice | null {
    const signingSecret = direct ? e.STRIPE_TEST_CONNECT_SECRET : secret
    if ((direct && !connectEnabled) || !signingSecret || !Buffer.isBuffer(raw))
      return fail(400, 'Evento inválido.')
    let event: Stripe.Event
    try {
      event = sdk.webhooks.constructEvent(raw, signature, signingSecret)
    } catch {
      return fail(400, 'Assinatura de evento inválida.')
    }
    if (
      !event ||
      typeof event.type !== 'string' ||
      typeof event.id !== 'string' ||
      !ref(event.data?.object) ||
      (event.account != null &&
        (typeof event.account !== 'string' || !/^acct_[a-zA-Z0-9]+$/.test(event.account))) ||
      event.livemode !== false ||
      !/^evt_[a-zA-Z0-9]+$/.test(event.id) ||
      event.object !== 'event' ||
      !Number.isSafeInteger(event.created) ||
      event.created <= 0 ||
      event.created * 1000 > Date.now() + 300000 ||
      (direct ? !event.account || event.account === account : !!event.account && event.account !== account)
    )
      return fail(400, 'Evento de outra conta ou ambiente.')
    const scope = event.account || account
    const base = { key: event.id, account: scope, time: event.created }
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.expired':
      case 'checkout.session.async_payment_succeeded':
      case 'checkout.session.async_payment_failed':
        return { ...base, by: 'session', reference: event.data.object.id }
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        return { ...base, by: 'subscription', reference: event.data.object.id }
      case 'invoice.paid':
      case 'invoice.payment_failed':
        return {
          ...base,
          by: 'subscription',
          reference: ref(event.data.object.parent?.subscription_details?.subscription),
        }
      case 'payment_intent.succeeded':
      case 'payment_intent.payment_failed':
      case 'payment_intent.canceled':
        return { ...base, by: 'intent', reference: event.data.object.id }
      case 'charge.dispute.created':
      case 'charge.dispute.updated':
      case 'charge.dispute.closed':
      case 'charge.refunded':
        return { ...base, by: 'intent', reference: ref(event.data.object.payment_intent) }
      default:
        return null
    }
  }
  const connectEnabled =
    !!e.STRIPE_TEST_CONNECT_SECRET?.startsWith('whsec_') && e.STRIPE_TEST_CONNECT_SECRET !== secret
  async function connect(binding: string, authorize: () => void) {
    await merchant()
    authorize()
    const connected = await sdk.accounts.create(
      { type: 'standard', country: 'BR', metadata: { binding } },
      { idempotencyKey: 'pm-profile-' + binding },
    )
    expect(connected.id !== account && connected.metadata?.binding === binding)
    return connected.id
  }
  async function ready(id: string, binding: string) {
    await merchant()
    const record = await sdk.accounts.retrieve(id)
    expect(id !== account && record.id === id && record.metadata?.binding === binding)
    return !!record.details_submitted && !!record.charges_enabled
  }
  async function onboarding(id: string, authorize: () => void) {
    expect(id !== account)
    authorize()
    const link = await sdk.accountLinks.create({
      type: 'account_onboarding',
      account: id,
      return_url: origin + '/?connect=retorno',
      refresh_url: origin + '/?connect=atualizar',
    })
    expect(official(link.url, 'connect.stripe.com'))
    return link.url
  }
  return { account, prices, checkout, snapshot, notice, connectEnabled, connect, ready, onboarding }
}
export type Payments = NonNullable<ReturnType<typeof testPayments>>
