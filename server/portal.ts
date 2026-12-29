import { upcoming } from './calendar.ts'
import type { Express, Request, Response } from 'express'
import type { DatabaseSync } from 'node:sqlite'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { isIP } from 'node:net'
import { z } from 'zod'
import type { RecordLog, Workspace, Sheet } from '../src/model.ts'
import type { Access, PortalPage } from '../src/portalModel.ts'
import { account } from './schema.ts'
import type { mailService } from './mail.ts'

type Failure = (status: number, message: string) => never
type Services = {
  nutritionAvailable: (binding: string) => boolean
  requireOwner: (req: Request) => { id: string; email: string; data: string }
  mail: ReturnType<typeof mailService>
  fail: Failure
  limit: (key: string) => void
  production: boolean
}
type Binding = {
  id: string
  owner: string
  student: string
  email: string
  expires: number
  verified: string | null
}
const digest = (value: string) => createHash('sha256').update(value).digest('hex')
const day = 86400000
const email = account.shape.email
const recipient = z.strictObject({
  email,
  invite: z
    .string()
    .regex(/^[\w-]{43}$/)
    .optional(),
  binding: z.uuid().optional(),
})
const previous = z.uuid().nullable()
const confirmation = recipient.extend({ code: z.string().regex(/^\d{8}$/) })
const cookie = 'pm_portal'
const cookiePath = '/api/portal'
const invalid = 'Sua sessão do portal terminou. Confirme seu e-mail para entrar novamente.'
const expired =
  'Convite expirado, inválido ou já usado. Se já confirmou seu e-mail, entre novamente. Caso contrário, peça um novo convite ao personal.'
const disabled = 'O envio de códigos por e-mail está indisponível. Fale com seu personal.'

