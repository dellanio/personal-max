import type { Express } from 'express'
import type { DatabaseSync } from 'node:sqlite'
import { createECDH, createHash, ECDH, randomBytes } from 'node:crypto'
import { Temporal } from '@js-temporal/polyfill'
import { sendNotification, type PushSubscription } from 'web-push'
import { z } from 'zod'
import type { ReminderPanel, ReminderPreferences } from '../src/portalModel.ts'
import type { studentPortal } from './portal.ts'
import type { openVault } from './vault.ts'

type Vault = ReturnType<typeof openVault>
type Fail = (status: number, message: string) => never
type Transport = {
  publicKey: string
  send: (subscription: PushSubscription, payload: string, ttl: number) => Promise<void>
}
const minute = 60000
const digest = (value: string) => createHash('sha256').update(value).digest('hex')
const endpoint = z
  .string()
  .max(2048)
  .regex(
    /^https:\/\/(?:fcm\.googleapis\.com\/fcm\/send\/[\w:-]+|updates\.push\.services\.mozilla\.com\/wpush\/v[12]\/[\w-]+|web\.push\.apple\.com\/[\w-]+)$/,
  )
const subscription = z.strictObject({
  endpoint,
  expirationTime: z.int().positive().nullish(),
  keys: z.strictObject({
    auth: z.base64url().length(22),
    p256dh: z
      .base64url()
      .length(87)
      .refine((key) => {
        try {
          return ECDH.convertKey(key, 'prime256v1', 'base64url', 'base64url') === key
        } catch {
          return false
        }
      }),
  }),
})
const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
const input = z
  .strictObject({
    binding: z.uuid(),
    revision: z.int().nonnegative(),
    internal: z.boolean(),
    lessons: z.boolean(),
    invoices: z.boolean(),
    zone: z
      .string()
      .max(80)
      .regex(/^[A-Za-z][\w+.\/-]*$/)
      .refine((timeZone) => {
        try {
          new Intl.DateTimeFormat('pt-BR', { timeZone })
          return true
        } catch {
          return false
        }
      }),
    quietStart: time,
    quietEnd: time,
    subscription: subscription.nullable(),
  })
  .refine((p) => p.lessons || p.invoices || (!p.internal && !p.subscription))
const defaults: ReminderPreferences = {
  internal: false,
  lessons: true,
  invoices: true,
  zone: 'America/Sao_Paulo',
  quietStart: '22:00',
  quietEnd: '07:00',
}

function webPush(): Transport | undefined {
  const { VAPID_SUBJECT: subject, VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey } = process.env
  if (!subject && !publicKey && !privateKey) return
  try {
    if (
      !publicKey ||
      !privateKey ||
      !subject?.startsWith('mailto:') ||
      !z.email().safeParse(subject.slice(7)).success
    )
      throw Error()
    const keys = createECDH('prime256v1')
    const raw = Buffer.from(privateKey, 'base64url')
    if (raw.length !== 32 || raw.toString('base64url') !== privateKey) throw Error()
    keys.setPrivateKey(raw)
    if (keys.getPublicKey('base64url') !== publicKey) throw Error()
    return {
      publicKey,
      async send(target, payload, ttl) {
        // web-push 4 usa https.request, sem seguir redirecionamentos.
        await sendNotification(target, payload, {
          TTL: ttl,
          timeout: 10000,
          topic: JSON.parse(payload).tag,
          vapidDetails: { publicKey, privateKey, subject },
        })
      },
    }
  } catch {
    console.warn('PersonalMax: Web Push desativado. Confira a configuração VAPID.')
  }
}

type Session = {
  binding: string
  owner: string
  student: string
  revision: number
  preferences: string | null
  content: Uint8Array | null
  fingerprint: string | null
}
type Reminder = {
  kind: 'lesson' | 'invoice'
  event: string
  version: string
  due: number
  expires: number
}
type Job = Reminder & { tag: string; session: string; attempts: number }
const preferences = (s: Session): ReminderPreferences =>
  s.preferences ? JSON.parse(s.preferences) : defaults

