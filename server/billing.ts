import { directReceipts } from './receipts.ts'
import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import express, { type Express, type Request, type Response } from 'express'
import { z } from 'zod'
import { testPayments, type Failure, type Notice, type Order, type Snapshot } from './testPayments.ts'
import { paymentStates, type BillingInfo, type PaymentSummary } from '../src/billingModel.ts'

type Actor = { id: string; email: string; data: string }
const planInput = z.strictObject({ plan: z.enum(['pro', 'studio']) })
const identity = z.strictObject({ id: z.uuid() })
const safeSummary = ({ id, plan, amount, status, until, created }: Order): PaymentSummary => ({
  id,
  plan,
  amount,
  status,
  until,
  created,
})
const conflict = 'A cobrança mudou. Atualize os dados antes de continuar.'
const terminal = (o: Order) =>
  o.status === 'cancelled' || o.status === 'expired' || (!o.plan && o.status === 'refunded')
const day = 86400000

// The pilot is independent of the paid test contract. Turning off the adapter
// leaves all pilot settings and every published training link available.
export function billing(db: DatabaseSync, requireOwner: (req: Request) => Actor, fail: Failure) {
  const payments = testPayments(fail)
  db.exec(`CREATE TABLE IF NOT EXISTS billing_orders(
   id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
   account TEXT NOT NULL,plan TEXT,amount INTEGER NOT NULL CHECK(amount>0),created INTEGER NOT NULL,
   status TEXT NOT NULL DEFAULT 'pending',session TEXT UNIQUE,subscription TEXT UNIQUE,intent TEXT UNIQUE,
   until INTEGER,revision INTEGER NOT NULL DEFAULT 1,lastEvent INTEGER NOT NULL DEFAULT 0,
   student TEXT,invoice TEXT,invoiceKey TEXT,settled TEXT);
   CREATE UNIQUE INDEX IF NOT EXISTS billing_plan ON billing_orders(owner)
    WHERE plan IS NOT NULL AND status NOT IN ('cancelled','expired');
   CREATE TABLE IF NOT EXISTS billing_events(
    event TEXT NOT NULL,account TEXT NOT NULL,created INTEGER NOT NULL,
    item TEXT REFERENCES billing_orders(id) ON DELETE CASCADE,PRIMARY KEY(account,event));
   CREATE INDEX IF NOT EXISTS billing_history ON billing_orders(owner,student,created);
   CREATE INDEX IF NOT EXISTS billing_event_order ON billing_events(item);`)
  const purge = () => {
    db.prepare('DELETE FROM billing_events WHERE created<?').run(Date.now() - 90 * day)
    db.prepare(
      "DELETE FROM billing_orders WHERE (status IN ('cancelled','expired') OR (plan IS NULL AND status='refunded')) AND created<?",
    ).run(Date.now() - 90 * day)
  }
  purge()
  setInterval(purge, day).unref()
  function atomic<T>(work: () => T) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = work()
      db.exec('COMMIT')
      return result
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
  function actor(req: Request) {
    const user = requireOwner(req)
    if (user.id !== req.params.workspace || !user.email)
      fail(403, 'Entre como titular da conta correspondente.')
    return user
  }
  const service = () => payments ?? fail(503, 'Pagamentos de teste estão desativados.')
  const find = (owner: string, id: string) =>
    db.prepare('SELECT * FROM billing_orders WHERE id=? AND owner=?').get(id, owner) as Order | undefined
  const current = (owner: string) =>
    db
      .prepare(
        'SELECT * FROM billing_orders WHERE owner=? AND plan IS NOT NULL ORDER BY created DESC,rowid DESC LIMIT 1',
      )
      .get(owner) as Order | undefined
  function membership(owner: string) {
    if (!payments) return null
    const order = current(owner)
    if (!order || order.account !== payments.account || terminal(order) || !order.plan) return null
    return { plan: order.plan, ends: order.status === 'active' ? order.until : null, status: order.status }
  }
  const direct = directReceipts(
    db,
    { actor, service, atomic, external, open, canReview: !!payments?.connectEnabled },
    fail,
  )
  function summarize(owner: string): BillingInfo {
    if (!payments) return { enabled: false }
    const order = current(owner)
    return {
      enabled: true,
      ...direct.summary(owner),
      prices: payments.prices,
      subscription: order ? safeSummary(order) : null,
    }
  }
  function record(owner: string, message: string) {
    db.prepare('UPDATE pilot SET version=version+1 WHERE owner=?').run(owner)
    db.prepare('INSERT INTO pilot_changes(owner,created,message) VALUES (?,?,?)').run(
      owner,
      Date.now(),
      message,
    )
  }
  function reserve(owner: string, plan: 'pro' | 'studio') {
    const gateway = service()
    return atomic(() => {
      const prior = current(owner)
      if (prior && !terminal(prior)) {
        if (prior.status === 'pending' && prior.plan === plan && prior.account === gateway.account)
          return prior
        return fail(409, 'Já existe uma assinatura ou um pagamento em aberto.')
      }
      const info = db.prepare('SELECT plan,ends,ticket FROM pilot WHERE owner=?').get(owner)
      if (!info || info.ticket || (info.plan !== 'free' && Number(info.ends) > Date.now()))
        fail(409, 'Conclua o ciclo gratuito ou retire a solicitação antes do teste.')
      const id = randomUUID()
      db.prepare(
        'INSERT INTO billing_orders(id,owner,account,amount,plan,created) VALUES (?,?,?,?,?,?)',
      ).run(id, owner, gateway.account, gateway.prices[plan], plan, Date.now())
      record(owner, 'Checkout de teste iniciado')
      return find(owner, id)!
    })
  }
  async function external<T>(work: () => Promise<T>) {
    try {
      return await work()
    } catch (error) {
      if (error instanceof Error && 'status' in error) throw error
      return fail(502, 'O provedor de testes não confirmou a operação. Atualize e tente novamente.')
    }
  }
  // Call synchronously at the SDK mutation, after the last provider read.
  function beforeWrite(req: Request, order: Order) {
    const checkAccount = order.plan ? undefined : direct.checkAccount(order)
    return () => {
      const row = find(actor(req).id, order.id)
      if (
        !row ||
        row.owner !== order.owner ||
        row.account !== order.account ||
        row.revision !== order.revision ||
        row.session !== order.session ||
        row.status !== order.status
      )
        fail(409, conflict)
      checkAccount?.()
    }
  }
  async function open(req: Request, order: Order) {
    const authorize = beforeWrite(req, order)
    const result = await external(() =>
      service().checkout(order, () => {
        authorize()
        if (!order.plan) direct.validate(order)
      }),
    )
    const owner = actor(req).id
    const row = db
      .prepare(
        `UPDATE billing_orders SET session=? WHERE id=? AND owner=? AND status='pending' AND (session IS NULL OR session=?)`,
      )
      .run(result.session, order.id, owner, result.session)
    if (!row.changes) fail(409, conflict)
    if (!order.plan) direct.validate(order)
    return { id: order.id, url: result.url }
  }
  const seen = (n: Notice) =>
    !!db.prepare('SELECT 1 FROM billing_events WHERE account=? AND event=?').get(n.account, n.key)
  function apply(before: Order, latest: Snapshot, notice?: Notice) {
    return atomic(() => {
      const row = find(before.owner, before.id)
      if (!row) fail(404, 'Cobrança indisponível.')
      if (notice && seen(notice)) return row
      if (terminal(row) || (notice && notice.time < row.lastEvent)) return row
      if (row.revision !== before.revision || row.session !== before.session) fail(409, conflict)
      const { subscription = row.subscription, intent = row.intent, until = null } = latest
      const status = row.plan ? latest.status : direct.settle(row, latest.status)
      const changed =
        status !== row.status ||
        subscription !== row.subscription ||
        intent !== row.intent ||
        until !== row.until
      if (notice)
        db.prepare('INSERT INTO billing_events(account,event,created,item) VALUES(?,?,?,?)').run(
          notice.account,
          notice.key,
          Date.now(),
          row.id,
        )
      if (changed || notice) {
        db.prepare(
          `UPDATE billing_orders SET status=?,subscription=?,intent=?,until=?,lastEvent=?,revision=revision+1 WHERE id=?`,
        ).run(status, subscription, intent, until, notice?.time ?? row.lastEvent, row.id)
      }
      if (changed && row.plan)
        record(
          row.owner,
          status === 'active'
            ? 'Assinatura de teste confirmada'
            : 'Conciliação da assinatura de teste • ' + paymentStates[status],
        )
      return find(row.owner, row.id)!
    })
  }
  async function refresh(order: Order, cancel: boolean, req?: Request, n?: Notice) {
    if (terminal(order)) return order
    if (!order.session) {
      // No URL is returned before the session is recorded. Abandoning a reservation
      // invalidates any concurrent opener, which only accepts pending rows.
      if (cancel && req && order.status === 'pending') return apply(order, { status: 'cancelled' })
      fail(409, 'Reabra o checkout para confirmar a criação antes de continuar.')
    }
    // A webhook can arrive while the authoritative payment read is in flight.
    // Pin the reference from the verified checkout or invoice first. Only apply()
    // may change status, balance or entitlements after the payment itself is verified.
    function correlate(kind: 'intent' | 'subscription', reference: string) {
      const column = kind === 'intent' ? 'intent' : 'subscription'
      db.prepare(
        'UPDATE billing_orders SET ' + column + '=? WHERE id=? AND account=? AND session=? AND revision=?',
      ).run(reference, order.id, order.account, order.session, order.revision)
    }
    const authorizeCancel = cancel && req ? beforeWrite(req, order) : undefined
    const result = await external(() => service().snapshot(order, authorizeCancel, correlate))
    if (req && actor(req).id !== order.owner) fail(403, 'A conta mudou.')
    return apply(order, result, n)
  }
  async function hook(req: Request, res: Response) {
    const n = service().notice(
      req.body,
      req.get('stripe-signature') || '',
      req.path.endsWith('/connect-events'),
    )
    if (n && n.reference && !seen(n)) {
      // The column comes only from the SDK event switch. A webhook is a signal
      // to fetch the resource in the original account, never the payment proof.
      const order = db
        .prepare('SELECT * FROM billing_orders WHERE account=? AND ' + n.by + '=?')
        .get(n.account, n.reference) as Order | undefined
      if (order && n.time >= order.lastEvent) await refresh(order, false, undefined, n)
    }
    res.json({ ok: true })
  }
  const eventPath = ['/api/billing/events', '/api/billing/connect-events']
  const webhook = (app: Express) =>
    app.post(eventPath, express.raw({ type: 'application/json', limit: '256kb', inflate: false }), hook)
  function install(app: Express) {
    const route = '/api/billing/:workspace'
    direct.install(app, route)
    app.get(route, (req, res) => res.json(summarize(actor(req).id)))
    app.post(route + '/subscription', async (req, res) => {
      const uid = actor(req).id
      const { plan } = planInput.parse(req.body)
      res.json(await open(req, reserve(uid, plan)))
    })
    for (const action of ['reconcile', 'cancel'])
      app.post(route + '/' + action, async (req, res) => {
        const uid = actor(req).id
        const { id } = identity.parse(req.body)
        service()
        const order = find(uid, id) ?? fail(404, 'Cobrança indisponível.')
        const result = await refresh(order, action === 'cancel', req)
        res.json(safeSummary(result))
      })
  }
  return { install, webhook, eventPath, membership, guard: direct.guard }
}
