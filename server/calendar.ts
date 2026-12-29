import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import type { Express, Request } from 'express'
import { Temporal } from '@js-temporal/polyfill'
import { z } from 'zod'
import type { Appointment, Occurrence, Schedule, Status } from '../src/calendar.ts'
import type { Workspace } from '../src/model.ts'

type Actor = { id: string; data: string }
type Fail = (status: number, message: string) => never
type Row = {
  id: string
  owner: string
  student: string
  teacher: string | null
  member: string | null
  series: string
  step: number
  start: number
  finish: number
  zone: string
  revision: number
  status: Status
}
const date = z.iso.date()
const fields = {
  student: z.string().regex(/^[\w-]{1,70}$/),
  member: z.uuid().nullable(),
  local: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/),
  minutes: z.int().min(1).max(1440),
  zone: z
    .string()
    .min(1)
    .max(80)
    .regex(/^[A-Za-z][\w+/.-]*$/),
}
const booking = z.strictObject({ ...fields, until: date.optional() })
type Slot = z.infer<typeof booking>
const edit = {
  revision: z.int().positive(),
  scope: z.enum(['one', 'future']),
  expected: z
    .array(z.strictObject({ id: z.uuid(), revision: z.int().positive() }))
    .max(104)
    .optional(),
}
const change = z.discriminatedUnion('action', [
  z.strictObject({ ...edit, ...fields, action: z.literal('move') }),
  z.strictObject({ ...edit, action: z.literal('cancel') }),
  z.strictObject({
    revision: edit.revision,
    scope: z.literal('one'),
    action: z.enum(['attend', 'absent', 'confirm']),
  }),
])
const active = "status IN ('scheduled','confirmed')"
const stale = 'A aula foi alterada. Atualize a agenda e confira os horários.'
const unavailable = 'Profissional sem permissão ativa de edição para este aluno.'
const timeError = 'Data, horário ou fuso inválido. Confira a mudança de horário de verão.'

// Process membership changes after a complete replacement of grants. A temporary
// DELETE during role editing must not cancel lessons that are still authorized.
export function reconcileCalendar(db: DatabaseSync, member: string) {
  db.prepare(
    `UPDATE calendar_events SET status='cancelled',revision=revision+1
 WHERE member=? AND finish>? AND ${active} AND NOT EXISTS(
 SELECT 1 FROM permissions p WHERE p.member=calendar_events.member AND p.student=calendar_events.student
 AND p.role IN ('edit','publish'))`,
  ).run(member, Date.now())
}
const select = `SELECT c.*,COALESCE(json_extract(t.data,'$.trainer.name'),'Professor removido') AS instructor
 FROM calendar_events c LEFT JOIN owners t ON t.id=c.teacher`
