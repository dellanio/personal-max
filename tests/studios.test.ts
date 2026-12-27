import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { launch } from './fixture.ts'
import { seed } from '../server/seed.ts'
import { id, week } from '../src/model.ts'

function client(url: string) {
  let cookie = ''
  return async (
    path: string,
    body?: unknown,
    status: number | number[] = 200,
    method = body ? 'POST' : 'GET',
  ) => {
    const res = await fetch(url + '/api/' + path, {
      method,
      headers: { cookie, 'X-Personal-Max': '1', 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const session = res.headers.get('set-cookie')
    if (session) cookie = session.split(';')[0]
    const result = await res.json()
    assert.ok([status].flat().includes(res.status), path + ' ' + res.status + ' ' + (result?.message || ''))
    return result
  }
}
const password = 'palavra segura'
const alice = { name: 'Alice', email: 'alice@example.com', password }
const bob = { name: 'Bob', email: 'bob@example.com', password }
const eve = { name: 'Eve', email: 'eve@example.com', password }
test('Recuperação de acesso e rotação de credenciais', async (t) => {
  const { url, stop, folder } = await launch(3923)
  t.after(stop)
  const db = new DatabaseSync(folder + '/personal.sqlite')
  t.after(() => db.close())
  const a = client(url),
    other = client(url),
    b = client(url)
  const { code } = await a('register', alice)
  const uid = (await a('workspace')).workspaceId
  assert.match(code, /^PM-[\w-]{32}$/)
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM recovery').get()).includes(code))
  await other('login', alice)
  const reset = { email: alice.email, password: 'nova senha', code }
  await b('recover', { ...reset, email: bob.email }, 401)
  await b('recover', { ...reset, code: 'inválido' }, 401)
  assert.equal((await other('workspace')).workspaceId, uid)
  const races = await Promise.all([b('recover', reset, [200, 401]), b('recover', reset, [200, 401])])
  assert.equal(races.filter((x) => x.code).length, 1)
  const rotated = races.find((x) => x.code).code
  assert.notEqual(rotated, code)
  assert.equal(await a('workspace'), null)
  assert.equal(await other('workspace'), null)
  assert.equal((await b('workspace')).workspaceId, uid)
  await other('recover', reset, 401)
  await other('login', alice, 401)
  await other('login', { ...alice, password: reset.password })
  await b('security', { current: alice.password }, 401)
  const changed = await b('security', { current: reset.password, password: 'senha alterada' })
  assert.equal(await other('workspace'), null)
  await other('recover', { ...reset, code: rotated }, 401)
  await a('login', { ...alice, password: 'senha alterada' })
  // Simulate an existing account created before recovery codes.
  db.prepare('DELETE FROM recovery').run()
  await b('recover', { ...reset, code: changed.code }, 401)
  const fresh = await a('security', { current: 'senha alterada' })
  await other('recover', { ...reset, code: fresh.code })
  assert.equal((await other('workspace')).workspaceId, uid)
})
test('Estúdios com isolamento por professor e aluno', async (t) => {
  const { url, stop, folder } = await launch(3924)
  t.after(stop)
  const db = new DatabaseSync(folder + '/personal.sqlite')
  t.after(() => db.close())
  const a = client(url),
    b = client(url),
    e = client(url),
    demo = client(url)
  await demo('studios', undefined, 401)
  await demo('demo', {})
  await demo('studios', undefined, 403)
  await demo('studios', { name: 'teste' }, 403)
  await a('register', alice)
  await b('register', bob)
  await e('register', eve)
  const { workspaceId } = await a('workspace')
  const data = seed(true, alice.name)
  const [one, two, secret] = data.students
  one.phone = '5511911112222'
  one.invoices = [{ id: id(), plan: 'privado', amount: 5000, due: '2026-01-01', paid: '' }]
  data.payment = { method: 'pix', value: 'particular' }
  data.custom = [
    {
      id: id(),
      name: 'restrito',
      kind: 'teste',
      muscle: 'teste',
      equipment: 'teste',
      image: '',
      video: '',
    },
  ]
  await a('workspace', { workspaceId, revision: 1, data }, 200, 'PUT')
  await a('studios', { name: 'Estúdio teste' })
  const grants = [
    { student: one.id, role: 'view' },
    { student: two.id, role: 'edit' },
  ]
  const invite = { email: bob.email, grants }
  await t.test('Convites vinculados, expiração e aceite único', async () => {
    await a('studios/invites', { ...invite, email: alice.email }, 400)
    await a('studios/invites', { ...invite, grants: [grants[0], grants[0]] }, 400)
    await a('studios/invites', { ...invite, grants: [{ student: id(), role: 'edit' }] }, 400)
    const exp = await a('studios/invites', invite)
    db.prepare('UPDATE members SET expires=0').run()
    await b('studios/join', { code: exp.code }, 403)
    const expired = (await a('studios')).members[0]
    await a('studios/members/' + expired.id, { version: 1 }, 200, 'DELETE')
    const { code } = await a('studios/invites', invite)
    assert.ok(!JSON.stringify(db.prepare('SELECT * FROM members').all()).includes(code))
    assert.ok(!JSON.stringify(await a('studios')).includes(code))
    await a('studios/invites', invite, 409)
    await e('studios/join', { code }, 403)
    await b('studios/join', { code })
    await b('studios/join', { code }, 403)
  })
  const info = await b('studios')
  const member = info.joined[0].id
  const memberPath = 'studios/members/' + member
  const base = 'studios/joined/' + member
  const first = base + '/students/' + one.id,
    second = base + '/students/' + two.id
  const plan = await b(first)
  const patch = { weeks: plan.weeks, stamp: plan.stamp }
  const block = one.weeks[0].blocks[0].id
  const pub = { stamp: plan.stamp, block, previous: 0 }
  await t.test('Somente dados de treino e permissões explícitas', async () => {
    assert.equal(info.joined[0].students.length, 2)
    assert.equal(info.members.length, 0)
    for (const s of [
      secret.name,
      secret.id,
      one.phone!,
      'privado',
      'particular',
      'restrito',
      'invoices',
      'photo',
      'templates',
      'token',
    ])
      assert.ok(!JSON.stringify([info, plan]).includes(s), s)
    await e(first, undefined, 403)
    await b(base + '/students/' + secret.id, undefined, 403)
    await b('assessments/' + workspaceId + '/' + one.id, undefined, 404)
    await b(first, patch, 403, 'PUT')
    await b(first + '/publish', pub, 403)
    await b(second + '/publish', pub, 403)
    await b(memberPath, { version: 2, grants }, 409, 'PUT')
    await e(memberPath, { version: 2 }, 409, 'DELETE')
    await a(memberPath, { version: 1, grants }, 409, 'PUT')
    grants[0].role = 'publish'
    await a(memberPath, { version: 2, grants }, 200, 'PUT')
    await b(first, { ...patch, phone: 'xxx' }, 400, 'PUT')
    const invalid = structuredClone(patch)
    invalid.weeks[0].blocks[0].rows[0].exercise = data.custom[0].id
    await b(first, invalid, 400, 'PUT')
  })
  await t.test('Edições de alunos diferentes, conflitos e links ativos', async () => {
    const before = await a('workspace')
    const other = await b(second)
    patch.weeks[0].blocks[0].title = 'Título do professor'
    const edited = await b(first, patch, 200, 'PUT')
    await b(first, patch, 409, 'PUT')
    await a('workspace', before, 409, 'PUT')
    other.weeks[0].blocks[0].note = 'Nova anotação'
    await b(second, { weeks: other.weeks, stamp: other.stamp }, 200, 'PUT')
    await b(first + '/publish', pub, 409)
    const event = { ...pub, stamp: edited.stamp }
    const published = await b(first + '/publish', event)
    await b(first + '/publish', event, 409)
    const sheet = await demo('t/' + published.token)
    assert.equal(sheet.sheet.block.title, 'Título do professor')
    assert.equal(sheet.sheet.trainer.name, alice.name)
    assert.ok(!JSON.stringify(sheet).includes(one.phone!))
    await b(first, { weeks: [week()], stamp: edited.stamp }, 409, 'PUT')
    const current = await a('workspace')
    assert.equal(current.data.students[1].weeks[0].blocks[0].note, 'Nova anotação')
    assert.equal(current.data.students[0].phone, one.phone)
    assert.equal((await a('studios')).activity.length, 3)
    await a('publication/revoke', {
      workspaceId,
      student: one.id,
      block,
      revision: current.revision,
      previous: published.version,
    })
  })
  await t.test('Remoção de aluno elimina as permissões, sem restauração implícita', async () => {
    const current = await a('workspace')
    await a(
      'workspace',
      { ...current, data: { ...current.data, students: current.data.students.slice(1) } },
      200,
      'PUT',
    )
    await b(first, undefined, 403)
    assert.equal((await a('studios')).activity.length, 1)
    await a('workspace', { ...current, revision: current.revision + 1 }, 200, 'PUT')
    await b(first, undefined, 403)
    assert.equal((await b('studios')).joined[0].students.length, 1)
  })
  await t.test('Revogação e saída impedem novas solicitações', async () => {
    const m = (await a('studios')).members[0]
    await a(memberPath, { version: m.version }, 200, 'DELETE')
    await b(second, undefined, 403)
    await b(second, patch, 403, 'PUT')
    const { code } = await a('studios/invites', invite)
    await b('studios/join', { code })
    const path = 'studios/joined/' + (await b('studios')).joined[0].id
    await b(base + '/students/' + one.id, undefined, 403)
    await b(path, {}, 200, 'DELETE')
    await b(path + '/students/' + one.id, undefined, 403)
    assert.equal((await a('studios')).members.length, 0)
  })
})