// Os avisos internos são uma projeção só de leitura da janela atual. A fila
// persistente guarda exclusivamente entregas externas e recibos de deduplicação.
function current(db: DatabaseSync, session: Session, now: number): Reminder[] {
  const { zone, lessons, invoices, quietStart, quietEnd } = preferences(session)
  const local = Temporal.Instant.fromEpochMilliseconds(now).toZonedDateTimeISO(zone)
  const hour = local.toPlainTime().toString({ smallestUnit: 'minute' })
  if (quietStart > quietEnd ? hour >= quietStart || hour < quietEnd : hour >= quietStart && hour < quietEnd)
    return []
  const { owner, student } = session
  const events: Reminder[] = []
  if (lessons) {
    const rows = db
      .prepare(
        `SELECT id,revision,start FROM calendar_events
      WHERE owner=? AND student=? AND status IN ('scheduled','confirmed')
      AND start>? AND start<=? ORDER BY start`,
      )
      .all(owner, student, now, now + 60 * minute)
    for (const row of rows)
      events.push({
        kind: 'lesson',
        event: String(row.id),
        version: String(row.revision),
        due: Number(row.start) - 60 * minute,
        expires: Number(row.start),
      })
  }
  if (invoices && hour >= '09:00') {
    const date = local.toPlainDate()
    const due = date.toZonedDateTime({ timeZone: zone, plainTime: '09:00' }).epochMilliseconds
    const expires = date.add({ days: 1 }).toZonedDateTime(zone).epochMilliseconds
    const rows = db
      .prepare(
        `SELECT json_extract(i.value,'$.id') id
      FROM owners o,json_each(o.data,'$.students') s,json_each(s.value,'$.invoices') i
      WHERE o.id=? AND json_extract(s.value,'$.id')=? AND json_extract(i.value,'$.paid')=''
      AND json_extract(i.value,'$.due')=?`,
      )
      .all(owner, student, date.toString())
    for (const row of rows)
      events.push({
        kind: 'invoice',
        event: String(row.id),
        version: date.toString(),
        due,
        expires,
      })
  }
  return events
}