function display({ start, finish, zone, status, instructor }: Row & { instructor: string }): Occurrence {
  return { start, finish, zone, status, teacher: instructor }
}
function entry(row: Row & { instructor: string }): Appointment {
  const { id, student, member, series, step, revision } = row
  return {
    id,
    student,
    member,
    series,
    step,
    revision,
    ...display(row),
    minutes: (row.finish - row.start) / 60000,
    local: Temporal.Instant.fromEpochMilliseconds(row.start)
      .toZonedDateTimeISO(row.zone)
      .toPlainDateTime()
      .toString({ smallestUnit: 'minute' }),
  }
}
export function upcoming(db: DatabaseSync, owner: string, student: string) {
  // Slots are at least a minute long and cannot overlap. Include at most
  // one lesson in progress and sixty starts in the next hour. The dashboard
  // only needs the start times of extra lessons to invalidate stale alerts.
  const now = Date.now()
  const rows = db
    .prepare(
      select + ` WHERE c.owner=? AND c.student=? AND c.finish>? AND c.${active} ORDER BY c.start LIMIT 61`,
    )
    .all(owner, student, now) as unknown as (Row & { instructor: string })[]
  return {
    appointments: rows.slice(0, 10).map(display),
    additionalLessonStarts: rows
      .slice(10)
      .filter((row) => row.start <= now + 3600000)
      .map((row) => row.start),
  }
}
export function calendar(
  app: Express,
  db: DatabaseSync,
  requireOwner: (req: Request) => Actor,
  fail: Fail,
) {
  db.exec(`
 CREATE TABLE IF NOT EXISTS calendar_events(
   id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
   student TEXT NOT NULL,teacher TEXT REFERENCES owners(id) ON DELETE SET NULL,member TEXT REFERENCES members(id) ON DELETE SET NULL,
   series TEXT NOT NULL, step INTEGER NOT NULL, start INTEGER NOT NULL, finish INTEGER NOT NULL,
   zone TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'scheduled',revision INTEGER NOT NULL DEFAULT 1,
   CHECK(finish>start), UNIQUE(series,step)
 );
 CREATE INDEX IF NOT EXISTS calendar_by_student ON calendar_events(owner,student,start,finish);
 CREATE INDEX IF NOT EXISTS calendar_by_teacher ON calendar_events(teacher,start,finish);
 CREATE INDEX IF NOT EXISTS calendar_by_member ON calendar_events(member);
 CREATE TRIGGER IF NOT EXISTS calendar_member_deleted BEFORE DELETE ON members BEGIN
  UPDATE calendar_events SET status='cancelled',revision=revision+1
   WHERE member=OLD.id AND finish>unixepoch('subsec')*1000 AND ${active};
 END;`)
  const day = 86400000
  const purge = () => db.prepare('DELETE FROM calendar_events WHERE finish<?').run(Date.now() - 365 * day)
  purge()
  setInterval(purge, day).unref()
  const route = '/api/calendar/:workspace'
  function authorize(req: Request) {
    const actor = requireOwner(req)
    if (actor.id !== req.params.workspace) fail(403, 'Entre na conta correspondente.')
    return { owner: actor.id, data: JSON.parse(actor.data) as Workspace }
  }
  function transaction<T>(fn: () => T): T {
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
  function teacher(actor: ReturnType<typeof authorize>, slot: Slot) {
    if (!actor.data.students.some((s) => s.id === slot.student)) fail(404, 'Aluno indisponível.')
    if (slot.member === null) return actor.owner
    const record = db
      .prepare(
        `SELECT m.teacher FROM members m JOIN permissions p ON m.id=p.member
  WHERE m.id=? AND m.owner=? AND p.student=? AND p.role IN ('edit','publish') AND m.teacher IS NOT NULL`,
      )
      .get(slot.member, actor.owner, slot.student)
    if (!record) fail(403, unavailable)
    return String(record.teacher)
  }
  function startFor(slot: Slot, days: number) {
    try {
      const local = Temporal.PlainDateTime.from(slot.local).add({ days })
      return local.toZonedDateTime(slot.zone, { disambiguation: 'reject' }).epochMilliseconds
    } catch {
      return fail(400, timeError)
    }
  }
  function available(owner: string, instructor: string, student: string, start: number, finish: number) {
    if (start <= Date.now()) fail(400, 'Escolha um horário futuro.')
    const clash = db
      .prepare(
        `SELECT 1 FROM calendar_events WHERE status<>'cancelled'
   AND start<? AND finish>? AND (teacher=? OR (owner=? AND student=?)) LIMIT 1`,
      )
      .get(finish, start, instructor, owner, student)
    if (clash) fail(409, 'O aluno ou o professor já tem uma aula nesse horário. Escolha outro intervalo.')
  }
  const record = (id: string) =>
    entry(db.prepare(select + ' WHERE c.id=?').get(id) as unknown as Row & { instructor: string })
  app.get(route, (req, res) => {
    const { owner } = authorize(req)
    const events = (
      db.prepare(select + ' WHERE c.owner=? ORDER BY c.start').all(owner) as unknown as (Row & {
        instructor: string
      })[]
    ).map(entry)
    const teachers: Schedule['teachers'] = []
    for (const m of db
      .prepare(
        `SELECT m.id,json_extract(t.data,'$.trainer.name') name,p.student
     FROM members m JOIN owners t ON m.teacher=t.id JOIN permissions p ON m.id=p.member
     WHERE m.owner=? AND p.role IN ('edit','publish') ORDER BY m.id`,
      )
      .all(owner)) {
      const current = teachers.find((t) => t.id === m.id)
      if (current) current.students.push(String(m.student))
      else teachers.push({ id: String(m.id), name: String(m.name), students: [String(m.student)] })
    }
    // Read-only view for the currently assigned teacher. Revoked memberships
    // and unrelated students cannot be looked up through this route.
    const assigned: Schedule['assigned'] = []
    const studios = new Map<string, Workspace>()
    for (const r of db
      .prepare(
        select +
          ` JOIN members m ON m.id=c.member AND c.teacher=m.teacher AND m.owner=c.owner
    JOIN permissions p ON m.id=p.member AND p.student=c.student
    WHERE m.teacher=? AND p.role IN ('edit','publish') ORDER BY c.start`,
      )
      .all(owner) as unknown as (Row & { instructor: string })[]) {
      if (!studios.has(r.owner))
        studios.set(
          r.owner,
          JSON.parse(String(db.prepare('SELECT data FROM owners WHERE id=?').get(r.owner)?.data)),
        )
      const studio = studios.get(r.owner)!
      const pupil = studio.students.find((s) => s.id === r.student)
      if (pupil) assigned.push({ ...display(r), name: pupil.name, studio: studio.trainer.name })
    }
    res.json({ events, teachers, assigned } satisfies Schedule)
  })

  app.post(route, (req, res) => {
    const events = transaction(() => {
      const actor = authorize(req)
      const slot = booking.parse(req.body)
      const person = teacher(actor, slot)
      const first = startFor(slot, 0)
      const localDay = slot.local.slice(0, 10)
      if (slot.until && slot.until < localDay) fail(400, 'Escolha a data final a partir da primeira aula.')
      const series = randomUUID(),
        events: Appointment[] = []
      for (let step = 0; ; step++) {
        if (
          step > 0 &&
          (!slot.until || Temporal.PlainDate.from(localDay).add({ weeks: step }).toString() > slot.until)
        )
          break
        if (step >= 104) fail(400, 'Divida a série em períodos de até 104 aulas.')
        const start = step === 0 ? first : startFor(slot, step * 7)
        const finish = start + slot.minutes * 60000
        available(actor.owner, person, slot.student, start, finish)
        const id = randomUUID()
        db.prepare(
          `INSERT INTO calendar_events(id,owner,student,teacher,member,series,step,start,finish,zone)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
        ).run(id, actor.owner, slot.student, person, slot.member, series, step, start, finish, slot.zone)
        events.push(record(id))
      }
      return events
    })
    res.json({ events })
  })
  app.patch(route + '/:id', (req, res) => {
    const events = transaction(() => {
      const actor = authorize(req)
      const update = change.parse(req.body)
      const focus = db
        .prepare('SELECT * FROM calendar_events WHERE id=? AND owner=?')
        .get(String(req.params.id), actor.owner) as Row | undefined
      if (!focus) fail(404, 'Aula indisponível.')
      if (focus.revision !== update.revision || focus.status === 'cancelled') fail(409, stale)
      if (!actor.data.students.some((s) => s.id === focus.student)) fail(404, 'Aluno indisponível.')
      const now = Date.now()
      if (update.action === 'attend' || update.action === 'absent') {
        if (focus.start > now || (update.action === 'absent' && focus.finish > now))
          fail(409, 'A aula ainda não ocorreu.')
        db.prepare('UPDATE calendar_events SET status=?,revision=revision+1 WHERE id=?').run(
          update.action === 'attend' ? 'attended' : 'absent',
          focus.id,
        )
        return [record(focus.id)]
      }
      if (focus.start <= now) fail(409, 'Só é possível alterar uma aula futura.')
      if (update.action === 'confirm') {
        db.prepare("UPDATE calendar_events SET status='confirmed',revision=revision+1 WHERE id=?").run(
          focus.id,
        )
        return [record(focus.id)]
      }
      const affected =
        update.scope === 'one'
          ? [focus]
          : (db
              .prepare(
                `SELECT * FROM calendar_events
    WHERE owner=? AND series=? AND start>=? AND ${active} ORDER BY start`,
              )
              .all(actor.owner, focus.series, focus.start) as unknown as Row[])
      if (update.scope === 'future') {
        // The form keeps a snapshot from when it opened. Avoid overwriting a
        // concurrent edit, cancellation or confirmation later in the series.
        const expected = new Map(update.expected?.map((e) => [e.id, e.revision]))
        if (expected.size !== affected.length || affected.some((r) => expected.get(r.id) !== r.revision))
          fail(409, stale)
      }
      if (update.action === 'cancel') {
        for (const r of affected)
          db.prepare("UPDATE calendar_events SET status='cancelled',revision=revision+1 WHERE id=?").run(
            r.id,
          )
        return affected.map((r) => record(r.id))
      }
      if (update.action !== 'move' || update.student !== focus.student)
        fail(400, 'Confira o aluno da aula.')
      const person = teacher(actor, update)
      // Release only this transaction's old time slots. A clash on any new
      // occurrence rolls the entire batch back, including confirmations.
      for (const r of affected)
        db.prepare("UPDATE calendar_events SET status='cancelled' WHERE id=?").run(r.id)
      const dayOf = (row: Row) =>
        Temporal.Instant.fromEpochMilliseconds(row.start).toZonedDateTimeISO(focus.zone).toPlainDate()
      const initial = dayOf(focus)
      return affected.map((r) => {
        const start = startFor(update, initial.until(dayOf(r)).days),
          finish = start + update.minutes * 60000
        available(actor.owner, person, focus.student, start, finish)
        db.prepare(
          `UPDATE calendar_events SET teacher=?,member=?,start=?,finish=?,zone=?,status='scheduled',revision=revision+1 WHERE id=?`,
        ).run(person, update.member, start, finish, update.zone, r.id)
        return record(r.id)
      })
    })
    res.json({ events })
  })
}
