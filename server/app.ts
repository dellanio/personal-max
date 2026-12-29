import { executor } from '../src/techniques.ts'
import { sessionSteps, storeSession, readSession, indexLegacySessions } from './logs.ts'
import express, { type Request, type Response, type NextFunction } from 'express'
import multer from 'multer'
import { DatabaseSync } from 'node:sqlite'
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'
import { resolve, sep } from 'node:path'
import { mkdirSync, unlinkSync, readFileSync, rmSync } from 'node:fs'
import { ZodError } from 'zod'
import { archived, catalog } from '../src/catalog.ts'
import { applyMediaChanges, mediaChanges } from '../src/libraryChanges.ts'
import { checkProductionData, protectLibrary } from './libraryHistory.ts'
import { snapshot, id, rowExercises, validRow, type Workspace, type Sheet, type Log } from '../src/model.ts'
import { seed } from './seed.ts'
import { restrictions } from './restrictions.ts'
import { openVault } from './vault.ts'
import { progressPhotos } from './progressPhotos.ts'
import type { Photos, Pose } from '../src/photos.ts'
import { calendar } from './calendar.ts'
import { studios } from './studios.ts'
import { domains } from './domains.ts'
import { apiMetrics, operationalMetrics } from './operationalMetrics.ts'
import { pilot } from './pilot.ts'
import { billing } from './billing.ts'
import { privacy } from './privacy.ts'
import { mediaStore } from './media.ts'
import { wearables } from './wearables.ts'
import { studentPortal } from './portal.ts'
import { reminders } from './reminders.ts'
import { nutrition } from './nutrition.ts'
import { mailService } from './mail.ts'
import * as schema from './schema.ts'

process.umask(0o077)
const app = express()
app.enable('case sensitive routing')
const production = process.env.NODE_ENV === 'production'
const host = process.env.PM_BIND_HOST ?? '0.0.0.0'
if (host !== '127.0.0.1' && host !== '0.0.0.0')
  throw Error('Configure PM_BIND_HOST com 127.0.0.1 ou 0.0.0.0.')
const origin = process.env.PUBLIC_ORIGIN
if (production && (!origin || !origin.startsWith('https://') || new URL(origin).origin !== origin))
  throw Error('Configure PUBLIC_ORIGIN com a origem HTTPS, sem caminho ou barra final.')
const dir = resolve(process.env.DATA_DIR || 'data')
if ([resolve('public'), resolve('dist')].some((root) => dir === root || dir.startsWith(root + sep)))
  throw Error('Mantenha DATA_DIR fora das pastas públicas.')
mkdirSync(dir + '/uploads', { recursive: true })
const db = new DatabaseSync(dir + '/personal.sqlite')
db.exec(`
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS owners(id TEXT PRIMARY KEY,email TEXT UNIQUE,hash TEXT,salt TEXT,revision INTEGER DEFAULT 1,data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS recovery(owner TEXT PRIMARY KEY REFERENCES owners(id),digest TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(sid TEXT PRIMARY KEY,owner TEXT REFERENCES owners(id),expires INTEGER);
CREATE TABLE IF NOT EXISTS links(owner TEXT,student TEXT,block TEXT,token TEXT UNIQUE,version INTEGER,created TEXT,PRIMARY KEY(owner,student,block));
CREATE TABLE IF NOT EXISTS events(version INTEGER PRIMARY KEY AUTOINCREMENT,owner TEXT,student TEXT,block TEXT,token TEXT,created TEXT,kind TEXT,title TEXT,label TEXT,sheet TEXT);
CREATE TABLE IF NOT EXISTS logs(id TEXT,owner TEXT,student TEXT,token TEXT,data TEXT,PRIMARY KEY(token,id));
CREATE TABLE IF NOT EXISTS assessments(
  owner TEXT NOT NULL REFERENCES owners(id),student TEXT NOT NULL,id TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,data TEXT NOT NULL,PRIMARY KEY(owner,student,id)
);
CREATE INDEX IF NOT EXISTS events_idx ON events(owner,student,block);
CREATE INDEX IF NOT EXISTS logs_idx ON logs(owner,student);
`)
const libraryWithHistory = [...catalog, ...archived]
const mediaUpdates = mediaChanges(libraryWithHistory)
if (production) {
  checkProductionData(db)
  protectLibrary(db, libraryWithHistory)
}
const vault = openVault(db, dir, process.env.ASSESSMENT_KEY_FILE)
const media = mediaStore(db, dir)
const token = () => randomBytes(24).toString('base64url')
const hashPassword = async (password: string, salt: string) =>
  (await promisify(scrypt)(password, salt, 64)) as Buffer
