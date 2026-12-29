import type { restrictions } from './restrictions.ts'
import type { nutrition } from './nutrition.ts'
import { readSession } from './logs.ts'
import type { Express, Request } from 'express'
import { createHash } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import { zipSync, strToU8 } from 'fflate'
import { z } from 'zod'
import { photoKey, type openVault } from './vault.ts'
import type { mailService } from './mail.ts'
import { type mediaStore, mediaNames, sources } from './media.ts'
import { account, workspace } from './schema.ts'
import { rowExercises, type Workspace, type Sheet } from '../src/model.ts'
import type { PrivacyInfo } from '../src/privacy.ts'
import { catalog } from '../src/catalog.ts'

type User = { id: string; email: string; data: string; revision: number }
type Fail = (status: number, message: string) => never
type Services = {
  nutrition: ReturnType<typeof nutrition>
  limits: ReturnType<typeof restrictions>
  pilotData: (id: string) => unknown
  requireOwner: (req: Request) => User
  authorize: (req: Request, password: string) => Promise<User>
  fail: Fail
  media: ReturnType<typeof mediaStore>
  mail: ReturnType<typeof mailService>
  vault: ReturnType<typeof openVault>
  forget: (user: User) => void
}
const current = account.shape.password
const download = z.discriminatedUnion('scope', [
  z.strictObject({
    scope: z.literal('account'),
    current,
    revision: z.int(),
    photos: z.boolean(),
    files: z.boolean(),
  }),
  z.strictObject({
    scope: z.literal('student'),
    student: workspace.shape.students.element.shape.id,
    current,
    revision: z.int(),
    photos: z.boolean(),
    files: z.boolean(),
  }),
])
const remove = z.strictObject({
  current,
  email: account.shape.email,
  confirm: z.literal(true),
  confirmation: z.string().length(64),
})
export function privacy(app: Express, db: DatabaseSync, services: Services) {
  const { media, mail } = services
  const fail: Fail = services.fail
  function requireAccount(req: Request) {
    const user = services.requireOwner(req)
    if (!user.email || user.id !== req.params.workspace) fail(403, 'Entre na conta correspondente.')
    return user
  }
  function details(user: User): PrivacyInfo {
    const { id, email, revision } = user
    const count = (query: string) => Number(db.prepare('SELECT COUNT(*) n FROM ' + query).get(id)!.n)
    // A replacement can leave the totals unchanged. Keep these identities internal to the confirmation.
    const access = db.prepare('SELECT id FROM portal_access WHERE owner=? ORDER BY id').all(id)
    // Only the professional's own grants, never the private choices of a trainer's students.
    const grants = db
      .prepare('SELECT id,revision FROM nutrition_grants WHERE author=? AND ended IS NULL ORDER BY id')
      .all(id)
    const impact = {
      students: (JSON.parse(user.data) as Workspace).students.length,
      assessments: count('assessments WHERE owner=?'),
      restrictions: count('restrictions WHERE owner=? AND data IS NOT NULL'),
      photos: count('assessment_photos WHERE owner=?'),
      links: count('links WHERE owner=?'),
      sessions: count('logs WHERE owner=?'),
      lessons: count('calendar_events WHERE owner=?'),
      assigned: count(`calendar_events WHERE teacher=? AND owner<>teacher AND member IS NOT NULL
        AND finish>unixepoch('subsec')*1000 AND status IN ('scheduled','confirmed')`),
      members: count('members WHERE owner=?'),
      joined: count('members WHERE teacher=?'),
      uploads: count('media_owners WHERE owner=?'),
      portalAccess: access.length,
      authorizations: grants.length,
      documents: count(
        'nutrition_versions v JOIN nutrition_grants g ON g.id=v.grant_id WHERE g.author=? AND v.content IS NOT NULL',
      ),
      payments: count('billing_orders WHERE owner=?'),
      paymentProfiles: count('billing_profiles WHERE owner=?'),
      domains: count('delivery_domains WHERE owner=?'),
      aliases: count('delivery_aliases a JOIN delivery_domains d ON d.id=a.domain WHERE d.owner=?'),
    }
    const confirmation = createHash('sha256')
      .update(JSON.stringify([id, revision, impact, access, grants]))
      .digest('hex')
    return { email, verified: mail.verified(id), mailEnabled: mail.enabled, impact, confirmation, revision }
  }
  const route = '/api/privacy/:workspace'
  // No document or access history in trainer archives, even if an author also has a studio.
  app.post('/api/portal/nutrition/:binding/export', (req, res) => {
    const { details, pdf } = services.nutrition.exportStudent(req)
    const files: Record<string, Uint8Array> = {
      'alimentacao.json': strToU8(JSON.stringify(details, null, 2)),
    }
    if (pdf) files['plano.pdf'] = pdf
    res
      .set({
        'Cache-Control': 'private, no-store',
        'Content-Disposition': 'attachment; filename="alimentacao.zip"',
        'Cross-Origin-Resource-Policy': 'same-origin',
      })
      .type('application/zip')
      .end(zipSync(files, { level: 0 }))
  })
  app.get(route, (req, res) => res.json(details(requireAccount(req))))
  app.post(route + '/export', async (req, res) => {
    requireAccount(req)
    const input = download.parse(req.body)
    const user = await services.authorize(req, input.current)
    if (user.id !== req.params.workspace || user.revision !== input.revision)
      fail(409, 'Os dados mudaram. Reabra a área de privacidade.')
    const archive = exportZip(db, user, input, services)
    res
      .set({
        'Content-Disposition':
          'attachment; filename="personal-max-' + (input.scope === 'student' ? 'aluno' : 'conta') + '.zip"',
        'Cross-Origin-Resource-Policy': 'same-origin',
      })
      .type('application/zip')
      .end(archive)
  })
  app.delete(route, async (req, res) => {
    const before = requireAccount(req)
    const input = remove.parse(req.body)
    if (input.email !== before.email) fail(400, 'Digite o e-mail da sua conta para confirmar.')
    const user = await services.authorize(req, input.current)
    const id = user.id
    db.exec('BEGIN IMMEDIATE')
    try {
      if (id !== before.id || details(user).confirmation !== input.confirmation)
        fail(409, 'Os dados mudaram. Reabra a área de privacidade para conferir os totais.')
      // A teacher may also own a studio. Keep other owners' students, workouts and publications.
      db.prepare('DELETE FROM team_activity WHERE owner=? OR teacher=?').run(id, id)
      db.prepare('DELETE FROM members WHERE owner=? OR teacher=? OR (teacher IS NULL AND email=?)').run(
        id,
        id,
        user.email,
      )
      for (const table of ['studios', 'assessments', 'logs', 'events', 'links', 'sessions', 'recovery']) {
        db.prepare('DELETE FROM ' + table + ' WHERE owner=?').run(id)
      }
      media.release(id)
      services.nutrition.erase(id)
      db.prepare('DELETE FROM owners WHERE id=?').run(id)
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
    mail.clear(id)
    services.forget(user)
    // Purging happens after commit. On failure, files stay inaccessible and cleanup retries on restart.
    media.clean()
    res.clearCookie('pm_session').json({ deleted: true })
  })
}
function exportZip(db: DatabaseSync, user: User, input: z.infer<typeof download>, services: Services) {
  const { vault, media, mail } = services
  const fail: Fail = services.fail
  const uid = user.id
  const w: Workspace = JSON.parse(user.data)
  const student =
    input.scope === 'student'
      ? (w.students.find((s) => s.id === input.student) ?? fail(404, 'Aluno indisponível nesta conta.'))
      : undefined
  const params = student ? [uid, student.id] : [uid]
  const where = ' WHERE owner=?' + (student ? ' AND student=?' : '')
  const files: Record<string, Uint8Array> = {}
  let remaining = 96 * 1024 * 1024
  const large = () => fail(413, 'A exportação ultrapassa 96 MB. Desmarque as mídias ou exporte por aluno.')
  function add(name: string, data: Uint8Array) {
    remaining -= data.byteLength
    if (remaining < 0) large()
    files[name] = data
  }
  const json = (name: string, value: unknown) =>
    add(name + '.json', strToU8(JSON.stringify(value, null, 2)))
  const selected = student ? [student] : w.students
  const used = new Set(
    selected.flatMap((s) => s.weeks.flatMap((w) => w.blocks.flatMap((b) => b.rows.flatMap(rowExercises)))),
  )
  const custom = student ? w.custom.filter((e) => used.has(e.id)) : w.custom
  const selectedMedia = [...sources(custom), student?.photo || '']
  if (student) {
    json('aluno', student)
    json(
      'pagamentos-teste',
      db
        .prepare('SELECT amount,status,created,invoice FROM billing_orders WHERE owner=? AND student=?')
        .all(uid, student.id),
    )
  } else {
    json('piloto', services.pilotData(uid))
    json(
      'recebimento-teste',
      db.prepare('SELECT status FROM billing_profiles WHERE owner=?').get(uid) || null,
    )
    json(
      'pagamentos-teste',
      db
        .prepare(
          'SELECT plan,amount,status,created,until,student,invoice FROM billing_orders WHERE owner=? ORDER BY created',
        )
        .all(uid),
    )
    json(
      'agenda-professor',
      db
        .prepare(
          'SELECT start,finish,zone,status FROM calendar_events WHERE teacher=? AND owner<>? ORDER BY start',
        )
        .all(uid, uid),
    )
    json(
      'dominios',
      db
        .prepare(
          'SELECT host,status,checked,validUntil FROM delivery_domains WHERE owner=? ORDER BY checked',
        )
        .all(uid),
    )
    const credential = services.nutrition.profile(uid)
    if (credential) json('credencial-alimentar', credential)
    json('conta', { email: user.email, emailVerifiedAt: mail.verified(uid) || null, ...w })
    const members = db
      .prepare('SELECT id,email,expires,teacher IS NOT NULL AS active FROM members WHERE owner=?')
      .all(uid)
      .map((m) => ({
        email: m.email,
        active: !!m.active,
        expires: m.expires,
        grants: db.prepare('SELECT student,role FROM permissions WHERE member=?').all(m.id),
      }))
    json('equipe', {
      studio: db.prepare('SELECT name FROM studios WHERE owner=?').get(uid) || null,
      members,
      joined: db
        .prepare('SELECT name FROM studios s JOIN members m ON s.owner=m.owner WHERE m.teacher=?')
        .all(uid),
      activity: db
        .prepare(
          "SELECT a.student,a.action,a.created,json_extract(o.data,'$.trainer.name') AS teacher FROM team_activity a JOIN owners o ON o.id=a.teacher WHERE a.owner=? ORDER BY a.rowid",
        )
        .all(uid),
    })
  }
  json('exercicios', [...custom, ...catalog.filter((e) => !student || used.has(e.id))])
  json(
    'portal',
    db.prepare('SELECT student,email,created,verified,expires FROM portal_access' + where).all(...params),
  )
  json('restricoes', services.limits.records(uid, student?.id))
  json(
    'links-ativos',
    db
      .prepare('SELECT student,block,version,created FROM links' + where)
      .all(...params)
      .map((l) => ({ ...l, suspended: services.limits.isSuspended(Number(l.version)) })),
  )
  json(
    'lembretes',
    db
      .prepare(
        `SELECT student,preferences,updated,revision,
      (SELECT count(*) FROM reminder_devices d JOIN portal_sessions s ON d.session=s.digest
        WHERE s.binding=a.id AND s.expires>? AND (d.expires IS NULL OR d.expires>?)) devices,
      a.id FROM portal_access a JOIN reminder_settings p ON p.binding=a.id` + where,
      )
      .all(Date.now(), Date.now(), ...params)
      .map(({ id, preferences, ...row }) => ({
        ...row,
        ...JSON.parse(String(preferences)),
        deliveries: db
          .prepare(
            `SELECT kind,event,version,due,j.expires,attempts,sent,shown
          FROM reminder_jobs j JOIN portal_sessions s ON j.session=s.digest WHERE s.binding=?`,
          )
          .all(id),
      })),
  )
  json(
    'agenda',
    db
      .prepare(
        'SELECT id,student,member,series,step,start,finish,zone,status,revision FROM calendar_events' +
          where +
          ' ORDER BY start',
      )
      .all(...params),
  )
  // No session identifiers, publication tokens, invite codes, password or recovery material.
  let events = 0,
    logs = 0,
    assessments = 0
  for (const row of db
    .prepare('SELECT version,student,block,kind,created,sheet FROM events' + where + ' ORDER BY version')
    .iterate(...params)) {
    const sheet: Sheet = JSON.parse(String(row.sheet))
    if (student) selectedMedia.push(...sources(sheet.library))
    const value = student
      ? {
          student: sheet.student,
          week: sheet.week,
          block: sheet.block,
          library: sheet.library,
          label: sheet.label,
        }
      : sheet
    json('publicacoes/' + ++events, {
      ...row,
      suspended: services.limits.isSuspended(Number(row.version)),
      sheet: value,
    })
  }
  for (const row of db.prepare('SELECT data FROM logs' + where + ' ORDER BY rowid').iterate(...params)) {
    json('sessoes/' + ++logs, readSession(String(row.data), uid, vault))
  }
  for (const row of db
    .prepare('SELECT student,id,revision,data FROM assessments' + where + ' ORDER BY rowid')
    .iterate(...params)) {
    const id = String(row.id),
      pupil = String(row.student),
      revision = Number(row.revision)
    const data = vault.unpack(String(row.data), { owner: uid, student: pupil, id, revision })
    const photos = []
    const prefix = 'avaliacoes/' + ++assessments
    const records = db
      .prepare(
        'SELECT pose,version,authorized' +
          (input.photos ? ',content' : '') +
          ' FROM assessment_photos WHERE owner=? AND student=? AND assessment=?',
      )
      .iterate(uid, pupil, id)
    for (const photo of records) {
      const pose = String(photo.pose),
        file = prefix + '-' + pose + '.webp'
      if (input.photos) {
        const raw = vault.unseal(
          photo.content as Uint8Array,
          photoKey(uid, pupil, id, pose, String(photo.version)),
        )
        add(file, raw)
      }
      photos.push({ pose, authorized: photo.authorized, file: input.photos ? file : null })
    }
    json(prefix, { id, student: pupil, revision, ...data, photos })
  }
  const missing: string[] = []
  if (input.files) {
    for (const name of student ? mediaNames(selectedMedia) : media.names(uid)) {
      const data = media.read(uid, name, remaining)
      if (data === null) large()
      if (data) add('uploads/' + name, data)
      else missing.push(name)
    }
  }
  json('exportacao', {
    format: 1,
    created: new Date().toISOString(),
    scope: input.scope,
    students: selected.length,
    events,
    logs,
    assessments,
    privatePhotos: input.photos,
    uploadedMedia: input.files,
    missing,
  })
  add(
    'LEIA-ME.txt',
    strToU8(
      'PersonalMax • Cópia de dados pessoais\n\nEste ZIP contém dados pessoais sem criptografia. Guarde-o em local protegido.\nOs arquivos JSON usam UTF-8. As referências a exercícios correspondem ao campo id em exercicios.json. Valores de cobranças estão em centavos de real. Consulte exportacao.json para conferir o escopo, as mídias e eventuais ausências.\nOs endereços de acesso e os segredos da conta ficam fora da exportação.\n',
    ),
  )
  if (Object.keys(files).length > 60000) large()
  return zipSync(files, { level: 0 })
}
