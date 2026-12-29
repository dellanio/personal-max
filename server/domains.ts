import { randomBytes, randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import type { Router, Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import { edgeProvider, type DomainProvider } from './domainProvider.ts'
import type { DomainSettings, Registration, DomainState } from '../src/domains.ts'

type Failure = (code: number, message: string) => never
type Settings = { origin: string; target: string; provider: DomainProvider; now: () => number }
type Row = Registration & { owner: string; revision: number; activated: number; target: string }
const day = 86400000
const grace = 60 * 60000
const stale = 'A configuração mudou. Atualize e confira o domínio.'
const hostFormat = /^(?=.{5,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/
const token = /^[\w-]{32}$/
const view = ({
  id,
  host,
  status,
  challenge,
  expires,
  checked,
  validUntil,
  reason,
}: Row): Registration => ({ id, host, status, challenge, expires, checked, validUntil, reason })
const registered = "status <> 'revoked'"

export function domainRegistry(
  db: DatabaseSync,
  { origin, target, now, provider }: Settings,
  fail: Failure,
) {
  const primary = origin ? new URL(origin).hostname : ''
  if (
    target &&
    (!primary ||
      !hostFormat.test(target) ||
      !origin.startsWith('https://') ||
      new URL(origin).origin !== origin)
  )
    throw Error('Defina PUBLIC_ORIGIN em HTTPS e CUSTOM_DOMAIN_TARGET com o nome DNS da borda.')
  db.exec(`CREATE TABLE IF NOT EXISTS delivery_domains(
 id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
 host TEXT NOT NULL,target TEXT NOT NULL,challenge TEXT NOT NULL,status TEXT NOT NULL,
 expires INTEGER NOT NULL,checked INTEGER NOT NULL DEFAULT 0,validUntil INTEGER NOT NULL DEFAULT 0,
 activated INTEGER NOT NULL DEFAULT 0,revision INTEGER NOT NULL DEFAULT 1,reason TEXT NOT NULL DEFAULT '');
 CREATE UNIQUE INDEX IF NOT EXISTS delivery_host ON delivery_domains(host) WHERE ${registered};
 CREATE UNIQUE INDEX IF NOT EXISTS delivery_owner ON delivery_domains(owner) WHERE ${registered};
 CREATE TABLE IF NOT EXISTS delivery_aliases(
 alias TEXT PRIMARY KEY, domain TEXT NOT NULL REFERENCES delivery_domains(id) ON DELETE CASCADE,token TEXT NOT NULL,UNIQUE(domain,token));
 CREATE INDEX IF NOT EXISTS aliases_by_token ON delivery_aliases(token);
 CREATE TRIGGER IF NOT EXISTS discard_domain_aliases AFTER UPDATE OF status ON delivery_domains WHEN NEW.status<>'active' BEGIN
   DELETE FROM delivery_aliases WHERE domain=NEW.id;
 END;
 CREATE TRIGGER IF NOT EXISTS discard_link_aliases AFTER DELETE ON links BEGIN
   DELETE FROM delivery_aliases WHERE token=OLD.token;
 END;`)
  // If SQLite refuses a safety transition, fail closed in this process.
  // On restart every active registration needs a fresh check before delivery.
  const waiting = new Set(
    db
      .prepare("SELECT id FROM delivery_domains WHERE status='active'")
      .all()
      .map((row) => String(row.id)),
  )
  const failed = new Set<string>()
  const blocked = (id: string) => waiting.has(id) || failed.has(id)
  function purge(account: string | null = null) {
    const time = now()
    db.prepare(
      `UPDATE delivery_domains SET status='suspended',reason='Verifique o DNS e o certificado novamente.',revision=revision+1
  WHERE status='active' AND (target<>? OR validUntil<=? OR checked<=?) AND (? IS NULL OR owner=?)`,
    ).run(target, time, time - grace, account, account)
    db.prepare(
      `UPDATE delivery_domains SET status='revoked',challenge='',reason='',checked=?,revision=revision+1
  WHERE ${registered} AND ((activated=0 AND expires<=?) OR (status='suspended' AND activated>0 AND checked<=?)) AND (? IS NULL OR owner=?)`,
    ).run(time, time, time - 7 * day, account, account)
    if (account === null)
      db.prepare("DELETE FROM delivery_domains WHERE status='revoked' AND checked<?").run(time - 30 * day)
  }
  const get = (owner: string) =>
    db.prepare('SELECT * FROM delivery_domains WHERE owner=? AND ' + registered).get(owner) as
      Row | undefined
  function current(owner: string) {
    purge(owner)
    const d = get(owner)
    if (d && blocked(d.id))
      return {
        ...view(d),
        status: 'suspended' as const,
        reason: 'Confirme o DNS e o certificado antes de usar os atalhos.',
      }
    return d ? view(d) : null
  }
  function register(owner: string, value: string) {
    const host = value.trim().toLowerCase()
    if (
      !target ||
      !hostFormat.test(host) ||
      ('_personal-max.' + host).length > 253 ||
      host.split('.').length < 3 ||
      host === primary ||
      host.endsWith('.' + primary) ||
      primary.endsWith('.' + host) ||
      host === target ||
      /\.(?:localhost|internal|local|invalid)$/.test(host)
    )
      fail(400, 'Informe um subdomínio exclusivo, sem https, caminho ou porta.')
    purge()
    const saved = db
      .prepare(
        `INSERT OR IGNORE INTO delivery_domains(id,owner,host,target,challenge,status,expires)
    VALUES (?,?,?,?,?,'pending',?)`,
      )
      .run(
        randomUUID(),
        owner,
        host,
        target,
        'personal-max=' + randomBytes(24).toString('base64url'),
        now() + day,
      )
    if (!saved.changes) fail(409, 'Já existe uma solicitação para esse domínio ou essa conta.')
    return view(get(owner)!)
  }
  function revoke(owner: string, id: string) {
    const row = db
      .prepare(
        `UPDATE delivery_domains SET status='revoked',checked=?,challenge='',reason='',revision=revision+1
   WHERE owner=? AND id=? AND ${registered} RETURNING *`,
      )
      .get(now(), owner, id) as Row | undefined
    return view(row ?? fail(404, 'Domínio indisponível.'))
  }
  async function verify(owner: string, id: string, authorize?: () => void) {
    purge(owner)
    const domain = get(owner)
    if (!domain || domain.id !== id) {
      if (
        db
          .prepare(
            "SELECT 1 FROM delivery_domains WHERE owner=? AND id=? AND status='revoked' AND expires<=?",
          )
          .get(owner, id, now())
      )
        fail(410, 'Desafio expirado. Faça uma nova solicitação.')
      fail(404, 'Domínio indisponível.')
    }
    const { host, challenge, revision, activated } = domain
    function check() {
      if (!activated && domain!.expires <= now()) fail(410, 'Desafio expirado. Faça uma nova solicitação.')
      const snapshot = get(owner)
      if (snapshot?.id !== id || snapshot.revision !== revision) fail(409, stale)
    }
    authorize?.()
    check()
    let status: DomainState = activated ? 'suspended' : 'pending'
    let reason = 'O TXT ainda não confere. Verifique o nome e o valor do registro.'
    let validUntil = 0
    try {
      const records = await provider.txt('_personal-max.' + host)
      if (records.includes(challenge)) {
        status = activated ? 'suspended' : 'verified'
        reason = 'O CNAME ainda não aponta para o destino indicado.'
        const destination = await provider.destination(host)
        if (destination === target) {
          reason = 'Certificado TLS ausente, inválido ou vencido. Confirme a emissão no proxy.'
          validUntil = await provider.certificate(host, target)
          if (Number.isSafeInteger(validUntil) && validUntil > now()) {
            status = 'active'
            reason = ''
          } else validUntil = 0
        }
      }
    } catch {
      // The failed step has already selected the actionable state and message.
    }
    const instant = now()
    try {
      purge(owner)
      // Losing control of an active host is a safety transition. Recheck
      // the same registration and revision, then suspend even after logout.
      const suspend = domain.status === 'active' && status === 'suspended'
      if (!suspend) authorize?.()
      check()
      if (failed.has(id)) db.prepare('DELETE FROM delivery_aliases WHERE domain=?').run(id)
      const row = db
        .prepare(
          `UPDATE delivery_domains SET status=?,checked=?,target=?,validUntil=?,reason=?,
    activated=?,revision=revision+1 WHERE id=? AND owner=? AND revision=? AND ${registered} RETURNING *`,
        )
        .get(
          status,
          instant,
          target,
          validUntil,
          reason,
          activated || (status === 'active' ? instant : 0),
          id,
          owner,
          revision,
        ) as Row | undefined
      const saved = view(row ?? fail(409, stale))
      waiting.delete(id)
      failed.delete(id)
      if (suspend) authorize?.()
      return saved
    } catch (error) {
      if (unexpected(error)) failed.add(id)
      throw error
    }
  }
  function unexpected(error: unknown) {
    return !(
      error instanceof Error &&
      'status' in error &&
      [401, 403, 404, 409, 410].includes(Number(error.status))
    )
  }
  async function monitor() {
    if (!target) return purge()
    let failure: unknown
    try {
      purge()
    } catch (error) {
      failure = error
    }
    for (const row of db
      .prepare("SELECT id,owner FROM delivery_domains WHERE status='active' ORDER BY checked")
      .all()) {
      try {
        await verify(String(row.owner), String(row.id))
      } catch (error) {
        if (unexpected(error)) {
          failed.add(String(row.id))
          failure ??= error
        }
      }
    }
    if (failure) throw failure
  }
  // A restriction suspends this version even if the official token still
  // exists for an interrupted session or a later compatible publication.
  const deliverable = 'NOT EXISTS (SELECT 1 FROM suspended_versions s WHERE s.version=l.version)'
  function alias(owner: string, key: string) {
    const d = current(owner)
    if (!d || d.status !== 'active') fail(409, 'Ative o domínio antes de criar o endereço.')
    if (
      !token.test(key) ||
      !db.prepare('SELECT 1 FROM links l WHERE l.owner=? AND l.token=? AND ' + deliverable).get(owner, key)
    )
      fail(404, 'Ficha indisponível.')
    db.prepare('INSERT OR IGNORE INTO delivery_aliases(alias,domain,token) VALUES (?,?,?)').run(
      randomBytes(24).toString('base64url'),
      d.id,
      key,
    )
    const id = db.prepare('SELECT alias FROM delivery_aliases WHERE domain=? AND token=?').get(d.id, key)!
    return 'https://' + d.host + '/t/' + id.alias
  }
  const active = db.prepare(
    `SELECT owner,id FROM delivery_domains WHERE host=? AND target=? AND status='active' AND checked>? AND validUntil>?`,
  )
  const find = (host: string) => {
    const row = target ? active.get(host, target, now() - grace, now()) : undefined
    return row && !blocked(String(row.id)) ? row : undefined
  }
  function resolve(host: string, path: string) {
    const d = find(host)
    const key = /^\/t\/([\w-]{32})$/.exec(path)?.[1]
    if (!d || !key) return null
    const link = db
      .prepare(
        `SELECT l.token FROM delivery_aliases a JOIN links l ON a.token=l.token
  WHERE a.alias=? AND a.domain=? AND l.owner=? AND ${deliverable}`,
      )
      .get(key, d.id, d.owner)
    return link ? origin + '/t/' + link.token : null
  }
  return { current, register, revoke, verify, alias, resolve, monitor, purge, find }
}

export function domains(
  app: Router,
  db: DatabaseSync,
  requireOwner: (req: Request) => { id: string; email?: string },
  fail: Failure,
  limit: (key: string) => void,
) {
  const origin = process.env.PUBLIC_ORIGIN || ''
  const target = process.env.CUSTOM_DOMAIN_TARGET?.trim().toLowerCase() || ''
  const registry = domainRegistry(db, { origin, target, provider: edgeProvider(), now: Date.now }, fail)
  const official = origin ? new URL(origin).host : ''
  registry.purge()
  let running = false
  const review = async () => {
    if (running) return
    running = true
    try {
      await registry.monitor()
    } finally {
      running = false
    }
  }
  const recheck = () => void review().catch(() => console.error('Falha na revisão de domínios.'))
  if (target) recheck()
  setInterval(recheck, 10 * 60000).unref()
  const route = '/api/domains/:workspace'
  const authorize = (req: Request) => {
    const actor = requireOwner(req)
    if (actor.id !== req.params.workspace || !actor.email) fail(403, 'Entre como titular da conta.')
    return actor.id
  }
  const check = z.strictObject({ id: z.uuid() })
  function requireTarget() {
    if (!target) fail(503, 'O domínio próprio está indisponível nesta instalação.')
  }
  app.get(route, (req, res) => {
    const actor = requireOwner(req)
    if (actor.id !== req.params.workspace) fail(403, 'Entre na conta correspondente.')
    res.json({
      enabled: !!target && !!actor.email,
      target: actor.email ? target : '',
      domain: actor.email ? registry.current(actor.id) : null,
    } satisfies DomainSettings)
  })
  app.post(route, (req, res) => {
    const owner = authorize(req)
    requireTarget()
    limit('register-domain:' + owner)
    const { host } = z.strictObject({ host: z.string().max(253) }).parse(req.body)
    res.json(registry.register(owner, host))
  })
  app.post(route + '/verify', async (req, res) => {
    const owner = authorize(req)
    requireTarget()
    limit('verify-domain:' + owner)
    const { id } = check.parse(req.body)
    res.json(await registry.verify(owner, id, () => authorize(req)))
  })
  app.post(route + '/revoke', (req, res) => {
    res.json(registry.revoke(authorize(req), check.parse(req.body).id))
  })
  app.post(route + '/alias', (req, res) => {
    const owner = authorize(req)
    requireTarget()
    const body = z.strictObject({ token: z.string().regex(token) }).parse(req.body)
    res.json({ url: registry.alias(owner, body.token) })
  })
  // A short URL can only take the user to the original delivery page. Keep
  // authentication cookies, durable storage and the worker on the official origin.
  return (req: Request, res: Response, next: NextFunction) => {
    if (!official) return next()
    const name = req.headers.host?.toLowerCase() || ''
    res.vary('Host')
    if (name === official || name === official + ':443') return next()
    const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(name)
    if (
      local &&
      ((!target && ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress || '')) ||
        (req.method === 'GET' && req.originalUrl === '/api/health'))
    )
      return next()
    res.set({
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    })
    const host = name.replace(/:443$/, '')
    if (!registry.find(host)) return res.sendStatus(421)
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.sendStatus(404)
    const url = registry.resolve(host, req.originalUrl)
    if (!url) return res.sendStatus(404)
    res.status(302).set('Location', url).end()
  }
}
