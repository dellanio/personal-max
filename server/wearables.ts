import { createHash, randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import type { Express, Request } from 'express'
import { z } from 'zod'
import type { openVault } from './vault.ts'
import type { studentPortal } from './portal.ts'
import { watchSimulator, type WatchSource } from './watchSimulator.ts'
import { activityTypes, type WatchActivity, type WatchPage } from '../src/watchModel.ts'

type Vault = ReturnType<typeof openVault>
type Failure = (status: number, message: string) => never
type Verify = () => { id: string; owner: string; student: string }
type Consent = {
  binding: string
  source: string
  grant_id: string
  zone: string
  approved: number
  expires: number
  secret: Uint8Array | null
  revision: number
  last_sync: number | null
}
type Item = {
  id: string
  identity: string
  content: Uint8Array
  revision: number
  session: string | null
  dismissed: number
}
const sourceName = 'simulator'
const day = 86400000
const conflict = 'O vínculo ou a atividade mudou. Atualize o painel do relógio.'
const unavailable = 'O simulador de relógio está desativado.'
const grantInput = z.strictObject({ grant: z.uuid() })
const choice = grantInput.extend({
  activity: z.uuid(),
  revision: z.int().positive(),
  session: z.union([z.literal('skip'), z.null(), z.string().regex(/^[a-f0-9]{64}$/)]),
})
const authorization = z.strictObject({
  source: z.literal(sourceName),
  authorized: z.literal(true),
  previous: z.uuid().nullable(),
  zone: z
    .string()
    .min(1)
    .max(80)
    .regex(/^[A-Za-z][A-Za-z0-9_+./-]*$/)
    .refine((timeZone) => {
      try {
        new Intl.DateTimeFormat('pt-BR', { timeZone })
        return true
      } catch {
        return false
      }
    }),
})
const activity = z.strictObject({
  external: z.string().trim().min(1).max(140),
  started: z.iso.datetime({ offset: true }),
  duration: z.int().min(1).max(86400),
  kind: z.enum(activityTypesKeys()),
})
function activityTypesKeys() {
  return Object.keys(activityTypes) as Array<keyof typeof activityTypes>
}
const savedActivity = activity.extend({ zone: authorization.shape.zone })
const batch = z.strictObject({
  items: z.array(activity).max(100),
  cursor: z.string().min(1).max(512),
  more: z.boolean(),
})
const credential = z.strictObject({
  token: z.string().min(1).max(2048),
  cursor: z.string().max(512).nullable(),
})
const hash = (parts: unknown[]) => createHash('sha256').update(JSON.stringify(parts)).digest('hex')
const authRef = (binding: string, grant: string) =>
  JSON.stringify(['watch:consent', sourceName, binding, grant])
const activityRef = (binding: string, id: string, identity: string) =>
  JSON.stringify(['watch:activity', sourceName, binding, id, identity])
const sourceError = 'O relógio não confirmou os dados. Tente sincronizar novamente.'
export function watchStore(
  db: DatabaseSync,
  vault: Vault,
  source: WatchSource | undefined,
  fail: Failure,
  clock = Date.now,
) {
  db.exec(`
 CREATE TABLE IF NOT EXISTS watch_consents(
  binding TEXT PRIMARY KEY REFERENCES portal_access(id) ON DELETE CASCADE,
  source TEXT NOT NULL,grant_id TEXT NOT NULL UNIQUE,zone TEXT NOT NULL,
  approved INTEGER NOT NULL,expires INTEGER NOT NULL,secret BLOB,revision INTEGER NOT NULL DEFAULT 1,
  last_sync INTEGER,UNIQUE(binding,source)
 );
 CREATE TABLE IF NOT EXISTS watch_activities(
  id TEXT PRIMARY KEY,binding TEXT NOT NULL,source TEXT NOT NULL,identity TEXT NOT NULL,
  content BLOB NOT NULL,imported INTEGER NOT NULL,session TEXT,dismissed INTEGER NOT NULL DEFAULT 0,
  revision INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY(binding,source) REFERENCES watch_consents(binding,source) ON DELETE CASCADE,
  UNIQUE(binding,source,identity),UNIQUE(binding,source,session)
 );
 CREATE INDEX IF NOT EXISTS watch_imported ON watch_activities(imported);`)
  function atomic<T>(action: () => T) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = action()
      db.exec('COMMIT')
      return result
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  const read = (binding: string) =>
    db.prepare('SELECT * FROM watch_consents WHERE binding=? AND source=?').get(binding, sourceName) as
      Consent | undefined
  function purge() {
    const now = clock()
    db.prepare(
      'UPDATE watch_consents SET secret=NULL,revision=revision+1 WHERE expires<=? AND secret IS NOT NULL',
    ).run(now)
    db.prepare('DELETE FROM watch_consents WHERE expires<=?').run(now - 30 * day)
    db.prepare('DELETE FROM watch_activities WHERE imported<=?').run(now - 365 * day)
  }
  const provider = () => source ?? fail(503, unavailable)
  function expected(verify: Verify, grant: string) {
    const binding = verify().id
    const auth = read(binding)
    if (!auth || auth.grant_id !== grant) fail(409, conflict)
    return auth
  }
  function checked(verify: Verify, auth: Consent) {
    const current = expected(verify, auth.grant_id)
    if (current.revision !== auth.revision) fail(409, conflict)
    if (!current.secret || current.expires <= clock())
      fail(403, 'Renove a permissão de leitura do relógio.')
  }
  function unseal(auth: Consent) {
    if (!auth.secret || auth.expires <= clock()) fail(403, 'Renove a permissão de leitura do relógio.')
    return credential.parse(
      JSON.parse(vault.unseal(auth.secret, authRef(auth.binding, auth.grant_id)).toString()),
    )
  }
  function alertRevocation() {
    console.warn('PersonalMax: a origem do relógio não confirmou a revogação.')
  }
  async function authorize(verify: Verify, raw: unknown) {
    const binding = verify().id
    const { previous, zone } = authorization.parse(raw)
    const check = () => {
      const active = read(binding)
      if ((active?.grant_id ?? null) !== previous || (active?.secret && active.expires > clock()))
        fail(409, conflict)
    }
    check()
    const token = await provider().authorize()
    try {
      const id = randomUUID()
      const payload = credential.parse({ token, cursor: null })
      const content = vault.seal(Buffer.from(JSON.stringify(payload)), authRef(binding, id))
      atomic(() => {
        if (verify().id !== binding) fail(409, conflict)
        check()
        const now = clock()
        db.prepare(
          `INSERT INTO watch_consents(binding,source,grant_id,zone,approved,expires,secret) VALUES(?,?,?,?,?,?,?)
        ON CONFLICT(binding) DO UPDATE SET grant_id=excluded.grant_id,zone=excluded.zone,approved=excluded.approved,
        expires=excluded.expires,secret=excluded.secret,last_sync=NULL,revision=revision+1`,
        ).run(binding, sourceName, id, zone, now, now + 30 * day, content)
      })
    } catch (error) {
      await provider().revoke(token).catch(alertRevocation)
      throw error
    }
  }
  const insert = db.prepare(`INSERT INTO watch_activities(id,binding,source,identity,content,imported)
   VALUES (?,?,?,?,?,?) ON CONFLICT(binding,source,identity) DO NOTHING`)
  async function sync(verify: Verify, grant: string) {
    const adapter = provider()
    let auth = expected(verify, grant)
    let added = 0
    for (let i = 0; i < 10; i++) {
      const { token, cursor } = unseal(auth)
      const reply = await adapter.read(token, cursor).catch(() => fail(502, sourceError))
      if (reply && typeof reply === 'object' && 'denied' in reply && reply.denied === true) {
        // Refusal invalidates this grant across all cursors. A later grant is independent.
        atomic(() => {
          const current = expected(verify, grant)
          const now = clock()
          if (current.secret && current.expires > now)
            db.prepare(
              'UPDATE watch_consents SET secret=NULL,expires=?,revision=revision+1 WHERE binding=? AND grant_id=?',
            ).run(now, current.binding, grant)
        })
        fail(403, 'O relógio retirou a permissão. Autorize de novo para sincronizar.')
      }
      checked(verify, auth)
      const parsed = batch.safeParse(reply)
      if (!parsed.success) fail(502, sourceError)
      const page = parsed.data
      if (page.more && page.cursor === cursor) fail(502, sourceError)
      const now = clock()
      atomic(() => {
        checked(verify, auth)
        for (const item of page.items) {
          const start = Date.parse(item.started)
          if (!Number.isSafeInteger(start) || start > now || start < now - 365 * day) fail(502, sourceError)
          const id = randomUUID()
          const identity = hash([auth.binding, sourceName, item.external])
          const value = { ...item, started: new Date(start).toISOString(), zone: auth.zone }
          const data = vault.seal(
            Buffer.from(JSON.stringify(value)),
            activityRef(auth.binding, id, identity),
          )
          added += Number(insert.run(id, auth.binding, sourceName, identity, data, now).changes)
        }
        const secret = vault.seal(
          Buffer.from(JSON.stringify({ token, cursor: page.cursor })),
          authRef(auth.binding, grant),
        )
        db.prepare(
          'UPDATE watch_consents SET secret=?,revision=revision+1,last_sync=? WHERE grant_id=?',
        ).run(secret, now, grant)
      })
      if (!page.more) return added
      const current = expected(verify, grant)
      if (current.revision !== auth.revision + 1) fail(409, conflict)
      auth = current
    }
    return fail(502, sourceError)
  }
  async function disconnect(verify: Verify, grant: string) {
    const auth = expected(verify, grant)
    // Local revocation wins immediately, even if a batch or provider is delayed.
    db.prepare('DELETE FROM watch_consents WHERE binding=? AND grant_id=?').run(auth.binding, grant)
    if (source && auth.secret && auth.expires > clock()) {
      try {
        await source.revoke(unseal(auth).token)
      } catch {
        alertRevocation()
        return false
      }
    }
    return true
  }

  function list(user: ReturnType<Verify>) {
    const candidates = new Map<string, WatchActivity['suggestions']>()
    // No token, feedback or exercise details are copied into an association.
    // If the original link is removed or suspended, the candidate disappears.
    const rows = db.prepare(`SELECT g.id,json_extract(g.data,'$.date') day,
      json_extract(g.data,'$.version') version,json_extract(g.data,'$.duration') duration,
      json_extract(g.data,'$.title') title FROM logs g JOIN links l ON l.token=g.token
      AND l.owner=g.owner AND l.student=g.student WHERE g.owner=? AND g.student=?
      AND json_extract(g.data,'$.interrupted') IS NULL
      AND NOT EXISTS (SELECT 1 FROM suspended_versions x WHERE x.version=l.version
        OR x.version=json_extract(g.data,'$.version')) ORDER BY g.rowid DESC`)
    for (const r of rows.iterate(user.owner, user.student)) {
      const key = String(r.day)
      const suggestions = candidates.get(key) ?? []
      suggestions.push({
        id: hash([user.id, r.version, r.id]),
        title: String(r.title || 'Treino'),
        duration: Number(r.duration),
      })
      candidates.set(key, suggestions)
    }
    const dates = new Map<string, Intl.DateTimeFormat>()
    const records = db
      .prepare(
        'SELECT id,identity,content,revision,session,dismissed FROM watch_activities WHERE binding=? AND source=?',
      )
      .all(user.id, sourceName) as unknown as Item[]
    const used = new Set(records.map((item) => item.session))
    return records
      .map((item) => {
        const payload = savedActivity.parse(
          JSON.parse(vault.unseal(item.content, activityRef(user.id, item.id, item.identity)).toString()),
        )
        const date =
          dates.get(payload.zone) ??
          new Intl.DateTimeFormat('sv-SE', {
            timeZone: payload.zone,
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
          })
        dates.set(payload.zone, date)
        const localDate = date.format(new Date(payload.started))
        const suggestions = (candidates.get(localDate) ?? []).filter(
          (s) => s.id === item.session || !used.has(s.id),
        )
        const confirmed = suggestions.find((s) => s.id === item.session)
        const view: WatchActivity = {
          id: item.id,
          revision: item.revision,
          started: payload.started,
          zone: payload.zone,
          localDate,
          duration: payload.duration,
          kind: payload.kind,
          suggestions,
          session: confirmed?.id ?? null,
          dismissed: !!item.dismissed,
        }
        return { view, external: payload.external }
      })
      .sort((a, b) => b.view.started.localeCompare(a.view.started))
  }
  function review(verify: Verify, raw: unknown) {
    const input = choice.parse(raw)
    atomic(() => {
      const user = verify()
      expected(verify, input.grant)
      const view = list(user).find((a) => a.view.id === input.activity)?.view
      if (!view) fail(404, 'Atividade não encontrada.')
      if (view.revision !== input.revision) fail(409, conflict)
      const session = input.session === 'skip' ? null : input.session
      if (session) {
        if (
          db
            .prepare('SELECT 1 FROM watch_activities WHERE binding=? AND source=? AND session=? AND id<>?')
            .get(user.id, sourceName, session, view.id)
        )
          fail(409, 'Esse treino já foi associado a outra atividade.')
        if (!view.suggestions.some((s) => s.id === session)) fail(409, conflict)
      }
      db.prepare(
        'UPDATE watch_activities SET session=?,dismissed=?,revision=revision+1 WHERE id=? AND binding=? AND revision=?',
      ).run(session, Number(input.session === 'skip'), view.id, user.id, view.revision)
    })
  }
  function view(verify: Verify): WatchPage {
    const user = verify()
    const auth = read(user.id)
    if (!auth) return { binding: user.id, enabled: !!source, grant: null, activities: [] }
    return {
      binding: user.id,
      enabled: !!source,
      grant: {
        id: auth.grant_id,
        authorized: auth.approved,
        expires: auth.expires,
        zone: auth.zone,
        lastSync: auth.last_sync,
        lost: !auth.secret || auth.expires <= clock(),
      },
      activities: list(user).map((r) => r.view),
    }
  }
  function download(verify: Verify) {
    const user = verify()
    const auth = read(user.id) ?? fail(404, 'Sem dados para exportação.')
    return {
      source: sourceName,
      zone: auth.zone,
      authorized: auth.approved,
      expires: auth.expires,
      lastSync: auth.last_sync,
      activities: list(user).map(({ view, external }) => ({
        external,
        started: view.started,
        zone: view.zone,
        duration: view.duration,
        kind: view.kind,
        localDate: view.localDate,
        dismissed: view.dismissed,
        association: view.suggestions.find((s) => s.id === view.session)?.title ?? null,
      })),
    }
  }
  return { purge, view, download, review, authorize, sync, disconnect }
}
export function wearables(
  app: Express,
  db: DatabaseSync,
  portal: ReturnType<typeof studentPortal>,
  vault: Vault,
  fail: Failure,
) {
  const store = watchStore(db, vault, watchSimulator(), fail)
  store.purge()
  setInterval(store.purge, day).unref()
  const path = '/api/portal/wearables/:binding'
  function access(req: Request) {
    const binding = z.uuid().parse(req.params.binding)
    const check = () => portal.requireSession(req, binding)
    check()
    store.purge()
    return check
  }
  app.get(path, (req, res) => res.json(store.view(access(req))))
  app.post(path + '/authorize', async (req, res) => {
    const verify = access(req)
    await store.authorize(verify, req.body)
    res.json(store.view(verify))
  })
  app.post(path + '/sync', async (req, res) => {
    const verify = access(req)
    const { grant } = grantInput.parse(req.body)
    const added = await store.sync(verify, grant)
    res.json({ ...store.view(verify), added })
  })
  app.post(path + '/review', (req, res) => {
    const verify = access(req)
    store.review(verify, req.body)
    res.json(store.view(verify))
  })
  app.post(path + '/disconnect', async (req, res) => {
    const verify = access(req)
    const { grant } = grantInput.parse(req.body)
    const revoked = await store.disconnect(verify, grant)
    res.json({ ...store.view(verify), revoked })
  })
  app.get(path + '/export', (req, res) => {
    res.attachment('personal-max-relogio.json').json(store.download(access(req)))
  })
}
