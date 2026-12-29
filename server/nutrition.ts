import { createHash, randomBytes, randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import type { Express, Request, Response } from 'express'
import { z } from 'zod'
import multer from 'multer'
import type {
  NutritionArea,
  NutritionAuthor,
  NutritionDesk,
  NutritionGrant,
  NutritionPreview,
  NutritionPlan,
} from '../src/nutritionModel.ts'
import type { studentPortal } from './portal.ts'
import type { mailService } from './mail.ts'
import type { openVault } from './vault.ts'
import { maxPdfBytes, scanPdf, validatePdf } from './nutritionPdf.ts'

type Failure = (status: number, message: string) => never
type Services = {
  requireOwner: (req: Request) => { id: string; email: string }
  portal: ReturnType<typeof studentPortal>
  mail: ReturnType<typeof mailService>
  vault: ReturnType<typeof openVault>
  fail: Failure
  limit: (key: string) => void
}
const day = 86400000
const date = (offset = 0) => new Date(Date.now() + offset * day).toISOString().slice(0, 10)
const now = () => new Date().toISOString()
const endOf = (until: string) => new Date(Date.parse(until + 'T00:00:00Z') + day).toISOString()
const digest = (value: string) => createHash('sha256').update(value).digest('hex')
const unavailable = 'Área alimentar indisponível para esta conta.'
const invalid = 'O código expirou ou já foi usado. Peça outro ao profissional.'
const stale = 'A autorização ou o plano mudou. Atualize a área alimentar.'
const credential = z.strictObject({
  id: z.uuid().toLowerCase(),
  name: z.string().trim().min(2).max(100),
  registration: z.string().regex(/^CRN-\d{1,2} \d{3,10}$/),
  verifiedOn: z.iso.date(),
  validUntil: z.iso.date(),
})

// Only the operator controls this list. No title, editable profile or studio grant is consulted.
function verifiedAuthors() {
  const entries = new Map<string, NutritionAuthor>()
  try {
    // Only an explicit, valid JSON array represents a new professional roster.
    const parsed = z.array(credential).parse(JSON.parse(process.env.NUTRITION_AUTHORS ?? ''))
    const registrations = new Set<string>()
    for (const { id, ...profile } of parsed) {
      if (
        entries.has(id) ||
        registrations.has(profile.registration) ||
        profile.verifiedOn > profile.validUntil
      )
        throw Error()
      entries.set(id, profile)
      registrations.add(profile.registration)
    }
  } catch {
    console.warn('PersonalMax: confira a configuração dos profissionais de alimentação.')
    return null
  }
  return entries
}

type Grant = Omit<NutritionGrant, 'plan'> & {
  lastVersion: number
  binding: string
  author: string
  profile: string
  ended: string | null
  reason: string | null
}
type Version = {
  version: number
  starts: string
  until: string
  created: string
  closed: string | null
  reason: NutritionPlan['status'] | null
}
const documentRef = z.strictObject({ grant: z.uuid(), previous: z.int().nonnegative() })
const snapshot = documentRef.extend({ grant: z.uuid().nullable() })
const submission = documentRef.extend({
  previous: z
    .string()
    .regex(/^\d{1,9}$/)
    .transform(Number),
  from: z.iso.date(),
  until: z.iso.date(),
})
const receive = multer({
  limits: { fileSize: maxPdfBytes + 1, files: 1, fields: 4, fieldSize: 64, fieldNameSize: 20 },
}).single('pdf')
const planFields = 'version,starts,until,created,closed,reason'
function describe({ version, starts, until, created, reason }: Version): NutritionPlan {
  return {
    version,
    from: starts,
    until,
    created,
    status: reason ?? (starts > date() ? 'scheduled' : until < date() ? 'expired' : 'current'),
  }
}
function context(grant: Grant, version: number) {
  return JSON.stringify(['nutrition', grant.binding, grant.author, grant.id, version])
}
export function nutrition(app: Express, db: DatabaseSync, services: Services) {
  const { requireOwner, portal, mail, limit, vault } = services
  const fail: Failure = services.fail
  const authors = process.env.NUTRITION_ENABLED === '1' ? verifiedAuthors() : null
  const enabled = authors !== null
  const desk = '/api/nutrition/:workspace',
    area = '/api/portal/nutrition/:binding'
  db.exec(
    'CREATE TABLE IF NOT EXISTS nutrition_codes (' +
      'author TEXT PRIMARY KEY REFERENCES owners(id) ON DELETE CASCADE, credential TEXT NOT NULL, ' +
      'digest TEXT NOT NULL UNIQUE, invitation TEXT NOT NULL UNIQUE, reference TEXT NOT NULL, expires INTEGER NOT NULL, ' +
      'binding TEXT REFERENCES portal_access(id) ON DELETE CASCADE);' +
      'CREATE TABLE IF NOT EXISTS nutrition_grants (' +
      'id TEXT PRIMARY KEY,binding TEXT NOT NULL REFERENCES portal_access(id) ON DELETE CASCADE, ' +
      'author TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE, profile TEXT NOT NULL, reference TEXT NOT NULL, ' +
      'authorized TEXT NOT NULL, validUntil TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0, lastVersion INTEGER NOT NULL DEFAULT 0, ended TEXT, reason TEXT);' +
      'CREATE UNIQUE INDEX IF NOT EXISTS nutrition_active ON nutrition_grants(binding) WHERE ended IS NULL;' +
      'CREATE INDEX IF NOT EXISTS nutrition_author ON nutrition_grants(author);' +
      'CREATE TABLE IF NOT EXISTS nutrition_versions (' +
      'grant_id TEXT NOT NULL REFERENCES nutrition_grants(id) ON DELETE CASCADE,version INTEGER NOT NULL,' +
      'starts TEXT NOT NULL,until TEXT NOT NULL,created TEXT NOT NULL,content BLOB,closed TEXT,reason TEXT,' +
      'PRIMARY KEY(grant_id,version));' +
      'CREATE TABLE IF NOT EXISTS nutrition_access (' +
      'grant_id TEXT NOT NULL REFERENCES nutrition_grants(id) ON DELETE CASCADE,' +
      'version INTEGER NOT NULL,kind TEXT NOT NULL,created TEXT NOT NULL);' +
      'CREATE INDEX IF NOT EXISTS nutrition_audit ON nutrition_access(grant_id);',
  )
  function transaction<T>(action: () => T) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const value = action()
      db.exec('COMMIT')
      return value
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  function profile(id: string) {
    if (!enabled) return
    const value = authors?.get(id)
    if (value && value.verifiedOn <= date() && value.validUntil >= date() && mail.verified(id)) return value
  }
  function professional(req: Request) {
    const { id, email } = requireOwner(req)
    if (!email || id !== req.params.workspace) fail(403, unavailable)
    const author = profile(id) ?? fail(403, unavailable)
    return { id, author }
  }
  function available(binding: string) {
    return enabled || !!db.prepare('SELECT 1 FROM nutrition_grants WHERE binding=?').get(binding)
  }
  function student(req: Request) {
    const { id } = portal.requireSession(req, String(req.params.binding))
    if (!available(id)) fail(403, unavailable)
    return id
  }
  function end(grant: string, reason: string, closed = now()) {
    retire(grant, 'revoked', closed)
    db.prepare('UPDATE nutrition_grants SET ended=?,reason=? WHERE id=? AND ended IS NULL').run(
      closed,
      reason,
      grant,
    )
  }
  function retire(grant: string, reason: 'withdrawn' | 'replaced' | 'revoked' | 'expired', closed = now()) {
    db.prepare(
      'UPDATE nutrition_versions SET content=NULL,closed=?,reason=? WHERE grant_id=? AND closed IS NULL',
    ).run(closed, reason, grant)
  }
  function expirePlan(id: string) {
    const open = db
      .prepare('SELECT until FROM nutrition_versions WHERE grant_id=? AND closed IS NULL')
      .get(id)
    if (open && String(open.until) < date()) retire(id, 'expired', endOf(String(open.until)))
  }
  function refreshGrant(grant: Grant) {
    expirePlan(grant.id)
    if (grant.validUntil < date()) end(grant.id, 'expirada', endOf(grant.validUntil))
    else if (enabled && JSON.stringify(profile(grant.author)) !== grant.profile)
      end(grant.id, 'credencial encerrada')
    else return true
    return false
  }
  function sweep() {
    db.prepare('DELETE FROM nutrition_codes WHERE expires<=?').run(Date.now())
    for (const row of db.prepare('SELECT author,credential FROM nutrition_codes').all()) {
      const current = profile(String(row.author))
      if (!current || digest(JSON.stringify(current)) !== row.credential)
        db.prepare('DELETE FROM nutrition_codes WHERE author=?').run(row.author)
    }
    for (const grant of db.prepare('SELECT * FROM nutrition_grants WHERE ended IS NULL').all() as Grant[]) {
      refreshGrant(grant)
    }
    const cutoff = new Date(Date.now() - 30 * day).toISOString()
    db.prepare('DELETE FROM nutrition_grants WHERE ended<=?').run(cutoff)
    db.prepare('DELETE FROM nutrition_access WHERE created<=?').run(cutoff)
    db.prepare('DELETE FROM nutrition_versions WHERE closed<=?').run(cutoff)
  }
  transaction(sweep)
  setInterval(() => transaction(sweep), 5 * 60000).unref()

  function active(binding: string) {
    const grant = db
      .prepare('SELECT * FROM nutrition_grants WHERE binding=? AND ended IS NULL')
      .get(binding) as Grant | undefined
    return grant && refreshGrant(grant) ? grant : undefined
  }
  function latest(id: string) {
    return db
      .prepare(
        'SELECT ' + planFields + ' FROM nutrition_versions WHERE grant_id=? ORDER BY version DESC LIMIT 1',
      )
      .get(id) as Version | undefined
  }
  function summary({ id, reference, revision, authorized, validUntil }: Grant): NutritionGrant {
    const plan = latest(id)
    return { id, reference, revision, authorized, validUntil, plan: plan ? describe(plan) : null }
  }
  app.get(desk, (req, res: Response<NutritionDesk>) => {
    const { id, author } = professional(req)
    const grants = transaction(() => {
      const rows = db
        .prepare('SELECT * FROM nutrition_grants WHERE author=? AND ended IS NULL ORDER BY authorized DESC')
        .all(id) as Grant[]
      return rows.filter(refreshGrant).map(summary)
    })
    res.json({ workspace: id, author, grants })
  })
  app.get(area, (req, res: Response<NutritionArea>) => {
    const binding = student(req)
    const current = transaction(() => active(binding))
    res.json({
      binding,
      enabled,
      grant: current ? { ...summary(current), author: JSON.parse(current.profile) } : null,
    })
  })

  app.post(desk + '/invite', (req, res) => {
    const { id, author } = professional(req)
    z.strictObject({}).parse(req.body)
    limit('nutrition-invite:' + id)
    const code = randomBytes(10).toString('hex').toUpperCase()
    const reference = randomBytes(6).toString('hex').toUpperCase()
    const expires = Date.now() + 15 * 60000
    db.prepare(
      'INSERT OR REPLACE INTO nutrition_codes(author,credential,digest,invitation,reference,expires) VALUES(?,?,?,?,?,?)',
    ).run(id, digest(JSON.stringify(author)), digest(code), randomUUID(), reference, expires)
    res.json({ workspace: id, code, reference, expires })
  })
  app.post(area + '/inspect', (req, res: Response<NutritionPreview>) => {
    const binding = student(req)
    limit('nutrition-inspect:' + binding)
    const { code } = z
      .strictObject({
        code: z
          .string()
          .trim()
          .toUpperCase()
          .regex(/^[0-9A-F]{20}$/),
      })
      .parse(req.body)
    const invitation = transaction(() => {
      if (active(binding)) fail(409, stale)
      const row =
        db
          .prepare(
            'UPDATE nutrition_codes SET binding=? WHERE digest=? AND (binding IS NULL OR binding=?) AND expires>? RETURNING author,invitation,reference,credential',
          )
          .get(binding, digest(code), binding, Date.now()) ?? fail(410, invalid)
      const author = profile(String(row.author)) ?? fail(410, invalid)
      if (row.credential !== digest(JSON.stringify(author))) fail(410, invalid)
      return { binding, invitation: String(row.invitation), reference: String(row.reference), author }
    })
    res.json(invitation)
  })
  app.post(area + '/decision', (req, res) => {
    const binding = student(req)
    const { invitation, accept } = z
      .strictObject({ invitation: z.uuid(), accept: z.boolean() })
      .parse(req.body)
    transaction(() => {
      const row =
        db
          .prepare(
            'DELETE FROM nutrition_codes WHERE invitation=? AND binding=? AND expires>? RETURNING author,reference,credential',
          )
          .get(invitation, binding, Date.now()) ?? fail(410, invalid)
      if (!accept) return
      if (active(binding)) fail(409, stale)
      const author = profile(String(row.author)) ?? fail(410, invalid)
      if (row.credential !== digest(JSON.stringify(author))) fail(410, invalid)
      const validUntil = author.validUntil < date(89) ? author.validUntil : date(89)
      db.prepare('DELETE FROM nutrition_codes WHERE binding=?').run(binding)
      db.prepare(
        'INSERT INTO nutrition_grants(id,binding,author,profile,reference,authorized,validUntil) VALUES(?,?,?,?,?,?,?)',
      ).run(randomUUID(), binding, row.author, JSON.stringify(author), row.reference, now(), validUntil)
    })
    res.json({ ok: true, binding })
  })
  app.post(area + '/revoke', (req, res) => {
    const binding = student(req)
    const { grant } = z.strictObject({ grant: z.uuid() }).parse(req.body)
    transaction(() => {
      if (active(binding)?.id !== grant) fail(409, stale)
      end(grant, 'revogada pelo aluno')
    })
    res.json({ ok: true, binding })
  })
  function writable(req: Request, input: z.infer<typeof documentRef>) {
    const { id, author } = professional(req)
    const row = db
      .prepare('SELECT * FROM nutrition_grants WHERE id=? AND author=? AND ended IS NULL')
      .get(input.grant, id) as Grant | undefined
    if (
      !row ||
      row.revision !== input.previous ||
      row.validUntil < date() ||
      row.profile !== JSON.stringify(author)
    )
      fail(409, stale)
    return row
  }
  function validateSubmission(req: Request, input: z.infer<typeof submission>) {
    const grant = writable(req, input)
    if (input.from < date() || input.until < input.from || input.until > grant.validUntil)
      fail(400, 'Confira a vigência dentro do prazo de autorização.')
    return grant
  }
  function advance(id: string, added: boolean) {
    db.prepare('UPDATE nutrition_grants SET revision=revision+1,lastVersion=lastVersion+? WHERE id=?').run(
      added ? 1 : 0,
      id,
    )
  }
  let processing = 0
  app.post(desk + '/document', async (req, res) => {
    const { id } = professional(req)
    if (processing >= 2) fail(429, 'Há dois envios em análise. Tente novamente em instantes.')
    processing++
    try {
      await new Promise<void>((resolve, reject) =>
        receive(req, res, (error) => (error ? reject(error) : resolve())),
      ).catch((error) => {
        if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE')
          fail(413, 'O PDF ultrapassou 5 MiB.')
        fail(400, 'Envie um único documento.')
      })
      const input = submission.parse(req.body)
      validateSubmission(req, input)
      const file = req.file
      if (!file?.buffer.length || file.mimetype !== 'application/pdf') fail(400, 'Envie um PDF.')
      if (file.size > maxPdfBytes) fail(413, 'O PDF ultrapassou 5 MiB.')
      limit('nutrition-check:' + id)
      const passive = await validatePdf(file.buffer)
      validateSubmission(req, input)
      if (!passive)
        fail(400, 'Use um PDF simples de até 30 páginas, sem anexos, formulários, links ou scripts.')
      const verdict = await scanPdf(file.buffer)
      transaction(() => {
        const grant = validateSubmission(req, input)
        if (verdict === 'infected') fail(422, 'O antivírus bloqueou o arquivo.')
        if (verdict !== 'clean') fail(503, 'Varredura indisponível. Nada foi publicado. Tente novamente.')
        const version = grant.lastVersion + 1
        const encrypted = vault.seal(file.buffer, context(grant, version))
        expirePlan(grant.id)
        retire(grant.id, 'replaced')
        db.prepare(
          'INSERT INTO nutrition_versions(grant_id,version,starts,until,created,content) VALUES(?,?,?,?,?,?)',
        ).run(grant.id, version, input.from, input.until, now(), encrypted)
        advance(grant.id, true)
      })
      res.json({ ok: true, workspace: id })
    } finally {
      processing--
    }
  })
  app.delete(desk + '/document', (req, res) => {
    const input = documentRef.parse(req.body)
    transaction(() => {
      const grant = writable(req, input)
      const plan = latest(grant.id)
      if (!plan || plan.closed || plan.until < date()) fail(409, stale)
      retire(grant.id, 'withdrawn')
      advance(grant.id, false)
    })
    res.json({ ok: true, workspace: req.params.workspace })
  })

  function withStudent<T>(
    req: Request,
    input: z.infer<typeof snapshot>,
    read: (binding: string, grant: Grant | undefined) => T,
  ) {
    const binding = student(req)
    return transaction(() => {
      const grant = active(binding)
      if ((grant?.id ?? null) !== input.grant || (grant?.revision ?? 0) !== input.previous) fail(409, stale)
      return read(binding, grant)
    })
  }
  function document(grant: Grant, kind: 'export' | 'download') {
    if (!enabled) return
    const row = db
      .prepare(
        'SELECT version,content FROM nutrition_versions WHERE grant_id=? AND closed IS NULL AND starts<=? AND until>=?',
      )
      .get(grant.id, date(), date())
    if (!row?.content) return
    const bytes = vault.unseal(row.content as Uint8Array, context(grant, Number(row.version)))
    db.prepare('INSERT INTO nutrition_access(grant_id,version,kind,created) VALUES(?,?,?,?)').run(
      grant.id,
      row.version,
      kind,
      now(),
    )
    return bytes
  }
  app.post(area + '/document', (req, res) => {
    const bytes = withStudent(
      req,
      documentRef.parse(req.body),
      (_, grant) => grant && document(grant, 'download'),
    )
    if (!bytes) fail(410, 'Não há plano vigente. Atualize a área alimentar.')
    res
      .set({
        'Content-Disposition': 'attachment; filename="plano.pdf"',
        'Cache-Control': 'private, no-store',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'Content-Security-Policy': "default-src 'none'; sandbox",
      })
      .type('application/pdf')
      .end(bytes)
  })
  function exportStudent(req: Request) {
    return withStudent(req, snapshot.parse(req.body), (binding, grant) => {
      const pdf = grant && document(grant, 'export')
      const rows = db
        .prepare('SELECT * FROM nutrition_grants WHERE binding=? ORDER BY authorized')
        .all(binding) as Grant[]
      const grants = rows.map((row) => {
        const versions = db
          .prepare('SELECT ' + planFields + ' FROM nutrition_versions WHERE grant_id=? ORDER BY version')
          .all(row.id) as Version[]
        const accesses = db
          .prepare('SELECT version,kind,created FROM nutrition_access WHERE grant_id=? ORDER BY rowid')
          .all(row.id)
        return {
          author: JSON.parse(row.profile),
          reference: row.reference,
          authorized: row.authorized,
          validUntil: row.validUntil,
          ended: row.ended,
          reason: row.reason,
          versions: versions.map((v) => ({ ...describe(v), closed: v.closed })),
          accesses,
        }
      })
      return { pdf, details: { created: now(), grants } }
    })
  }
  function erase(owner: string) {
    db.prepare('DELETE FROM nutrition_codes WHERE author=?').run(owner)
    db.prepare('DELETE FROM nutrition_grants WHERE author=?').run(owner)
    // Deleting the owner's portal_access rows also removes grants issued by others.
  }
  return { available, profile, exportStudent, erase }
}
