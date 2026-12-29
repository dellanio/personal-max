import { reconcileCalendar } from './calendar.ts'
import { createHash } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import type { Express, Request } from 'express'
import { z } from 'zod'
import { id, rowExercises, type Workspace, type Student, type Week } from '../src/model.ts'
import { roles, type Grant, type Role } from '../src/studios.ts'
import { archived, catalog } from '../src/catalog.ts'
import type { restrictions } from './restrictions.ts'
import { account, workspace } from './schema.ts'

const student = workspace.shape.students.element.shape
const grantsSchema = z.array(z.strictObject({ student: student.id, role: z.enum(roles) })).min(1)
const edit = z.strictObject({ version: z.number().int().positive(), grants: grantsSchema })
const digest = (s: string) => createHash('sha256').update(s).digest('hex')
const stamp = ({ id, name, goal, level, weeks }: Student) =>
  digest(JSON.stringify({ id, name, goal, level, weeks }))
const exercises = (weeks: Week[]) =>
  new Set(weeks.flatMap((w) => w.blocks.flatMap((b) => b.rows.flatMap(rowExercises))))
type User = { id: string; email: string; data: string }
type Fail = (code: number, message: string) => never
export function studios(
  app: Express,
  db: DatabaseSync,
  requireOwner: (req: Request) => User,
  token: () => string,
  fail: Fail,
  onDraft: (owner: string) => void,
  limits: ReturnType<typeof restrictions>,
) {
  db.exec(`
 CREATE TABLE IF NOT EXISTS studios(owner TEXT PRIMARY KEY REFERENCES owners(id),name TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS members(id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES studios(owner),
 email TEXT NOT NULL, teacher TEXT REFERENCES owners(id),secret TEXT UNIQUE, expires INTEGER,
 version INTEGER NOT NULL DEFAULT 1,UNIQUE(owner,email));
 CREATE INDEX IF NOT EXISTS teacher_idx ON members(teacher);
 CREATE TABLE IF NOT EXISTS permissions(member TEXT REFERENCES members(id) ON DELETE CASCADE,
 student TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('view','edit','publish')),PRIMARY KEY(member,student));
 CREATE TABLE IF NOT EXISTS team_activity(owner TEXT NOT NULL REFERENCES studios(owner), teacher TEXT NOT NULL REFERENCES owners(id),
 student TEXT NOT NULL, action TEXT NOT NULL, created INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS activity_idx ON team_activity(owner,created);
`)
  function signed(req: Request) {
    const user = requireOwner(req)
    if (!user.email) fail(403, 'Entre em uma conta para usar a equipe.')
    return user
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
  const unavailable = 'Convite inválido, cancelado, vencido ou destinado a outro e-mail.'
  const conflict = 'A equipe mudou. Atualize a lista e tente de novo.'
  const forbidden = 'Seu acesso a este aluno mudou. Reabra a equipe para atualizar.'
  const assignments = db.prepare('SELECT student,role FROM permissions WHERE member=?')
  const profile = db.prepare("SELECT json_extract(data,'$.trainer.name') name FROM owners WHERE id=?")
  app.get('/api/studios', (req, res) => {
    const user = signed(req)
    const name = db.prepare('SELECT name FROM studios WHERE owner=?').get(user.id)?.name || ''
    const members = db
      .prepare('SELECT id,email,version,teacher,expires FROM members WHERE owner=? ORDER BY rowid DESC')
      .all(user.id)
      .map(({ teacher, ...m }) => ({
        ...m,
        name: teacher ? profile.get(teacher)?.name : null,
        grants: assignments.all(m.id),
      }))
    const joined = db
      .prepare(
        'SELECT m.id,s.name,o.data FROM members m JOIN studios s ON m.owner=s.owner JOIN owners o ON o.id=s.owner WHERE m.teacher=? ORDER BY s.name',
      )
      .all(user.id)
      .map(({ id, name, data }) => {
        const w: Workspace = JSON.parse(String(data))
        const access = new Map(assignments.all(id).map((p) => [p.student, p.role]))
        return {
          id,
          name,
          trainer: w.trainer.name,
          students: w.students
            .filter((s) => access.has(s.id))
            .map(({ id, name, goal, level }) => ({ id, name, goal, level, role: access.get(id) })),
        }
      })
    const activity = db
      .prepare(
        "SELECT json_extract(o.data,'$.trainer.name') name,student,action,created FROM team_activity a JOIN owners o ON a.teacher=o.id WHERE a.owner=? ORDER BY a.rowid DESC LIMIT 20",
      )
      .all(user.id)
    res.json({ name, members, joined, activity })
  })
  app.post('/api/studios', (req, res) => {
    const user = signed(req)
    const { name } = z.strictObject({ name: z.string().trim().min(2).max(60) }).parse(req.body)
    db.prepare('INSERT INTO studios VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET name=excluded.name').run(
      user.id,
      name,
    )
    res.json({})
  })
  function setGrants(user: User, member: string, grants: Grant[]) {
    const known = new Set((JSON.parse(user.data) as Workspace).students.map((s) => s.id))
    if (
      grants.some((g) => !known.has(g.student)) ||
      new Set(grants.map((g) => g.student)).size !== grants.length
    )
      fail(400, 'Selecione alunos válidos, sem repetir.')
    db.prepare('DELETE FROM permissions WHERE member=?').run(member)
    const set = db.prepare('INSERT INTO permissions VALUES(?,?,?)')
    for (const g of grants) set.run(member, g.student, g.role)
    reconcileCalendar(db, member)
  }
  app.post('/api/studios/invites', (req, res) => {
    const user = signed(req)
    const { email, grants } = z
      .strictObject({ email: account.shape.email, grants: grantsSchema })
      .parse(req.body)
    if (!db.prepare('SELECT owner FROM studios WHERE owner=?').get(user.id))
      fail(400, 'Crie um estúdio primeiro.')
    if (email === user.email) fail(400, 'Use o e-mail de outro professor.')
    const member = id(),
      code = token(),
      expires = Date.now() + 7 * 86400000
    atomic(() => {
      if (db.prepare('SELECT id FROM members WHERE owner=? AND email=?').get(user.id, email))
        fail(409, 'Esse e-mail já está na equipe ou tem um convite em aberto.')
      db.prepare('INSERT INTO members(id,owner,email,secret,expires) VALUES(?,?,?,?,?)').run(
        member,
        user.id,
        email,
        digest(code),
        expires,
      )
      setGrants(user, member, grants)
    })
    res.json({ code, expires })
  })
  app.post('/api/studios/join', (req, res) => {
    const user = signed(req)
    const { code } = z.strictObject({ code: z.string().trim().min(1).max(80) }).parse(req.body)
    if (
      !db
        .prepare(
          'UPDATE members SET teacher=?,secret=NULL,expires=NULL,version=version+1 WHERE email=? AND secret=? AND expires>? AND teacher IS NULL',
        )
        .run(user.id, user.email, digest(code), Date.now()).changes
    )
      fail(403, unavailable)
    res.json({})
  })
  app.put('/api/studios/members/:member', (req, res) => {
    const user = signed(req)
    const { version, grants } = edit.parse(req.body)
    atomic(() => {
      if (
        !db
          .prepare('UPDATE members SET version=version+1 WHERE owner=? AND id=? AND version=?')
          .run(user.id, req.params.member, version).changes
      )
        fail(409, conflict)
      setGrants(user, req.params.member, grants)
    })
    res.json({})
  })
  app.delete('/api/studios/members/:member', (req, res) => {
    const user = signed(req)
    const { version } = edit.pick({ version: true }).parse(req.body)
    if (
      !db
        .prepare('DELETE FROM members WHERE owner=? AND id=? AND version=?')
        .run(user.id, req.params.member, version).changes
    )
      fail(409, conflict)
    res.json({})
  })
  app.delete('/api/studios/joined/:member', (req, res) => {
    const user = signed(req)
    if (!db.prepare('DELETE FROM members WHERE teacher=? AND id=?').run(user.id, req.params.member).changes)
      fail(409, conflict)
    res.json({})
  })
  function access(req: Request) {
    const actor = signed(req)
    const result = db
      .prepare(
        `SELECT o.id,o.data,p.role FROM members m JOIN owners o ON m.owner=o.id
 JOIN permissions p ON p.member=m.id WHERE m.teacher=? AND m.id=? AND p.student=?`,
      )
      .get(actor.id, String(req.params.member), String(req.params.student)) as
      { id: string; data: string; role: Role } | undefined
    if (!result) fail(403, forbidden)
    const data: Workspace = JSON.parse(result.data)
    const pupil = data.students.find((s) => s.id === req.params.student) ?? fail(403, forbidden)
    return { owner: result.id, teacher: actor.id, data, pupil, role: result.role }
  }
  type Access = ReturnType<typeof access>
  function shared({ owner, data, pupil, role }: Access) {
    const { id, name, goal, level, weeks } = pupil,
      used = exercises(weeks)
    const links = db.prepare('SELECT block,version FROM links WHERE owner=? AND student=?').all(owner, id)
    const custom = data.custom.filter((e) => used.has(e.id))
    const visible = [...catalog, ...archived, ...custom].filter((e) => role !== 'view' || used.has(e.id))
    return {
      id,
      name,
      goal,
      level,
      weeks,
      role,
      stamp: stamp(pupil),
      links: links.map((l) => ({ ...l, suspended: limits.isSuspended(Number(l.version)) })),
      blocked: [...limits.incompatible(owner, id, visible)],
      custom,
    }
  }
  function record({ owner, teacher, pupil }: Access, action: string) {
    db.prepare('INSERT INTO team_activity VALUES(?,?,?,?,?)').run(
      owner,
      teacher,
      pupil.id,
      action,
      Date.now(),
    )
  }
  const path = '/api/studios/joined/:member/students/:student'
  app.get(path, (req, res) => res.json(shared(access(req))))
  const version = z.string().length(64)
  const check = (a: Access, base: string) => {
    if (stamp(a.pupil) !== base)
      fail(409, 'Outro professor alterou a ficha. Reabra o aluno para ver a versão atual.')
  }
  app.put(path, (req, res) => {
    const { weeks, stamp: base } = z.strictObject({ weeks: student.weeks, stamp: version }).parse(req.body)
    let output
    atomic(() => {
      const a = access(req)
      if (a.role === 'view') fail(403, forbidden)
      check(a, base)
      const known = new Set([...catalog, ...archived, ...shared(a).custom].map((e) => e.id))
      if ([...exercises(weeks)].some((e) => !known.has(e))) fail(400, 'Exercício desconhecido.')
      const unique = (items: { id: string }[]) => new Set(items.map((i) => i.id)).size === items.length
      const blocks = weeks.flatMap((w) => w.blocks)
      if (!unique(weeks) || !unique(blocks) || blocks.some((b) => !unique(b.rows)))
        fail(400, 'Identificadores de treino repetidos.')
      if (
        db
          .prepare('SELECT block FROM links WHERE owner=? AND student=?')
          .all(a.owner, a.pupil.id)
          .some((l) => !blocks.some((b) => b.id === l.block))
      )
        fail(409, 'Somente o responsável pode revogar um link ativo.')
      a.pupil.weeks = weeks
      const json = JSON.stringify(a.data)
      if (Buffer.byteLength(json) > 8000000) fail(413, 'Limite de dados do estúdio atingido.')
      db.prepare('UPDATE owners SET data=?,revision=revision+1 WHERE id=?').run(json, a.owner)
      if (blocks.some((b) => b.rows.length)) onDraft(a.owner)
      record(a, 'editou a ficha de')
      output = shared(a)
    })
    res.json(output)
  })
  return {
    path,
    publication(req: Request) {
      const a = access(req)
      if (a.role !== 'publish') fail(403, forbidden)
      const {
        stamp: base,
        block,
        previous,
      } = z
        .strictObject({ stamp: version, block: student.id, previous: z.number().int().nonnegative() })
        .parse(req.body)
      check(a, base)
      return {
        owner: a.owner,
        data: a.data,
        student: a.pupil.id,
        block,
        previous,
        log: () => record(a, 'publicou um treino de'),
      }
    },
    removeStudent(owner: string, id: string) {
      db.prepare('DELETE FROM team_activity WHERE owner=? AND student=?').run(owner, id)
      db.prepare(
        'UPDATE members SET version=version+1 WHERE owner=? AND id IN (SELECT member FROM permissions WHERE student=?)',
      ).run(owner, id)
      db.prepare(
        'DELETE FROM permissions WHERE student=? AND member IN (SELECT id FROM members WHERE owner=?)',
      ).run(id, owner)
      db.prepare(
        'DELETE FROM members WHERE owner=? AND teacher IS NULL AND NOT EXISTS (SELECT 1 FROM permissions WHERE member=members.id)',
      ).run(owner)
    },
  }
}