export function reminderQueue(
  db: DatabaseSync,
  vault: Vault,
  transport: Transport | undefined,
  clock = Date.now,
  fail: Fail = (status, message) => {
    throw Object.assign(Error(message), { status })
  },
) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS reminder_settings(
      binding TEXT PRIMARY KEY REFERENCES portal_access(id) ON DELETE CASCADE,
      revision INTEGER NOT NULL,preferences TEXT NOT NULL,updated INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS reminder_devices(
      session TEXT PRIMARY KEY REFERENCES portal_sessions(digest) ON DELETE CASCADE,
      fingerprint TEXT NOT NULL UNIQUE,content BLOB NOT NULL,expires INTEGER,vapid TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS reminder_jobs(
      tag TEXT PRIMARY KEY,session TEXT NOT NULL REFERENCES reminder_devices(session) ON DELETE CASCADE,
      kind TEXT NOT NULL,event TEXT NOT NULL,version TEXT NOT NULL,due INTEGER NOT NULL,expires INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,next INTEGER NOT NULL,sent INTEGER,shown INTEGER,
      UNIQUE(session,kind,event,version,due)
    );
    CREATE INDEX IF NOT EXISTS reminder_due ON reminder_jobs(next) WHERE sent IS NULL AND attempts<3;
  `)
  const publicKey = transport?.publicKey ?? null
  const vapid = publicKey ? digest(publicKey) : null
  function atomic<T>(fn: () => T) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = fn()
      db.exec('COMMIT')
      return result
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
  const sessionQuery = db.prepare(`SELECT s.binding,a.owner,a.student,COALESCE(p.revision,0) revision,
    p.preferences,d.content,d.fingerprint FROM portal_sessions s
    JOIN portal_access a ON a.id=s.binding AND a.verified IS NOT NULL
    LEFT JOIN reminder_settings p ON p.binding=a.id
    LEFT JOIN reminder_devices d ON d.session=s.digest AND (d.expires IS NULL OR d.expires>?) AND d.vapid=?
    WHERE s.digest=? AND s.expires>?`)
  const session = (sid: string, now: number) =>
    sessionQuery.get(now, vapid, sid, now) as Session | undefined
  function requireSession(sid: string, binding: string, now: number) {
    const row = session(sid, now)
    if (!row || row.binding !== binding) fail(401, 'Sua sessão do portal terminou. Entre novamente.')
    return row
  }
  function read(sid: string, binding: string): ReminderPanel {
    const now = clock()
    const row = requireSession(sid, binding, now)
    const selected = preferences(row)
    const notices = selected.internal
      ? current(db, row, now).map(({ kind, due, expires }) => ({
          kind,
          at: kind === 'lesson' ? expires : due,
        }))
      : []
    return { ...selected, revision: row.revision, publicKey, push: !!row.content, notices }
  }
  const ref = (sid: string, fingerprint: string) => JSON.stringify(['web-push', sid, fingerprint])
  function save(sid: string, raw: unknown) {
    const { binding, revision, subscription: device, ...selected } = input.parse(raw)
    return atomic(() => {
      const now = clock()
      const row = requireSession(sid, binding, now)
      if (revision !== row.revision) fail(409, 'As preferências mudaram. Recarregue os lembretes.')
      if (device && !publicKey) fail(503, 'Web Push indisponível nesta instalação.')
      if (device?.expirationTime && device.expirationTime <= now)
        fail(400, 'A inscrição venceu. Ative novamente.')
      db.prepare(
        `INSERT INTO reminder_settings(binding,revision,preferences,updated) VALUES(?,?,?,?)
        ON CONFLICT(binding) DO UPDATE SET revision=excluded.revision,preferences=excluded.preferences,updated=excluded.updated`,
      ).run(binding, revision + 1, JSON.stringify(selected), now)
      if (!device) db.prepare('DELETE FROM reminder_devices WHERE session=?').run(sid)
      else {
        const fingerprint = digest(device.endpoint)
        // Expiration metadata belongs to the row, not to the delivery identity.
        const data = Buffer.from(JSON.stringify({ endpoint: device.endpoint, keys: device.keys }))
        let unchanged = false
        if (row.content && fingerprint === row.fingerprint) {
          try {
            const prior = subscription.parse(
              JSON.parse(vault.unseal(row.content, ref(sid, fingerprint)).toString()),
            )
            unchanged =
              prior.endpoint === device.endpoint &&
              prior.keys.auth === device.keys.auth &&
              prior.keys.p256dh === device.keys.p256dh
          } catch {
            // A fresh opt-in can replace an unreadable subscription.
          }
        }
        const content = unchanged ? row.content! : vault.seal(data, ref(sid, fingerprint))
        // A new set of device keys invalidates pending tags, but not receipts for
        // notifications already displayed on this device.
        if (!unchanged) db.prepare('DELETE FROM reminder_jobs WHERE session=? AND shown IS NULL').run(sid)
        // Um endpoint só pode pertencer a uma sessão presente neste aparelho.
        db.prepare(
          `DELETE FROM reminder_devices WHERE (session=? AND fingerprint<>?)
          OR (fingerprint=? AND session<>?)`,
        ).run(sid, fingerprint, fingerprint, sid)
        db.prepare(
          `INSERT INTO reminder_devices(session,fingerprint,content,expires,vapid) VALUES(?,?,?,?,?)
          ON CONFLICT(session) DO UPDATE SET content=excluded.content,expires=excluded.expires,vapid=excluded.vapid`,
        ).run(sid, fingerprint, content, device.expirationTime ?? null, vapid)
      }
      return read(sid, binding)
    })
  }

  const enqueue = db.prepare(`INSERT INTO reminder_jobs(tag,session,kind,event,version,due,expires,next)
    VALUES(:tag,:session,:kind,:event,:version,:due,:expires,:now)
    ON CONFLICT(session,kind,event,version,due) DO NOTHING`)
  // A lesson is tied to an instant, an invoice to its local due date.
  const shown =
    db.prepare(`SELECT 1 FROM reminder_jobs WHERE session=? AND kind=? AND event=? AND shown IS NOT NULL
    AND ((kind='invoice' AND version=?) OR (kind='lesson' AND due=?))`)
  const displayed = (sid: string, item: Reminder) =>
    !!shown.get(sid, item.kind, item.event, item.version, item.due)
  function schedule() {
    const now = clock()
    db.prepare('DELETE FROM portal_sessions WHERE expires<=?').run(now)
    db.prepare('DELETE FROM reminder_devices WHERE expires<=? OR vapid IS NOT ?').run(now, vapid)
    // Keep an invoice receipt until that date ends even in UTC−12.
    db.prepare(
      `DELETE FROM reminder_jobs WHERE expires<=? AND
      (shown IS NULL OR kind<>'invoice' OR (unixepoch(version)+36*3600)*1000<=?)`,
    ).run(now, now)
    for (const row of db.prepare('SELECT session FROM reminder_devices').all()) {
      const sid = String(row.session)
      atomic(() => {
        const active = session(sid, now)
        if (!active?.content) return
        for (const item of current(db, active, now))
          if (!displayed(sid, item))
            enqueue.run({ ...item, session: sid, tag: randomBytes(16).toString('base64url'), now })
      })
    }
  }
  function valid(job: Job, now: number) {
    const active = session(job.session, now)
    if (!active?.content || job.expires <= now || displayed(job.session, job)) return
    return current(db, active, now).some(
      (item) =>
        item.kind === job.kind &&
        item.event === job.event &&
        item.version === job.version &&
        item.due === job.due,
    )
      ? active
      : undefined
  }
  function deliver(sid: string, tag: string) {
    return atomic(() => {
      const now = clock()
      const job = db
        .prepare(
          `SELECT * FROM reminder_jobs WHERE session=? AND tag=?
        AND shown IS NULL AND attempts>0`,
        )
        .get(sid, tag) as Job | undefined
      if (!job || !valid(job, now)) return false
      db.prepare('UPDATE reminder_jobs SET shown=? WHERE tag=?').run(now, tag)
      return true
    })
  }
  // A reserva persiste antes da chamada externa. Após reinício, a mesma tag
  // continua na fila e o worker só pode confirmar uma exibição.
  function reserve(tag: string) {
    return atomic(() => {
      const now = clock()
      const job = db
        .prepare(
          `SELECT * FROM reminder_jobs WHERE tag=? AND next<=?
        AND attempts<3 AND sent IS NULL AND shown IS NULL`,
        )
        .get(tag, now) as Job | undefined
      if (!job) return
      const active = valid(job, now)
      if (!active?.content || !active.fingerprint) return
      const { fingerprint } = active
      let target
      try {
        const data = vault.unseal(active.content, ref(job.session, fingerprint))
        target = subscription.parse(JSON.parse(data.toString()))
      } catch {
        db.prepare('DELETE FROM reminder_devices WHERE session=?').run(job.session)
        return
      }
      db.prepare('UPDATE reminder_jobs SET attempts=attempts+1,next=? WHERE tag=?').run(
        now + (job.attempts === 0 ? 1 : 5) * minute,
        tag,
      )
      return {
        target,
        fingerprint,
        content: active.content,
        ttl: Math.min(300, Math.ceil((job.expires - now) / 1000)),
      }
    })
  }
  async function process() {
    schedule()
    if (!transport) return
    const rows = db
      .prepare(
        `SELECT tag FROM reminder_jobs WHERE sent IS NULL
      AND shown IS NULL AND attempts<3 AND next<=? AND expires>? ORDER BY due`,
      )
      .all(clock(), clock())
    const counts = { accepted: 0, expired: 0, failed: 0 }
    for (const row of rows) {
      const tag = String(row.tag)
      const claim = reserve(tag)
      if (!claim) continue
      try {
        await transport.send(claim.target, JSON.stringify({ tag }), claim.ttl)
        db.prepare('UPDATE reminder_jobs SET sent=? WHERE tag=?').run(clock(), tag)
        counts.accepted++
      } catch (error) {
        const code = Number((error as { statusCode?: number })?.statusCode)
        if (code === 404 || code === 410) {
          // Uma reinscrição pode ter ocorrido durante a chamada ao provedor.
          const removed = db
            .prepare(
              `DELETE FROM reminder_devices WHERE fingerprint=? AND content=?
            AND session=(SELECT session FROM reminder_jobs WHERE tag=?)`,
            )
            .run(claim.fingerprint, claim.content, tag)
          if (removed.changes) counts.expired++
        } else {
          if (code >= 300 && code < 500 && code !== 408 && code !== 429)
            db.prepare('UPDATE reminder_jobs SET next=expires WHERE tag=?').run(tag)
          counts.failed++
        }
      }
    }
    return counts
  }
  return { read, save, deliver, process }
}

export function reminders(
  app: Express,
  db: DatabaseSync,
  portal: ReturnType<typeof studentPortal>,
  vault: Vault,
  fail: Fail,
) {
  const queue = reminderQueue(db, vault, webPush(), Date.now, fail)
  const route = '/api/portal/reminders'
  app.get(route, (req, res) => {
    const binding = z.uuid().parse(req.query.binding)
    portal.requireSession(req, binding)
    res.json(queue.read(portal.sid(req), binding))
  })
  app.put(route, (req, res) => {
    const binding = z.uuid().parse(req.body?.binding)
    portal.requireSession(req, binding)
    res.json(queue.save(portal.sid(req), req.body))
  })
  app.post(route + '/display', (req, res) => {
    portal.requireSession(req)
    const { tag } = z.strictObject({ tag: z.string().regex(/^[\w-]{22}$/) }).parse(req.body)
    res.json({ show: queue.deliver(portal.sid(req), tag) })
  })
  let busy = false
  async function run() {
    if (busy) return
    busy = true
    try {
      const counts = await queue.process()
      if (counts && (counts.accepted || counts.expired || counts.failed))
        console.info('PersonalMax · Web Push', counts)
    } catch {
      console.warn('PersonalMax: falha no processamento de lembretes.')
    } finally {
      busy = false
    }
  }
  void run()
  setInterval(run, 30000).unref()
}
