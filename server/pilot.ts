import type { DatabaseSync } from 'node:sqlite'
import type { Express, Request } from 'express'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import {
  plans,
  planName,
  signals,
  answers,
  type Subscription,
  type Report,
  type Dashboard,
  type Signal,
} from '../src/pilotModel.ts'
import type { Workspace } from '../src/model.ts'
import { fieldResults, resultSchema } from './field.ts'
import { account } from './schema.ts'

type User = { id: string; email: string; sid: string; data: string }
type Fail = (code: number, message: string) => never
const day = 86400000
const cycle = 30 * day
const date = (time: number) => new Date(time - 3 * 3600000).toISOString().slice(0, 10)
const version = z.int().positive()
const operation = z.discriminatedUnion('action', [
  z.strictObject({
    action: z.literal('shareTest'),
    consent: z.literal(true),
    result: resultSchema,
    version,
  }),
  z.strictObject({ action: z.literal('removeTest'), version }),
  z.strictObject({ action: z.literal('plan'), plan: z.enum(plans), version }),
  z.strictObject({ action: z.literal('metrics'), enabled: z.boolean(), version }),
  z.strictObject({ action: z.literal('feedback'), answer: z.enum(answers), version }),
  z.strictObject({ action: z.literal('request'), plan: z.enum(['pro', 'studio']), version }),
  z.strictObject({ action: z.literal('withdraw'), version }),
])
type State = Omit<Subscription, 'active'> & { ticket: string | null; hidden: number }
const effective = (s: State, now: number) => (s.ends && s.ends > now ? s.plan : 'free')
const period = (req: Request) => z.enum(['7', '30', '90']).default('30').parse(req.query.days)
const conflict = 'O plano mudou. Atualize a página para conferir a versão atual.'
export function pilot(
  app: Express,
  db: DatabaseSync,
  requireOwner: (req: Request) => User,
  authorize: (req: Request, password: string) => Promise<User>,
  fail: Fail,
  membership: (owner: string) => { plan: 'pro' | 'studio'; ends: number | null } | null = () => null,
) {
  db.exec(`
 CREATE TABLE IF NOT EXISTS pilot(
 owner TEXT PRIMARY KEY REFERENCES owners(id) ON DELETE CASCADE,
 plan TEXT NOT NULL DEFAULT 'free' CHECK(plan IN ('free','pro','studio')),
 ends INTEGER,version INTEGER NOT NULL DEFAULT 1,hidden INTEGER NOT NULL DEFAULT 0,
 consent INTEGER,feedback TEXT,requested INTEGER,ticket TEXT UNIQUE);
 CREATE TABLE IF NOT EXISTS pilot_changes(owner TEXT REFERENCES owners(id) ON DELETE CASCADE,created INTEGER NOT NULL,message TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS pilot_changes_idx ON pilot_changes(owner);
 CREATE TABLE IF NOT EXISTS pilot_usage(owner TEXT REFERENCES owners(id) ON DELETE CASCADE,day TEXT NOT NULL,signal TEXT NOT NULL,PRIMARY KEY(owner,day,signal));
 CREATE INDEX IF NOT EXISTS pilot_usage_idx ON pilot_usage(day,signal);
 INSERT OR IGNORE INTO pilot(owner,hidden) SELECT id,CASE WHEN json_array_length(data,'$.students')>0 THEN 1 ELSE 0 END FROM owners WHERE email IS NOT NULL;
 `)
  const field = fieldResults(db)
  const firstDay = (start: string) => Date.parse(start + 'T03:00:00Z')
  const retainedSince = () => firstDay(date(Date.now() - 89 * day))
  const admins = new Set(
    (process.env.PILOT_ADMIN_IDS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => z.uuid().parse(s)),
  )
  const ownerExists = db.prepare('SELECT 1 FROM pilot WHERE owner=?')
  const hasAdmin = () => [...admins].some((id) => ownerExists.get(id))
  const levels = new Map<string, number>()
  const fetch = db.prepare(
    'SELECT plan,ends,version,hidden,consent,feedback,ticket,requested FROM pilot WHERE owner=?',
  )
  function select(id: string) {
    const row = fetch.get(id) as State | undefined
    const paid = membership(id)
    return paid && row ? { ...row, plan: paid.plan, ends: paid.ends, billing: true } : row
  }
  function state(id: string) {
    return select(id) ?? fail(403, 'Crie uma conta para participar do piloto.')
  }
  function accountView(s: State, now: number): Subscription {
    const { plan, ends, version, consent, feedback, requested } = s
    return {
      plan,
      active: effective(s, now),
      ends,
      version,
      consent,
      feedback,
      requested,
      ...('billing' in s ? { billing: true } : {}),
    }
  }
  function record(owner: string, message: string) {
    db.prepare('INSERT INTO pilot_changes VALUES(?,?,?)').run(owner, Date.now(), message)
  }
  function atomic(fn: () => void) {
    db.exec('BEGIN IMMEDIATE')
    try {
      fn()
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  function signed(req: Request) {
    const user = requireOwner(req)
    if (user.id !== req.params.workspace) fail(403, 'A sessão mudou. Entre na conta correspondente.')
    return user
  }
  function admin(req: Request, unlock = false) {
    const user = signed(req)
    if (!user.email || !admins.has(user.id)) fail(403, 'Acesso administrativo restrito.')
    if (!unlock && (levels.get(user.sid) || 0) <= Date.now())
      fail(401, 'Confirme sua senha para acessar a administração.')
    return user
  }
  const old = db.prepare('DELETE FROM pilot_usage WHERE day<?')
  let cleaned = ''
  function expire() {
    const now = Date.now()
    if (date(now) !== cleaned) {
      old.run(date(now - 89 * day))
      field.expire(retainedSince())
      cleaned = date(now)
    }
  }
  expire()
  setInterval(expire, 3600000).unref()
  const add = db.prepare(
    'INSERT OR IGNORE INTO pilot_usage(owner,day,signal) SELECT owner,?,? FROM pilot WHERE owner=? AND consent IS NOT NULL',
  )
  function observe(id: string, signal: Signal) {
    expire()
    add.run(date(Date.now()), signal, id)
  }
  const base = '/api/pilot/:workspace'
  app.put(base + '/guide', (req, res) => {
    const user = signed(req)
    if (!user.email) fail(403, 'Entre na sua conta.')
    const { hidden } = z.strictObject({ hidden: z.boolean() }).parse(req.body)
    db.prepare('UPDATE pilot SET hidden=? WHERE owner=?').run(Number(hidden), user.id)
    res.json({ hidden })
  })
  function report(user: User, days: number): Report {
    const uid = user.id,
      now = Date.now(),
      start = date(now - day * (days - 1)),
      end = date(now)
    const info = select(uid),
      w: Workspace = JSON.parse(user.data)
    const trend = Array.from({ length: days }, (_, i) => ({
      date: date(now - day * (days - 1 - i)),
      sessions: 0,
      publications: 0,
    }))
    const byDay = new Map(trend.map((d) => [d.date, d]))
    const counts = new Map(
      w.students.map((s) => [s.id, { name: s.name, sessions: 0, last: '', publications: 0 }]),
    )
    for (const row of db
      .prepare(
        "SELECT student,json_extract(data,'$.date') AS d FROM logs WHERE owner=? AND json_extract(data,'$.interrupted') IS NULL AND d BETWEEN ? AND ?",
      )
      .iterate(uid, start, end)) {
      const d = String(row.d),
        p = counts.get(String(row.student))
      if (p && byDay.has(d)) {
        p.sessions++
        if (d > p.last) p.last = d
        byDay.get(d)!.sessions++
      }
    }
    for (const row of db
      .prepare("SELECT student,created FROM events WHERE owner=? AND kind='Publicação' AND created>=?")
      .iterate(uid, start)) {
      const p = counts.get(String(row.student)),
        t = byDay.get(date(Date.parse(String(row.created))))
      if (t && p) {
        t.publications++
        p.publications++
      }
    }
    const people = [...counts.values()].sort(
      (a, b) => b.sessions - a.sessions || a.name.localeCompare(b.name, 'pt-BR'),
    )
    const subscription = info ? accountView(info, now) : null
    const result: Report = {
      fieldResult: info ? field.current(uid, retainedSince()) : null,
      admin: admins.has(uid) && !!user.email,
      renewals: hasAdmin(),
      subscription,
      history: db
        .prepare('SELECT created,message FROM pilot_changes WHERE owner=? ORDER BY rowid DESC LIMIT 12')
        .all(uid) as Report['history'],
      start,
      end,
      trend,
      students: w.students.length,
      links: Number(db.prepare('SELECT COUNT(*) n FROM links WHERE owner=?').get(uid)!.n),
      participants: people.filter((p) => p.sessions > 0).length,
      sessions: trend.reduce((a, b) => a + b.sessions, 0),
      publications: trend.reduce((a, b) => a + b.publications, 0),
    }
    if (subscription && subscription.active !== 'free') result.people = people
    if (subscription?.active === 'studio') {
      result.teachers = db
        .prepare(
          `SELECT json_extract(o.data,'$.trainer.name') name,
 SUM(CASE WHEN a.action='editou a ficha de' THEN 1 ELSE 0 END) edits,
 SUM(CASE WHEN a.action='publicou um treino de' THEN 1 ELSE 0 END) publications
 FROM team_activity a JOIN owners o ON a.teacher=o.id
 WHERE a.owner=? AND a.created>=? GROUP BY a.teacher ORDER BY publications DESC, edits DESC`,
        )
        .all(uid, Date.parse(start + 'T03:00:00Z')) as Report['teachers']
    }
    return result
  }
  app.get(base, (req, res) => res.json(report(signed(req), +period(req))))
  app.post(base, (req, res) => {
    const user = signed(req),
      uid = user.id,
      input = operation.parse(req.body),
      days = +period(req)
    atomic(() => {
      const s = state(uid),
        now = Date.now()
      if (input.version !== s.version) fail(409, conflict)
      if (['plan', 'request'].includes(input.action) && membership(uid))
        fail(409, 'Gerencie a assinatura no painel de pagamentos de teste.')
      switch (input.action) {
        case 'shareTest':
          field.update(uid, input.result, now)
          break
        case 'removeTest':
          field.update(uid, null, now)
          break
        case 'plan': {
          if (input.plan === s.plan) fail(409, conflict)
          if (input.plan !== 'free' && s.ends && s.ends <= now)
            fail(409, 'Este ciclo terminou. Solicite uma renovação.')
          const ends = s.ends ?? now + cycle
          db.prepare('UPDATE pilot SET plan=?,ends=?,requested=NULL,ticket=NULL WHERE owner=?').run(
            input.plan,
            ends,
            uid,
          )
          record(
            uid,
            input.plan === 'free' ? 'Retorno ao Essencial' : planName[input.plan] + ' ativado sem cobrança',
          )
          break
        }
        case 'request':
          if (
            !hasAdmin() ||
            !s.ends ||
            s.requested ||
            s.ends > now + cycle ||
            (s.ends > now && s.plan !== input.plan)
          )
            fail(409, 'Renovação indisponível neste momento.')
          db.prepare('UPDATE pilot SET ticket=?,requested=?,plan=? WHERE owner=?').run(
            randomUUID(),
            now,
            input.plan,
            uid,
          )
          record(uid, 'Renovação solicitada • ' + planName[input.plan])
          break
        case 'withdraw':
          if (!s.requested) fail(409, conflict)
          db.prepare('UPDATE pilot SET ticket=NULL,requested=NULL WHERE owner=?').run(uid)
          record(uid, 'Solicitação de renovação retirada')
          break
        case 'metrics':
          if (!!s.consent === input.enabled) fail(409, conflict)
          db.prepare('UPDATE pilot SET consent=?, feedback=NULL WHERE owner=?').run(
            input.enabled ? now : null,
            uid,
          )
          if (!input.enabled) db.prepare('DELETE FROM pilot_usage WHERE owner=?').run(uid)
          break
        case 'feedback':
          if (!s.consent) fail(403, 'A participação nas métricas é opcional. Ative-a antes de responder.')
          db.prepare('UPDATE pilot SET feedback=? WHERE owner=?').run(input.answer, uid)
          break
      }
      db.prepare('UPDATE pilot SET version=version+1 WHERE owner=?').run(uid)
    })
    res.json(report(user, days))
  })
  app.post(base + '/admin/unlock', async (req, res) => {
    const user = admin(req, true)
    const { current } = z.strictObject({ current: account.shape.password }).parse(req.body)
    const fresh = await authorize(req, current)
    if (fresh.sid !== user.sid || fresh.id !== user.id) fail(403, 'Sessão inválida.')
    for (const [sid, expiry] of levels) if (expiry <= Date.now()) levels.delete(sid)
    levels.set(user.sid, Date.now() + 600000)
    res.json({ ok: true })
  })
  app.get(base + '/admin', (req, res) => {
    admin(req)
    expire()
    const start = date(Date.now() - (+period(req) - 1) * day)
    const value: Dashboard = {
      field: field.summary(firstDay(start)),
      total: 0,
      distribution: { free: 0, pro: 0, studio: 0 },
      participating: 0,
      usage: { roster: 0, draft: 0, ai: 0, publish: 0, session: 0 },
      answers: { yes: 0, maybe: 0, no: 0 },
      requests: [],
    }
    const now = Date.now()
    for (const item of db
      .prepare('SELECT * FROM pilot ORDER BY requested')
      .iterate() as Iterable<unknown>) {
      const s = item as State & { owner: string }
      value.total++
      const paid = membership(s.owner)
      value.distribution[effective(paid ? { ...s, plan: paid.plan, ends: paid.ends } : s, now)]++
      if (s.consent) {
        value.participating++
        if (s.feedback) value.answers[s.feedback]++
      }
      if (s.ticket && s.ends && s.requested)
        value.requests.push({
          ticket: s.ticket,
          version: s.version,
          plan: s.plan,
          ends: s.ends,
          requested: s.requested,
        })
    }
    for (const row of db
      .prepare('SELECT signal,COUNT(DISTINCT owner) n FROM pilot_usage WHERE day>=? GROUP BY signal')
      .all(start)) {
      if (signals.includes(row.signal as Signal)) value.usage[row.signal as Signal] = Number(row.n)
    }
    res.json(value)
  })
  app.post(base + '/admin/review', (req, res) => {
    admin(req)
    const input = z.strictObject({ ticket: z.uuid(), version, approve: z.boolean() }).parse(req.body)
    atomic(() => {
      const item = db
        .prepare('SELECT owner FROM pilot WHERE ticket=? AND version=?')
        .get(input.ticket, input.version)
      if (!item) fail(409, conflict)
      const uid = String(item.owner),
        s = state(uid)
      const ends = input.approve ? Math.max(Date.now(), s.ends!) + cycle : s.ends
      db.prepare('UPDATE pilot SET requested=NULL,ticket=NULL,ends=?,version=version+1 WHERE owner=?').run(
        ends,
        uid,
      )
      record(uid, input.approve ? 'Renovação aprovada • mais 30 dias' : 'Renovação recusada')
    })
    res.json({ ok: true })
  })
  return {
    register: (uid: string) => db.prepare('INSERT INTO pilot(owner) VALUES(?)').run(uid),
    guide: (uid: string) => select(uid)?.hidden === 0,
    observe,
    personal(uid: string) {
      expire()
      const s = state(uid)
      return {
        subscription: accountView(s, Date.now()),
        fieldResult: field.current(uid, retainedSince()),
        guideHidden: !!s.hidden,
        history: db
          .prepare('SELECT created,message FROM pilot_changes WHERE owner=? ORDER BY rowid')
          .all(uid),
        metrics: db.prepare('SELECT day,signal FROM pilot_usage WHERE owner=? ORDER BY day').all(uid),
      }
    },
  }
}
