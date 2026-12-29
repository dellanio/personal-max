import { createHash, randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import type { Express, Request } from 'express'
import { z } from 'zod'
import type { Workspace } from '../src/model.ts'
import type { Invoice } from '../src/management.ts'
import type {
  Connection,
  DirectReceipt,
  PaymentState,
  StudentRemoval,
  StudentRemovalCheck,
} from '../src/billingModel.ts'
import type { Failure, Order, Payments } from './testPayments.ts'
type Profile = {
  owner: string
  binding: string
  account: string | null
  status: Connection
  revision: number
}
type PendingOrder = Pick<Order, 'id' | 'amount' | 'status' | 'revision' | 'session'> & { invoice: string }
type Tools = {
  canReview: boolean
  actor: (req: Request) => { id: string }
  service: () => Payments
  atomic: <T>(fn: () => T) => T
  external: <T>(fn: () => Promise<T>) => Promise<T>
  open: (req: Request, item: Order) => Promise<{ id: string; url: string }>
}
const empty = z.strictObject({})
const receipt = z.strictObject({
  student: z.string().min(1).max(70),
  invoice: z.uuid(),
  revision: z.int().positive(),
})
const digest = (invoice: Invoice) =>
  createHash('sha256')
    .update(JSON.stringify([invoice.id, invoice.amount, invoice.due, invoice.plan]))
    .digest('hex')
const locate = (data: Workspace, student: string, invoice: string) =>
  data.students.find((s) => s.id === student)?.invoices?.find((i) => i.id === invoice)
const active = "status NOT IN ('cancelled','expired','refunded')"
const conflict = 'A cobrança ou a conta mudou. Atualize o financeiro.'
export function directReceipts(db: DatabaseSync, tools: Tools, fail: Failure) {
  db.exec(`CREATE TABLE IF NOT EXISTS billing_profiles(
  owner TEXT PRIMARY KEY REFERENCES owners(id) ON DELETE CASCADE,account TEXT UNIQUE,binding TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending',revision INTEGER NOT NULL DEFAULT 1);
  CREATE UNIQUE INDEX IF NOT EXISTS receipt_in_progress ON billing_orders(owner,student,invoice)
   WHERE student IS NOT NULL AND ${active};`)
  const { actor, service, atomic, external, open } = tools
  const profile = (owner: string) =>
    db.prepare('SELECT * FROM billing_profiles WHERE owner=?').get(owner) as Profile | undefined
  function summary(owner: string) {
    const connection: Connection = service().connectEnabled ? (profile(owner)?.status ?? 'none') : 'off'
    const receipts = db
      .prepare(
        `SELECT id,amount,plan,student,invoice,status,created,until FROM billing_orders
   WHERE owner=? AND student IS NOT NULL ORDER BY created DESC,rowid DESC`,
      )
      .all(owner) as unknown as DirectReceipt[]
    return { connection, receipts }
  }
  function authorized(req: Request) {
    const owner = actor(req).id
    if (!service().connectEnabled) fail(503, 'Recebimento de teste indisponível.')
    return owner
  }
  function current(req: Request, p: Profile) {
    const owner = authorized(req)
    const state = profile(owner)
    if (owner !== p.owner || state?.revision !== p.revision || state.binding !== p.binding)
      fail(409, conflict)
  }
  function update(req: Request, p: Profile, account: string, status: Connection) {
    current(req, p)
    const changes = db
      .prepare(
        'UPDATE billing_profiles SET account=?,status=?,revision=revision+1 WHERE owner=? AND revision=?',
      )
      .run(account, status, p.owner, p.revision)
    if (!changes.changes) fail(409, conflict)
    return profile(p.owner)!
  }
  const read = (owner: string) =>
    JSON.parse(
      String(
        db.prepare('SELECT data FROM owners WHERE id=?').get(owner)?.data ??
          fail(404, 'Conta indisponível.'),
      ),
    ) as Workspace
  function checkAccount(o: Order) {
    const original = profile(o.owner)
    return () => {
      const current = profile(o.owner)
      if (
        !original ||
        current?.account !== o.account ||
        current.revision !== original.revision ||
        current.binding !== original.binding
      )
        fail(409, conflict)
    }
  }
  function validate(o: Order) {
    if (!o.student || !o.invoice) fail(404, 'Cobrança indisponível.')
    const bill = locate(read(o.owner), o.student, o.invoice)
    const p = profile(o.owner)
    if (
      !bill ||
      bill.paid ||
      digest(bill) !== o.invoiceKey ||
      p?.status !== 'ready' ||
      o.account !== p.account
    )
      fail(409, conflict)
  }
  function reserve(p: Profile, student: string, invoice: string, revision: number) {
    if (db.prepare('SELECT revision FROM owners WHERE id=?').get(p.owner)?.revision !== revision)
      fail(409, conflict)
    const bill = locate(read(p.owner), student, invoice)
    if (!bill) fail(404, 'Cobrança indisponível.')
    if (bill.paid || bill.amount > 99999999 || bill.amount < 100)
      fail(409, 'Use uma cobrança em aberto entre R$ 1,00 e R$ 999.999,99.')
    const prior = db
      .prepare('SELECT * FROM billing_orders WHERE owner=? AND student=? AND invoice=? AND ' + active)
      .get(p.owner, student, invoice) as Order | undefined
    if (prior) {
      if (prior.status !== 'pending') fail(409, 'Esta cobrança já possui uma conciliação.')
      validate(prior)
      return prior
    }
    return db
      .prepare(
        `INSERT INTO billing_orders(id,owner,account,student,invoice,invoiceKey,amount,created)
   VALUES (?,?,?,?,?,?,?,?) RETURNING *`,
      )
      .get(
        randomUUID(),
        p.owner,
        p.account,
        student,
        invoice,
        digest(bill),
        bill.amount,
        Date.now(),
      ) as Order
  }
  // Called inside the transaction that consumes the authenticated provider result.
  // Only undo the exact payment this order applied. A receipt marked manually
  // (e.g. Pix) or an edited invoice belongs to the trainer.
  function settle(o: Order, status: PaymentState): PaymentState {
    if (!o.student || !o.invoice || profile(o.owner)?.account !== o.account) return 'conflict'
    if (status === 'conflict' && !o.settled && o.status !== 'conflict') return 'review'
    if (status !== 'paid' && status !== 'refunded') return o.settled ? 'conflict' : status
    // A full refund closes a conflicting attempt without touching a revised
    // or manually settled invoice. It can now be collected at its current value.
    if (status === 'refunded' && !o.settled) return status
    const data = read(o.owner)
    const bill = locate(data, o.student, o.invoice)
    if (!bill || digest(bill) !== o.invoiceKey) return 'conflict'
    if (o.settled && bill.paid !== o.settled) return 'conflict'
    if (status === 'paid' && o.status === 'conflict' && !o.settled) return 'conflict'
    if (status === 'paid' && bill.paid) return o.settled ? 'paid' : 'conflict'
    bill.paid = status === 'paid' ? new Date(Date.now() - 10800000).toISOString().slice(0, 10) : ''
    db.prepare('UPDATE billing_orders SET settled=? WHERE id=?').run(bill.paid || null, o.id)
    db.prepare('UPDATE owners SET data=?,revision=revision+1 WHERE id=?').run(JSON.stringify(data), o.owner)
    return status
  }
  // A warning remains available even when new sandbox operations are disabled.
  // Bind consent to each attempt, including a checkout issued while the dialog
  // was open. Provider references never leave this process.
  function removal(owner: string, student: string): StudentRemovalCheck {
    const rows = db
      .prepare(
        `SELECT id,invoice,amount,status,revision,session FROM billing_orders
        WHERE owner=? AND student=? AND ${active} AND status<>'paid' ORDER BY id`,
      )
      .all(owner, student) as PendingOrder[]
    return {
      canReview: tools.canReview,
      pending: rows.map(({ amount, status, invoice }) => ({ amount, status, invoice })),
      confirmation: rows.length
        ? createHash('sha256')
            .update(JSON.stringify(['remove-student', owner, student, rows]))
            .digest('hex')
        : null,
    }
  }
  function guard(owner: string, next: Workspace, removed: Workspace['students'], consent?: StudentRemoval) {
    const changed = 'Os recebimentos mudaram. Confira as operações do aluno antes de excluir.'
    if (consent && !removed.some((s) => s.id === consent.student)) fail(409, changed)
    for (const { id } of removed) {
      const confirmed = consent?.student === id ? consent.confirmation : null
      if (removal(owner, id).confirmation !== confirmed) fail(409, changed)
    }
    for (const row of db
      .prepare(
        'SELECT student,invoice,invoiceKey,settled FROM billing_orders WHERE owner=? AND settled IS NOT NULL',
      )
      .all(owner)) {
      if (!next.students.some((s) => s.id === row.student)) continue
      const bill = locate(next, String(row.student), String(row.invoice))
      if (!bill || digest(bill) !== row.invoiceKey || bill.paid !== row.settled)
        fail(409, 'O recebimento foi conciliado pelo provedor. Confira o estorno no painel de testes.')
    }
  }
  function install(app: Express, route: string) {
    app.get(route + '/student-removal/:student', (req, res) => {
      const owner = actor(req).id
      const student = String(req.params.student)
      if (!read(owner).students.some((s) => s.id === student)) fail(404, 'Aluno indisponível nesta conta.')
      res.json(removal(owner, student))
    })
    app.post(route + '/connect', async (req, res) => {
      const owner = authorized(req)
      empty.parse(req.body)
      db.prepare('INSERT OR IGNORE INTO billing_profiles(owner,binding) VALUES (?,?)').run(
        owner,
        randomUUID(),
      )
      let item = profile(owner)!
      if (!item.account) {
        const id = await external(() => service().connect(item.binding, () => current(req, item)))
        item = update(req, item, id, 'pending')
      }
      const account = item.account!
      const ready = await external(() => service().ready(account, item.binding))
      item = update(req, item, account, ready ? 'ready' : 'pending')
      const url = ready
        ? null
        : await external(() => service().onboarding(account, () => current(req, item)))
      current(req, item)
      res.json({ status: item.status, url })
    })
    app.post(route + '/account', async (req, res) => {
      const owner = authorized(req)
      empty.parse(req.body)
      const p = profile(owner)
      if (!p?.account || p.status === 'paused') fail(409, 'Vincule uma conta de teste.')
      const ready = await external(() => service().ready(p.account!, p.binding))
      const item = update(req, p, p.account, ready ? 'ready' : 'pending')
      res.json({ status: item.status })
    })
    app.post(route + '/disconnect', (req, res) => {
      const owner = authorized(req)
      empty.parse(req.body)
      db.prepare("UPDATE billing_profiles SET status='paused',revision=revision+1 WHERE owner=?").run(owner)
      res.json({ status: 'paused' })
    })
    app.post(route + '/receipt', async (req, res) => {
      const owner = authorized(req)
      const input = receipt.parse(req.body)
      const p = profile(owner)
      if (!p?.account || p.status !== 'ready')
        fail(409, 'Conclua a vinculação antes de gerar um pagamento.')
      const ready = await external(() => service().ready(p.account!, p.binding))
      if (!ready) {
        update(req, p, p.account, 'pending')
        fail(409, 'O provedor ainda não liberou os recebimentos.')
      }
      current(req, p)
      const order = atomic(() => reserve(p, input.student, input.invoice, input.revision))
      res.json(await open(req, order))
    })
  }
  return { summary, settle, guard, validate, checkAccount, install }
}