class Problem extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}
function fail(status: number, message: string): never {
  throw new Problem(status, message)
}
function owner(req: Request) {
  const sid = req.headers.cookie?.match(/(?:^|;\s*)pm_session=([\w-]+)/)?.[1] || ''
  const o = db
    .prepare(
      'SELECT owners.*,sid FROM owners JOIN sessions ON sessions.owner=owners.id WHERE sid=? AND expires>?',
    )
    .get(sid, Date.now()) as
    { id: string; sid: string; revision: number; data: string; email: string } | undefined
  return o
}
const requireOwner = (req: Request) => owner(req) ?? fail(401, 'Sessão expirada. Entre novamente.')
function createOwner(name?: string, email?: string, hash?: string, salt?: string) {
  const uid = id()
  db.prepare('INSERT INTO owners(id,email,hash,salt,data) VALUES (?,?,?,?,?)').run(
    uid,
    email ?? null,
    hash ?? null,
    salt ?? null,
    JSON.stringify(seed(!email, name)),
  )
  return uid
}
function startSession(res: Response, uid: string) {
  const sid = token(),
    maxAge = 30 * 86400000
  db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now())
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(sid, uid, Date.now() + maxAge)
  res.cookie('pm_session', sid, {
    httpOnly: true,
    sameSite: 'lax',
    secure: production || res.req.secure || res.req.headers['x-forwarded-proto'] === 'https',
    maxAge,
  })
}
const commerce = billing(db, requireOwner, fail)
app.disable('x-powered-by')
const domainApi = express.Router({ caseSensitive: true })
app.use(domains(domainApi, db, requireOwner, fail, rateLimit))
const metrics = operationalMetrics(process.env.OPERATIONAL_METRICS)
if (metrics.enabled) {
  setInterval(metrics.report, 60 * 60 * 1000).unref()
  app.use(apiMetrics(metrics.observe))
}
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy':
      "default-src 'self'; font-src 'self' data:; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
  })
  // Only the isolated OCR worker needs WebAssembly. It loads the engine and
  // Portuguese model from the same deployment and cannot contact other hosts.
  if (/^\/assets\/ocr\.worker-[\w-]+\.js$/.test(req.path))
    res.set(
      'Content-Security-Policy',
      "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'",
    )
  if (production) {
    res.set('Strict-Transport-Security', 'max-age=31536000')
    if (req.method !== 'GET' && req.headers.origin && req.headers.origin !== origin)
      return res.sendStatus(403)
  }
  if (req.path.startsWith('/api/')) {
    res.set('Cache-Control', 'no-store')
    if (req.method === 'POST' && commerce.eventPath.includes(req.path)) return next()
    if (req.method !== 'GET' && req.headers['x-personal-max'] !== '1') return res.sendStatus(403)
  }
  next()
})
commerce.webhook(app)
app.use(express.json({ limit: '8mb' }))
app.use(domainApi)
indexLegacySessions(db)
app.get('/api/health', (_req, res) => {
  let ok = false
  try {
    ok = !!db.prepare('SELECT 1 FROM vault_meta WHERE id=1').get()
  } catch {
    // An unavailable database and a missing control row both mean the service is not ready.
  }
  res.status(ok ? 200 : 503).json({ ok })
})
app.post('/api/demo', (req, res) => {
  if (!owner(req)) startSession(res, createOwner())
  res.json({})
})
app.post('/api/logout', (req, res) => {
  db.prepare('DELETE FROM sessions WHERE sid=?').run(owner(req)?.sid || '')
  res.clearCookie('pm_session').json({})
})
const attempts = new Map<string, number[]>()
const trial = pilot(app, db, requireOwner, authorize, fail, commerce.membership)
commerce.install(app)
const limits = restrictions(app, db, vault, requireOwner, fail)
const team = studios(app, db, requireOwner, token, fail, (uid) => trial.observe(uid, 'draft'), limits)
function rateLimit(key: string) {
  const cutoff = Date.now() - 60000
  if (attempts.size > 5000) for (const [k, v] of attempts) if (v.at(-1)! < cutoff) attempts.delete(k)
  const recent = (attempts.get(key) || []).filter((t) => t > cutoff)
  if (recent.length >= 10) fail(429, 'Aguarde um minuto e tente novamente.')
  attempts.set(key, [...recent, Date.now()])
}
const digest = (code: string) => createHash('sha256').update(code).digest('hex')
function issueCode(uid: string) {
  const code = 'PM-' + token()
  db.prepare('INSERT OR REPLACE INTO recovery(owner,digest) VALUES(?,?)').run(uid, digest(code))
  return code
}
function reset(uid: string, res: Response, hash?: Buffer, salt?: string) {
  db.exec('BEGIN IMMEDIATE')
  let code
  try {
    if (hash && salt)
      db.prepare('UPDATE owners SET hash=?,salt=? WHERE id=?').run(hash.toString('hex'), salt, uid)
    code = issueCode(uid)
    db.prepare('DELETE FROM sessions WHERE owner=?').run(uid)
    startSession(res, uid)
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
  mail.clear(uid)
  res.json({ code })
}
async function authorize(req: Request, password: string) {
  const user = requireOwner(req)
  if (!user.email) fail(403, 'Entre na sua conta.')
  const key = 'security:' + user.id
  rateLimit(key)
  const old = db.prepare('SELECT hash,salt FROM owners WHERE id=?').get(user.id)!
  if (
    !timingSafeEqual(await hashPassword(password, String(old.salt)), Buffer.from(String(old.hash), 'hex'))
  )
    fail(401, 'Senha atual incorreta.')
  const current = requireOwner(req)
  if (current.id !== user.id) fail(401, 'Sessão expirada.')
  attempts.delete(key)
  return current
}
function forget(user: { id: string; email: string }) {
  for (const prefix of ['', 'recover:', 'reset:', 'mail:']) attempts.delete(prefix + user.email)
  attempts.delete('security:' + user.id)
  attempts.delete('verify:' + user.id)
}
calendar(app, db, requireOwner, fail)
const mail = mailService(app, db, { requireOwner, fail, limit: rateLimit, hashPassword, reset })
const portal = studentPortal(app, db, {
  requireOwner,
  mail,
  fail,
  limit: rateLimit,
  production,
  nutritionAvailable: (binding): boolean => nutritionService.available(binding),
})
const nutritionService = nutrition(app, db, { requireOwner, portal, mail, vault, fail, limit: rateLimit })
reminders(app, db, portal, vault, fail)
wearables(app, db, portal, vault, fail)
privacy(app, db, {
  nutrition: nutritionService,
  limits,
  pilotData: trial.personal,
  requireOwner,
  authorize,
  fail,
  mail,
  vault,
  media,
  forget,
})
app.post('/api/security', async (req, res) => {
  const { current, password } = schema.security.parse(req.body)
  const user = await authorize(req, current)
  const salt = token(),
    hash = password ? await hashPassword(password, salt) : undefined
  if (requireOwner(req).id !== user.id) fail(401, 'Sessão expirada.')
  reset(user.id, res, hash, salt)
})
app.post('/api/recover', async (req, res) => {
  const { email, code, password } = schema.recover.parse(req.body)
  const key = 'recover:' + email
  rateLimit(key)
  const salt = token(),
    hash = await hashPassword(password, salt)
  // Re-check and consume only after all asynchronous work, so the code cannot win twice.
  const found = db
    .prepare('SELECT owner FROM recovery r JOIN owners o ON r.owner=o.id WHERE email=? AND digest=?')
    .get(email, digest(code))
  if (!found) fail(401, 'E-mail ou código de recuperação inválido.')
  attempts.delete(key)
  attempts.delete(email)
  reset(String(found.owner), res, hash, salt)
})
app.post('/api/:method', async (req, res, next) => {
  const method = req.params.method
  if (!['login', 'register'].includes(method)) return next()
  const { email, password, name } = schema.account.parse(req.body)
  rateLimit(email)
  const user = db.prepare('SELECT id,hash,salt FROM owners WHERE email=?').get(email) as
    { id: string; hash: string; salt: string } | undefined
  const salt = user?.salt || token(),
    hash = await hashPassword(password, salt)
  let uid: string
  if (method === 'login') {
    if (
      !user ||
      !timingSafeEqual(hash, Buffer.from(user.hash, 'hex')) ||
      !db.prepare('SELECT 1 FROM owners WHERE id=? AND hash=?').get(user.id, user.hash)
    )
      fail(401, 'E-mail ou senha incorretos.')
    uid = user.id
  } else {
    if (!name) fail(400, 'Informe seu nome.')
    if (user || db.prepare('SELECT id FROM owners WHERE email=?').get(email))
      fail(409, 'Esse e-mail já tem uma conta.')
    db.exec('BEGIN IMMEDIATE')
    try {
      uid = createOwner(name, email, hash.toString('hex'), salt)
      trial.register(uid)
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  attempts.delete(email)
  startSession(res, uid)
  res.json(method === 'register' ? { code: issueCode(uid) } : {})
})
app.get('/api/workspace', (req, res) => {
  const user = owner(req)
  if (!user) {
    res.json(null)
    return
  }
  const links = db
    .prepare(
      `SELECT l.student,l.block,l.token,l.version,l.created,EXISTS(SELECT 1 FROM suspended_versions s WHERE s.version=l.version) AS suspended,json_extract(e.sheet,'$.branding.slug') AS slug
      FROM links l JOIN events e ON e.version=l.version WHERE l.owner=?`,
    )
    .all(user.id)
  const events = db
    .prepare(
      `SELECT student,block,version,created,kind,title,label,
         EXISTS(SELECT 1 FROM suspended_versions s WHERE s.version=e.version) AS suspended
       FROM events e WHERE owner=? ORDER BY version DESC`,
    )
    .all(user.id)
  const logs = db
    .prepare('SELECT data FROM logs WHERE owner=? ORDER BY rowid DESC')
    .all(user.id)
    .map((l) => readSession(String(l.data), user.id, vault))
  const data: Workspace = JSON.parse(user.data)
  res.json({
    incompatible: limits.blocked(user.id, data.custom),
    guide: trial.guide(user.id),
    mailEnabled: mail.enabled,
    nutritionAuthor: nutritionService.profile(user.id) ? true : undefined,
    workspaceId: user.id,
    data,
    revision: user.revision,
    email: user.email || '',
    links: links.map((l) => ({ ...l, suspended: !!l.suspended })),
    events: events.map((e) => ({ ...e, suspended: !!e.suspended })),
    logs: logs.filter((l) => !l.interrupted),
    interruptions: logs.filter((l) => l.interrupted),
  })
})
app.put('/api/workspace', (req, res) => {
  const user = requireOwner(req)
  const { revision, data, workspaceId, studentRemoval } = schema.save.parse(req.body)
  if (workspaceId !== user.id || revision !== user.revision)
    fail(409, 'Dados alterados em outra aba ou pela equipe. Recarregue a página para continuar.')
  if (!media.canUse(user.id, data)) fail(400, 'Mídia indisponível nesta conta. Envie o arquivo novamente.')
  const known = new Set([...libraryWithHistory, ...data.custom].map((e) => e.id))
  if (known.size !== libraryWithHistory.length + data.custom.length)
    fail(400, 'Cada exercício precisa de um identificador único na biblioteca.')
  const blocks = [...data.templates, ...data.students.flatMap((s) => s.weeks.flatMap((w) => w.blocks))]
  if (blocks.some((b) => b.rows.some((r) => rowExercises(r).some((key) => !known.has(key)))))
    fail(400, 'Exercício desconhecido.')
  const existing = db.prepare('SELECT student,block FROM links WHERE owner=?').all(user.id)
  if (
    existing.some(
      (l) =>
        !data.students.some(
          (s) => s.id === l.student && s.weeks.some((w) => w.blocks.some((b) => b.id === l.block)),
        ),
    )
  )
    fail(409, 'Revogue o link publicado antes de excluir.')
  // Purge the student's private records in the same transaction as the roster update.
  const ids = new Set(data.students.map((s) => s.id))
  const previous: Workspace = JSON.parse(user.data)
  const prior = previous.students
  const changedLibrary = JSON.stringify(previous.custom) !== JSON.stringify(data.custom)
  const removed = prior.filter((s) => !ids.has(s.id))
  const previousStudents = new Map(prior.map((s) => [s.id, s.weeks]))
  db.exec('BEGIN IMMEDIATE')
  try {
    commerce.guard(user.id, data, removed, studentRemoval)
    for (const s of removed) {
      db.prepare('DELETE FROM billing_orders WHERE owner=? AND student=?').run(user.id, s.id)
      team.removeStudent(user.id, s.id)
      portal.remove(user.id, s.id)
      db.prepare('DELETE FROM restrictions WHERE owner=? AND student=?').run(user.id, s.id)
      db.prepare('DELETE FROM calendar_events WHERE owner=? AND student=?').run(user.id, s.id)
      db.prepare('DELETE FROM assessments WHERE owner=? AND student=?').run(user.id, s.id)
      db.prepare('DELETE FROM events WHERE owner=? AND student=?').run(user.id, s.id)
      db.prepare('DELETE FROM logs WHERE owner=? AND student=?').run(user.id, s.id)
    }
    if (data.students.some((s) => !previousStudents.has(s.id))) trial.observe(user.id, 'roster')
    if (
      data.students.some(
        (s) =>
          s.weeks.some((w) => w.blocks.some((b) => b.rows.length)) &&
          JSON.stringify(s.weeks) !== JSON.stringify(previousStudents.get(s.id)),
      )
    )
      trial.observe(user.id, 'draft')
    if (removed.length)
      media.releaseStudentPhotos(
        user.id,
        removed.map((s) => s.photo),
        data,
      )
    db.prepare('UPDATE owners SET data=?,revision=revision+1 WHERE id=?').run(JSON.stringify(data), user.id)
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
  if (removed.length) media.clean()
  res.json({
    revision: revision + 1,
    incompatible: changedLibrary ? limits.blocked(user.id, data.custom) : undefined,
  })
})
// Private records never enter the workout workspace, snapshots or offline cache.
const records = '/api/assessments/:workspace/:student'
function studentOwner(req: Request) {
  const user = requireOwner(req)
  if (
    user.id !== req.params.workspace ||
    !(JSON.parse(user.data) as Workspace).students.some((s) => s.id === req.params.student)
  )
    fail(404, 'Aluno indisponível. Recarregue a página.')
  return user.id
}
progressPhotos(app, db, vault, records, studentOwner, fail)
app.get(records, (req, res) => {
  const owner = studentOwner(req),
    student = req.params.student
  const photos = new Map<string, Photos>()
  for (const p of db
    .prepare('SELECT assessment,pose,version,authorized FROM assessment_photos WHERE owner=? AND student=?')
    .all(owner, student)) {
    const aid = String(p.assessment),
      group: Photos = photos.get(aid) || {}
    group[p.pose as Pose] = { version: String(p.version), authorized: String(p.authorized) }
    photos.set(aid, group)
  }
  const rows = db
    .prepare('SELECT id,revision,data FROM assessments WHERE owner=? AND student=? ORDER BY rowid DESC')
    .all(owner, student)
  res.json(
    rows
      .map((row) => {
        const id = String(row.id),
          revision = Number(row.revision)
        return {
          id,
          revision,
          ...vault.unpack(String(row.data), { owner, student, id, revision }),
          photos: photos.get(id),
        }
      })
      .sort((a, b) => b.date.localeCompare(a.date)),
  )
})
app.post(records, (req, res) => {
  const uid = studentOwner(req),
    data = schema.assessment.parse(req.body),
    key = id()
  db.prepare('INSERT INTO assessments(owner,student,id,data) VALUES (?,?,?,?)').run(
    uid,
    req.params.student,
    key,
    vault.pack(data, { owner: uid, student: req.params.student, id: key, revision: 1 }),
  )
  res.json({ ...data, id: key, revision: 1 })
})
const conflict = 'Avaliação alterada em outra aba. Reabra as avaliações para atualizar.'
app.put(`${records}/:id`, (req, res) => {
  const uid = studentOwner(req),
    { revision, ...data } = schema.editAssessment.parse(req.body)
  const result = db
    .prepare(
      'UPDATE assessments SET data=?,revision=revision+1 WHERE owner=? AND student=? AND id=? AND revision=?',
    )
    .run(
      vault.pack(data, {
        owner: uid,
        student: req.params.student,
        id: req.params.id,
        revision: revision + 1,
      }),
      uid,
      req.params.student,
      req.params.id,
      revision,
    )
  if (!result.changes) fail(409, conflict)
  res.json({ ...data, id: req.params.id, revision: revision + 1 })
})
app.delete(`${records}/:id`, (req, res) => {
  const uid = studentOwner(req),
    { revision } = schema.version.parse(req.body)
  if (
    !db
      .prepare('DELETE FROM assessments WHERE owner=? AND student=? AND id=? AND revision=?')
      .run(uid, req.params.student, req.params.id, revision).changes
  )
    fail(409, conflict)
  res.json({})
})
// The browser already decoded and downsampled the recording. No disk uploads.
let listening = false
app.post(
  '/api/dictation',
  (req, _res, next) => {
    requireOwner(req)
    if (!req.is('application/octet-stream')) fail(415, 'Envie um áudio mono em PCM de 16 kHz.')
    if (listening) fail(429, 'Há uma transcrição em andamento. Tente de novo em instantes.')
    next()
  },
  express.raw({ type: 'application/octet-stream', limit: 640000, inflate: false }),
  async (req, res) => {
    if (listening) fail(429, 'Há uma transcrição em andamento. Tente de novo em instantes.')
    const body = req.body
    if (!Buffer.isBuffer(body) || body.length < 16000 || body.length % 2)
      fail(400, 'Grave ao menos um segundo de áudio.')
    const audio = new Float32Array(body.length / 2)
    let energy = 0
    for (let i = 0; i < audio.length; i++) {
      const x = body.readInt16LE(i * 2) / 32768
      audio[i] = x
      energy += x * x
    }
    if (Math.sqrt(energy / audio.length) < 0.001)
      fail(422, 'Áudio muito baixo. Aproxime o microfone e tente de novo.')
    listening = true
    try {
      const { transcribe } = await import('./speech.ts')
      const text = await transcribe(audio)
      if (!text) fail(422, 'Não foi possível reconhecer a fala.')
      res.json({ text: text.slice(0, 400) })
    } catch (e) {
      if (e instanceof Problem) throw e
      fail(503, 'Ditado indisponível. Confira o modelo de voz no servidor ou digite o pedido.')
    } finally {
      listening = false
    }
  },
)
let pending = 0
app.post('/api/assist', async (req, res) => {
  const personal = requireOwner(req)
  const { workspaceId, student, ...input } = schema.assistRequest.parse(req.body)
  const validate = () => {
    const user = requireOwner(req)
    if (
      user.id !== workspaceId ||
      !(JSON.parse(user.data) as Workspace).students.some((s) => s.id === student)
    )
      fail(404, 'Aluno indisponível nesta conta.')
    return limits.read(user.id, student)
  }
  const before = validate()
  if (pending >= 4) fail(429, 'O assistente está ocupado. Tente novamente em instantes.')
  pending++
  try {
    const { suggest } = await import('./assist.ts')
    const result = await suggest(input, before.rules)
    // The model yields to the event loop. Check the session, roster and restrictions again.
    if (validate().revision !== before.revision)
      fail(409, 'As restrições mudaram durante a seleção. Revise e gere outra sugestão.')
    if (!result)
      fail(422, 'Nenhum exercício atende aos filtros. Revise o foco, os equipamentos e as exclusões.')
    trial.observe(personal.id, 'ai')
    res.json(result)
  } catch (e) {
    if (e instanceof Problem) throw e
    console.error('Não foi possível executar o modelo local.', e instanceof Error ? e.name : '')
    fail(503, 'Modelo de IA indisponível. Confira a instalação no servidor e tente novamente.')
  } finally {
    pending--
  }
})
const upload = multer({ dest: dir, limits: { fileSize: 30 * 1024 * 1024, files: 1 } })
app.post(
  '/api/upload',
  (req, _res, next) => {
    requireOwner(req)
    next()
  },
  upload.single('file'),
  async (req, res) => {
    const file = req.file ?? fail(400, 'Selecione um arquivo.')
    const name = id(),
      out = dir + '/uploads/' + name,
      video = file.mimetype.startsWith('video/')
    const convert = async (...args: string[]) =>
      promisify(execFile)(
        'ffmpeg',
        [
          '-v',
          'error',
          '-nostdin',
          '-protocol_whitelist',
          'file',
          '-threads',
          '2',
          '-i',
          file.path,
          '-an',
          '-map_metadata',
          '-1',
          ...args,
        ],
        { timeout: 45000 },
      )
    try {
      if (!/^video\/(mp4|webm|quicktime)$|^image\/(png|jpeg|webp)$/.test(file.mimetype))
        fail(400, 'Formato incompatível.')
      await convert(
        '-frames:v',
        '1',
        '-vf',
        'scale=480:480:force_original_aspect_ratio=decrease',
        out + '.webp',
      )
      if (video)
        await convert(
          '-t',
          '30',
          '-vf',
          'scale=640:640:force_original_aspect_ratio=decrease:force_divisible_by=2,fps=24',
          '-pix_fmt',
          'yuv420p',
          '-c:v',
          'libx264',
          '-threads',
          '2',
          '-movflags',
          '+faststart',
          out + '.mp4',
        )
      const user = requireOwner(req)
      media.register(user.id, video ? [name + '.webp', name + '.mp4'] : [name + '.webp'])
      res.json({ image: '/uploads/' + name + '.webp', video: video ? '/uploads/' + name + '.mp4' : '' })
    } catch (e) {
      rmSync(out + '.webp', { force: true })
      rmSync(out + '.mp4', { force: true })
      if (e instanceof Problem) throw e
      fail(400, 'Não foi possível converter a mídia. Use JPG, PNG, WebP, MP4, WebM ou MOV.')
    } finally {
      unlinkSync(file.path)
    }
  },
)
type Link = { owner: string; student: string; block: string; token: string; version: number }
type Publication = {
  owner: string
  data: Workspace
  student: string
  block: string
  previous: number
  log?: () => void
}
app.post(team.path + '/publish', (req, res) => publish(res, () => team.publication(req), 'publish'))
app.post('/api/publication/:action', (req, res) => {
  publish(
    res,
    () => {
      const user = requireOwner(req)
      const { student, block, revision, workspaceId, previous } = schema.publication.parse(req.body)
      if (workspaceId !== user.id || user.revision !== revision)
        fail(409, 'Recarregue a página antes de publicar.')
      return { owner: user.id, data: JSON.parse(user.data), student, block, previous }
    },
    req.params.action,
  )
})
function publish(res: Response, authorizePublication: () => Publication, action: string) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const { owner, data, student, block, previous, log } = authorizePublication()
    const current = db
      .prepare('SELECT * FROM links WHERE owner=? AND student=? AND block=?')
      .get(owner, student, block) as Link | undefined
    if (previous !== (current?.version ?? 0))
      fail(409, 'A publicação mudou. Atualize o histórico antes de continuar.')
    let sheet =
      snapshot(data, student, block, [...libraryWithHistory, ...data.custom], 0) ??
      fail(404, 'Ficha não encontrada.')
    const link = current?.token || token(),
      created = new Date().toISOString()
    let kind = 'Publicação'
    if (action === 'publish') {
      if (sheet.library.some((e) => e.suspended))
        fail(409, 'A ficha inclui um exercício suspenso. Substitua o movimento antes de publicar.')
      if (!sheet.block.rows.length || !sheet.block.rows.every(validRow))
        fail(400, 'Complete os campos da ficha antes de publicar.')
    } else if (current && (action === 'revoke' || action === 'undo')) {
      if (action === 'undo' && limits.isSuspended(current.version))
        fail(409, 'Link suspenso. Revise e publique a ficha novamente.')
      const prev = db
        .prepare(
          "SELECT version,sheet FROM events WHERE owner=? AND token=? AND version<? AND kind<>'Revogação' ORDER BY version DESC LIMIT 1",
        )
        .get(owner, link, current.version)
      if (action === 'undo' && prev) {
        if (limits.isSuspended(Number(prev.version)))
          fail(409, 'Esta versão foi suspensa. Revise e publique uma nova ficha.')
        kind = 'Restauração'
        sheet = JSON.parse(String(prev.sheet))
      } else kind = 'Revogação'
    } else fail(404, 'Link indisponível.')
    if (kind !== 'Revogação') limits.check(owner, student, sheet)
    const version = Number(
      db
        .prepare(
          'INSERT INTO events(owner,student,block,token,created,kind,title,label,sheet) VALUES(?,?,?,?,?,?,?,?,?)',
        )
        .run(
          owner,
          student,
          block,
          link,
          created,
          kind,
          sheet.block.title,
          sheet.label,
          JSON.stringify(sheet),
        ).lastInsertRowid,
    )
    if (kind === 'Revogação') db.prepare('DELETE FROM links WHERE owner=? AND token=?').run(owner, link)
    else
      db.prepare('INSERT OR REPLACE INTO links VALUES (?,?,?,?,?,?)').run(
        owner,
        student,
        block,
        link,
        version,
        created,
      )
    if (kind === 'Publicação') trial.observe(owner, 'publish')
    log?.()
    db.exec('COMMIT')
    res.json({ token: kind === 'Revogação' ? '' : link, kind, version, slug: sheet.branding?.slug })
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}
const suspended = 'Ficha suspensa. Interrompa o treino e fale com seu personal.'
function lookup(key: string, version?: number, submission?: Log) {
  const link = db.prepare('SELECT * FROM links WHERE token=?').get(key) as Link | undefined
  if (!link) fail(404, 'Este link foi desativado ou não existe. Peça uma nova ficha ao seu personal.')
  const item = db
    .prepare("SELECT sheet FROM events WHERE version=? AND token=? AND kind<>'Revogação'")
    .get(version ?? link.version, key)
  if (!item) fail(409, 'Versão não encontrada.')
  const locked = limits.isSuspended(link.version) || (version !== undefined && limits.isSuspended(version))
  // A lost acknowledgement may cause a retry after the trainer suspended the link.
  const prior =
    locked && submission
      ? db.prepare('SELECT data FROM logs WHERE token=? AND id=?').get(key, submission.id)
      : undefined
  if (locked && !submission?.partial && !prior) fail(423, suspended)
  if (!locked && submission?.partial) fail(400, 'Esta ficha não aceita um registro parcial.')
  return {
    link,
    prior,
    sheet: { ...JSON.parse(String(item.sheet)), version: version ?? link.version } as Sheet,
  }
}
function checkExecutor(sheet: Sheet, version: unknown) {
  if (sheet.block.techniques?.length && version !== executor)
    fail(409, 'Esta ficha usa técnicas de intensidade. Atualize a página com internet antes de treinar.')
}
app.get('/api/t/:key', (req, res) => {
  if (req.query.active !== undefined) {
    const active = Number(req.query.active)
    if (!Number.isSafeInteger(active) || active <= 0) fail(400, 'Versão inválida.')
    lookup(req.params.key, active)
  }
  const { sheet } = lookup(req.params.key)
  checkExecutor(sheet, req.query.executor)
  const logs = db
    .prepare(
      "SELECT data FROM logs WHERE token=? AND json_extract(data,'$.interrupted') IS NULL ORDER BY rowid DESC",
    )
    .all(req.params.key)
    .map((x) => {
      const { student, privateFeedback, ...log } = JSON.parse(String(x.data))
      return log
    })
  if (mediaUpdates.length) sheet.library = applyMediaChanges(sheet.library, mediaUpdates)
  res.json({ sheet, logs, ...(mediaUpdates.length ? { mediaUpdates } : {}) })
})
app.post('/api/t/:key', (req, res) => {
  const log: Log = schema.log.parse(req.body)
  const { link, sheet, prior } = lookup(req.params.key, log.version, log)
  checkExecutor(sheet, req.query.executor)
  const expected = sessionSteps(sheet, log)
  if (!expected) fail(400, 'Confira a data, as séries e as alternativas autorizadas nesta ficha.')
  const data = storeSession(vault, link.owner, link.student, sheet, log, expected)
  if (prior) {
    const existing = readSession(String(prior.data), link.owner, vault)
    const repeated = readSession(JSON.stringify(data), link.owner, vault)
    if (JSON.stringify(existing) !== JSON.stringify(repeated))
      fail(409, 'Este registro já foi enviado com outros dados.')
    return res.json({ ok: true })
  }
  const saved = db
    .prepare('INSERT OR IGNORE INTO logs VALUES(?,?,?,?,?)')
    .run(log.id, link.owner, link.student, link.token, JSON.stringify(data))
  if (saved.changes && !data.interrupted) trial.observe(link.owner, 'session')
  res.json({ ok: true })
})
app.use('/api', (_req, res) => res.sendStatus(404))
app.use(
  '/uploads',
  (req, res, next) => {
    if (!media.publicFile(req.path.slice(1))) return res.sendStatus(404)
    res.set('Cache-Control', 'private, no-cache')
    next()
  },
  express.static(dir + '/uploads'),
)
// Only fingerprinted public build assets have precompressed variants. Keep private responses separate.
app.get(/^\/assets\/([a-zA-Z0-9_.-]+\.(?:js|css|mjs))$/, (req, res, next) => {
  res.vary('Accept-Encoding')
  if (req.headers.range || req.acceptsEncodings('gzip', 'identity') !== 'gzip') return next()
  const file = req.params[0]
  res.type(file.endsWith('.css') ? 'css' : 'js').set('Content-Encoding', 'gzip')
  res.sendFile(resolve('dist/assets', file + '.gz'), { immutable: true, maxAge: '1y' }, (error) => {
    // Cancelling OCR terminates its worker during the lazy engine download.
    if (error && 'code' in error && error.code === 'ECONNABORTED') return
    if (error && !res.headersSent) {
      res.removeHeader('Content-Encoding')
      res.removeHeader('Content-Type')
      next()
    } else if (error) next(error)
  })
})
// Previously issued student checkout links shared these return URLs
// with subscriptions. Keep both outcomes out of the trainer bootstrap.
app.get('/', (req, res, next) => {
  if (req.query.checkout !== 'retorno' && req.query.checkout !== 'cancelado') return next()
  res.set('Cache-Control', 'no-store').redirect('/pagamento.html')
})
app.use(express.static('dist'))
app.get('/portal', (_req, res) => res.set('Cache-Control', 'no-store').sendFile(resolve('dist/index.html')))
// A slug labels a link. Its random token remains mandatory, including for old publications.
app.get(['/t/:key/manifest.webmanifest', '/t/:slug/:key/manifest.webmanifest'], (req, res) => {
  const key = String(req.params.key)
  if (!/^[\w-]{32}$/.test(key)) return res.sendStatus(404)
  const { sheet } = lookup(key)
  const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf-8'))
  const brand = sheet.branding
  if (brand) {
    manifest.name = brand.name
    manifest.short_name = brand.name.slice(0, 16)
    manifest.theme_color = brand.color
    if (brand.logo) manifest.icons.unshift({ src: brand.logo, type: 'image/webp', sizes: 'any' })
  }
  res
    .set('Cache-Control', 'no-store')
    .type('application/manifest+json')
    .send(
      JSON.stringify({
        ...manifest,
        start_url: '/t/' + (brand?.slug ? brand.slug + '/' : '') + key,
        id: '/t/' + key,
        scope: '/t/',
      }),
    )
})
app.get(['/t/:key', '/t/:slug/:key'], (req, res) => {
  const key = String(req.params.key),
    slug = String(req.params.slug || '')
  if (!/^[\w-]{32}$/.test(key)) return res.sendStatus(404)
  if (
    slug &&
    !db
      .prepare("SELECT 1 FROM events WHERE token=? AND json_extract(sheet,'$.branding.slug')=?")
      .get(key, slug)
  ) {
    return res.redirect('/t/' + key)
  }
  const html = readFileSync('dist/student.html', 'utf8')
  res
    .set('Cache-Control', 'no-store')
    .type('html')
    .send(html.replace('/manifest.webmanifest', '/t/' + key + '/manifest.webmanifest'))
})
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (typeof err === 'object' && err !== null && 'type' in err && err.type === 'entity.too.large')
    return res.status(413).json({ message: 'O conteúdo excedeu o limite permitido.' })
  if (err instanceof Problem) return res.status(err.status).json({ message: err.message })
  if (err instanceof ZodError || err instanceof SyntaxError)
    return res.status(400).json({ message: 'Confira o formato e o tamanho dos campos.' })
  if (err instanceof multer.MulterError)
    return res.status(400).json({
      message: _req.path.includes('/photos/')
        ? 'Envie uma única foto de até 6 MB.'
        : 'O arquivo deve ter até 30 MB.',
    })
  console.error('Falha ao processar a requisição.', err instanceof Error ? err.name : '')
  res.status(500).json({ message: 'Falha no servidor. Tente novamente.' })
})
const port = Number(process.env.PORT || 3000)
app.listen(port, host, () => console.log('PersonalMax disponível na porta ' + port))