// Each new invitation creates an independent, random binding version. Its deletion
// revokes every session and dependent authorisation without touching /t/ links.
export function studentPortal(app: Express, db: DatabaseSync, services: Services) {
  const { requireOwner, mail, limit, production } = services
  const fail: Failure = services.fail
  const proxy = process.env.PORTAL_PROXY_IP
  if (proxy && !isIP(proxy)) throw Error('Configure PORTAL_PROXY_IP com o IP do proxy imediato.')
  db.exec(`
  CREATE TABLE IF NOT EXISTS portal_access(
    id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
    student TEXT NOT NULL,email TEXT NOT NULL,created TEXT NOT NULL,verified TEXT,
    invitation TEXT UNIQUE,expires INTEGER NOT NULL,UNIQUE(owner,student)
  );
  CREATE INDEX IF NOT EXISTS portal_email ON portal_access(email);
  CREATE TABLE IF NOT EXISTS portal_sessions(
    digest TEXT PRIMARY KEY,binding TEXT NOT NULL REFERENCES portal_access(id) ON DELETE CASCADE,
    expires INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS portal_binding ON portal_sessions(binding);`)
  const purge = () => {
    const now = Date.now()
    db.prepare('DELETE FROM portal_sessions WHERE expires<=?').run(now)
    db.prepare('DELETE FROM portal_access WHERE verified IS NULL AND expires<=?').run(now - 7 * day)
  }
  purge()
  setInterval(purge, day).unref()
  const current = db.prepare(
    'SELECT id,owner,student,email,verified,expires FROM portal_access WHERE owner=? AND student=?',
  )
  function remove(owner: string, student: string) {
    const existing = current.get(owner, student)
    if (existing) {
      db.prepare('DELETE FROM portal_access WHERE id=?').run(existing.id)
      mail.cancelPortal(String(existing.id))
    }
  }
  function manager(req: Request) {
    const owner = requireOwner(req)
    if (!owner.email) fail(403, 'Cadastre sua conta para convidar alunos.')
    const student = String(req.params.student)
    if (
      req.params.workspace !== owner.id ||
      !(JSON.parse(owner.data) as Workspace).students.some((s) => s.id === student)
    )
      fail(404, 'Aluno indisponível nesta conta.')
    purge()
    return { owner: owner.id, student, access: current.get(owner.id, student) as Binding | undefined }
  }
  function view(a: Binding): Access {
    return {
      id: a.id,
      email: a.email,
      expires: a.expires,
      status: a.verified ? 'active' : a.expires <= Date.now() ? 'expired' : 'pending',
    }
  }
  const route = '/api/student-access/:workspace/:student'
  app.get(route, (req, res) => {
    const { access } = manager(req)
    res.json(access ? view(access) : null)
  })
  const stale = 'O acesso mudou em outra aba. Reabra o portal do aluno.'
  app.post(route, (req, res) => {
    const { owner, student, access } = manager(req)
    if (!mail.enabled) fail(503, disabled)
    const body = z.strictObject({ email, previous }).parse(req.body)
    if ((access?.id ?? null) !== body.previous) fail(409, stale)
    limit('portal-invite:' + owner)
    const invite = randomBytes(32).toString('base64url')
    const binding: Binding = {
      id: randomUUID(),
      owner,
      student,
      email: body.email,
      verified: null,
      expires: Date.now() + day,
    }
    db.exec('BEGIN IMMEDIATE')
    try {
      remove(owner, student)
      db.prepare(
        'INSERT INTO portal_access (id,owner,student,email,created,invitation,expires) VALUES(?,?,?,?,?,?,?)',
      ).run(
        binding.id,
        owner,
        student,
        binding.email,
        new Date().toISOString(),
        digest(invite),
        binding.expires,
      )
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
    res.json({ ...view(binding), invite })
  })
  app.delete(route, (req, res) => {
    const { owner, student, access } = manager(req)
    const body = z.strictObject({ previous: z.uuid() }).parse(req.body)
    if (access?.id !== body.previous) fail(409, stale)
    remove(owner, student)
    res.json({ revoked: true })
  })

  const identify = (input: z.infer<typeof recipient>) => {
    if (input.invite) {
      if (input.binding) fail(400, expired)
      const row = db
        .prepare(
          'SELECT id FROM portal_access WHERE invitation=? AND email=? AND expires>? AND verified IS NULL',
        )
        .get(digest(input.invite), input.email, Date.now())
      if (!row) fail(410, expired)
      return String(row.id)
    }
    // A shared e-mail must never silently select a different trainer's account.
    const chosen = input.binding ?? null
    const matches = db
      .prepare(
        'SELECT id FROM portal_access WHERE verified IS NOT NULL AND email=? AND (? IS NULL OR id=?) LIMIT 2',
      )
      .all(input.email, chosen, chosen)
    return matches.length === 1 ? String(matches[0].id) : null
  }
  app.post('/api/portal/code', (req, res) => {
    if (!mail.enabled) fail(503, disabled)
    const input = recipient.parse(req.body)
    // Only this peer is configured to overwrite X-Real-IP with the client address.
    let ip = req.socket.remoteAddress
    if (proxy && ip === proxy) {
      ip = req.get('X-Real-IP')
      if (!ip || !isIP(ip)) fail(503, 'O proxy do portal não informou o IP do cliente.')
    }
    limit('portal-request:' + input.email)
    limit('portal-ip:' + ip)
    const binding = identify(input)
    // Pin recovery to the validated invitation. Email alone never reveals a match.
    res.json(input.invite ? { ok: true, id: binding } : { ok: true })
    if (binding)
      void mail.sendPortal(binding, input.email).catch(() => {
        console.warn('PersonalMax: falha na solicitação do código do portal.')
      })
  })
  const sid = (req: Request) =>
    digest(req.headers.cookie?.match(/(?:^|;\s*)pm_portal=([\w-]{43})(?:;|$)/)?.[1] || '')
  function close(req: Request) {
    db.prepare('DELETE FROM portal_sessions WHERE digest=? OR expires<=?').run(sid(req), Date.now())
  }
  app.post('/api/portal/confirm', (req, res) => {
    if (!mail.enabled) fail(503, disabled)
    const input = confirmation.parse(req.body)
    limit('portal-confirm:' + input.email)
    const binding =
      identify(input) ?? fail(400, 'Código inválido ou vencido. Solicite outro se necessário.')
    mail.confirmPortal(binding, input.code)
    const session = randomBytes(32).toString('base64url'),
      maxAge = 7 * day
    db.exec('BEGIN IMMEDIATE')
    try {
      if (input.invite) {
        const result = db
          .prepare(
            'UPDATE portal_access SET invitation=NULL,verified=? WHERE id=? AND invitation=? AND expires>? AND verified IS NULL',
          )
          .run(new Date().toISOString(), binding, digest(input.invite), Date.now())
        if (!result.changes) fail(410, expired)
      }
      close(req)
      db.prepare('INSERT INTO portal_sessions(digest,binding,expires) VALUES(?,?,?)').run(
        digest(session),
        binding,
        Date.now() + maxAge,
      )
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
    res.cookie(cookie, session, {
      path: cookiePath,
      httpOnly: true,
      secure: production || req.secure || req.headers['x-forwarded-proto'] === 'https',
      sameSite: 'strict',
      maxAge,
    })
    res.json({ id: binding })
  })
  function requireSession(req: Request, expected?: string) {
    const row = db
      .prepare(
        `SELECT a.id,a.owner,a.student,a.email,a.expires,a.verified
    FROM portal_sessions s JOIN portal_access a ON s.binding=a.id
    WHERE s.digest=? AND s.expires>? AND a.verified IS NOT NULL`,
      )
      .get(sid(req), Date.now()) as Binding | undefined
    if (!row || (expected !== undefined && expected !== row.id)) fail(401, invalid)
    return row
  }
  app.post('/api/portal/logout', (req, res) => {
    const { binding } = z.strictObject({ binding: z.uuid() }).parse(req.body)
    requireSession(req, binding)
    close(req)
    res.clearCookie(cookie, { path: cookiePath }).json({ ok: true })
  })
  app.get('/api/portal/home', (req, res: Response<PortalPage>) => {
    const expected = z.uuid().optional().parse(req.query.binding)
    const { id, owner, student } = requireSession(req, expected)
    const data: Workspace = JSON.parse(
      String(db.prepare('SELECT data FROM owners WHERE id=?').get(owner)?.data),
    )
    const pupil = data.students.find((s) => s.id === student) ?? fail(401, invalid)
    const links = db
      .prepare(
        `SELECT l.token,l.version,e.sheet FROM links l JOIN events e
    ON l.version=e.version AND l.token=e.token AND l.owner=e.owner AND l.student=e.student
    WHERE l.owner=? AND l.student=? AND NOT EXISTS (SELECT 1 FROM suspended_versions s WHERE s.version=l.version) ORDER BY l.version DESC`,
      )
      .all(owner, student)
      .map((link) => {
        const sheet: Sheet = JSON.parse(String(link.sheet))
        return {
          title: sheet.block.title,
          label: sheet.label,
          week: sheet.week,
          token: String(link.token),
          version: Number(link.version),
          count: sheet.block.rows.length,
        }
      })
    links.sort((a, b) => a.week - b.week || a.label.localeCompare(b.label, 'pt-BR', { numeric: true }))
    const logs = db
      .prepare(
        `SELECT g.data FROM logs g JOIN links l
     ON g.owner=l.owner AND g.student=l.student AND g.token=l.token
     WHERE g.owner=? AND g.student=? AND NOT EXISTS (SELECT 1 FROM suspended_versions s WHERE s.version=l.version) AND json_extract(g.data,'$.interrupted') IS NULL
     ORDER BY g.rowid DESC`,
      )
      .all(owner, student)
      .map((row) => {
        const { id, date, version, duration, manual, title, label, names, exercises, prescribed, sets } =
          JSON.parse(String(row.data)) as RecordLog
        return {
          id,
          date,
          version,
          duration,
          manual,
          title,
          label,
          names,
          exercises,
          prescribed,
          student: '',
          sets: sets.map(({ row, set, load, reps, actualReps, alternative, technique, round, stage }) => ({
            row,
            set,
            load,
            reps,
            actualReps,
            alternative,
            technique,
            round,
            stage,
          })),
        }
      })
    res.json({
      id,
      watchAvailable:
        process.env.WEARABLES_SIMULATOR === '1' ||
        !!db.prepare('SELECT 1 FROM watch_consents WHERE binding=?').get(id),
      nutrition: services.nutritionAvailable(id) ? true : undefined,
      student: pupil.name,
      trainer: data.trainer.name,
      goal: pupil.weeklyGoal,
      ...upcoming(db, owner, student),
      links,
      logs,
      days: new Set(logs.map((l) => l.date)).size,
    })
  })
  return { remove, requireSession, sid }
}
