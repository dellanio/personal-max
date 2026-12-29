import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { request } from 'node:http'
import { unzipSync, strFromU8 } from 'fflate'
import { client, launch } from './fixture.ts'
import { domainRegistry } from '../server/domains.ts'

const target = 'entrega.personal.example'
const host = 'treino.estudio.example'
const official = 'https://app.personal.example'
const day = 86400000
const fail = (status: number, message: string): never => {
  throw Object.assign(new Error(message), { status })
}
function lab(allowed = [host]) {
  const db = new DatabaseSync(':memory:')
  db.exec(`PRAGMA foreign_keys=ON;
 CREATE TABLE owners(id TEXT PRIMARY KEY);
 INSERT INTO owners VALUES('a'),('b');
 CREATE TABLE links(token TEXT UNIQUE,owner TEXT,student TEXT,version INTEGER);
 CREATE TABLE suspended_versions(version INTEGER PRIMARY KEY);
 INSERT INTO links VALUES('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa','a','aluno1',1),('bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb','b','aluno2',2);`)
  let now = Date.UTC(2026, 11, 29)
  const env = {
    txt: ['incorreto'],
    destination: target,
    expires: now + day * 10,
    delay: Promise.resolve(),
    tls: 0,
  }
  const registry = domainRegistry(
    db,
    {
      origin: official,
      target,
      now: () => now,
      provider: {
        txt: async (name) => {
          assert.ok(allowed.some((h) => name === '_personal-max.' + h))
          await env.delay
          return env.txt
        },
        destination: async (name) => {
          assert.ok(allowed.includes(name))
          return env.destination
        },
        certificate: async (name, to) => {
          assert.ok(allowed.includes(name))
          assert.equal(to, target)
          env.tls++
          return env.expires
        },
      },
    },
    fail,
  )
  return { db, env, registry, advance: (ms: number) => (now += ms) }
}
test('Titularidade, colisão de subdomínio, TXT, CNAME e certificado antes de ativar', async (t) => {
  const { db, registry: r, env } = lab()
  t.after(() => db.close())
  for (const invalid of [
    ['a'.repeat(62), 'b'.repeat(61), 'c'.repeat(61), 'd'.repeat(61), 'br'].join('.'),
    'estudio.example',
    'app.personal.example',
    'x.app.personal.example',
    '127.0.0.1',
    'app.localhost',
    'https://site.a.test',
    'a.b.example:443',
    'a..b.example',
    '*.a.example',
    target,
  ]) {
    assert.throws(() => r.register('a', invalid), { status: 400 })
  }
  const a = r.register('a', host.toUpperCase())
  assert.equal(a.status, 'pending')
  assert.equal(a.host, host)
  assert.throws(() => r.register('b', host), { status: 409 })
  assert.throws(() => r.revoke('b', a.id), { status: 404 })
  await assert.rejects(r.verify('b', a.id), { status: 404 })
  assert.equal((await r.verify('a', a.id)).status, 'pending')
  assert.equal(env.tls, 0)
  env.txt = [a.challenge]
  env.destination = 'outra.example'
  assert.equal((await r.verify('a', a.id)).status, 'verified')
  assert.equal(env.tls, 0)
  env.destination = target
  env.expires = 0
  assert.equal((await r.verify('a', a.id)).status, 'verified')
  env.expires = Date.UTC(2027, 0, 2)
  assert.equal((await r.verify('a', a.id)).status, 'active')
  assert.equal(r.current('b'), null)
  const key = 'a'.repeat(32)
  assert.throws(() => r.alias('a', 'b'.repeat(32)), { status: 404 })
  const alias = r.alias('a', key)
  assert.equal(new URL(alias).origin, 'https://' + host)
  assert.ok(!alias.includes(key))
  assert.equal(r.alias('a', key), alias)
  assert.equal(r.resolve(host, new URL(alias).pathname), official + '/t/' + key)
  assert.equal(r.resolve(host, '/t/' + key), null)
  assert.equal(r.resolve('outra.estudio.example', new URL(alias).pathname), null)
  env.txt = []
  await r.monitor()
  assert.equal(r.current('a')?.status, 'suspended')
  assert.equal(r.resolve(host, new URL(alias).pathname), null)
  env.txt = [a.challenge]
  await r.verify('a', a.id)
  assert.notEqual(r.alias('a', key), alias)
  assert.equal(r.revoke('a', a.id).status, 'revoked')
  assert.equal(r.resolve(host, new URL(alias).pathname), null)
  assert.equal(r.register('b', host).status, 'pending')
})
test('Expiração do desafio, do certificado e revogação durante a verificação', async (t) => {
  const { db, registry: r, env, advance } = lab()
  t.after(() => db.close())
  const a = r.register('a', host)
  env.txt = [a.challenge]
  advance(day + 1)
  await assert.rejects(r.verify('a', a.id), { status: 410 })
  const b = r.register('b', host)
  env.txt = [b.challenge]
  env.expires = advance(0) + 5000
  await r.verify('b', b.id)
  const key = 'b'.repeat(32)
  const alias = r.alias('b', key)
  advance(5001)
  assert.equal(r.resolve(host, new URL(alias).pathname), null)
  assert.equal(r.current('b')?.status, 'suspended')
  let unlock!: () => void
  env.delay = new Promise<void>((resolve) => (unlock = resolve))
  env.expires = advance(day)
  const verifying = r.verify('b', b.id)
  r.revoke('b', b.id)
  const c = r.register('a', host)
  unlock()
  await assert.rejects(verifying, { status: 409 })
  assert.equal(r.current('a')?.id, c.id)
  assert.equal(r.current('a')?.status, 'pending')
})
function hit(url: string, host: string, path: string, method = 'GET') {
  return new Promise<{ status: number; headers: import('node:http').IncomingHttpHeaders }>(
    (resolve, reject) => {
      const req = request(
        url + path,
        {
          headers: { Host: host, 'X-Forwarded-Host': 'app.personal.example', cookie: 'pm_session=falso' },
          method,
        },
        (res) => {
          res.resume()
          resolve({ status: res.statusCode!, headers: res.headers })
        },
      )
      req.on('error', reject)
      req.end()
    },
  )
}
test('Host de entrega só resolve o atalho do titular. Link canônico sobrevive à revogação.', async (t) => {
  const origin = 'https://localhost:4016'
  const { url, folder, stop } = await launch(4016, { PUBLIC_ORIGIN: origin, CUSTOM_DOMAIN_TARGET: target })
  t.after(stop)
  const db = new DatabaseSync(folder + '/personal.sqlite')
  t.after(() => db.close())
  const a = client(url),
    b = client(url)
  await a('register', { email: 'trainer@example.org', name: 'Joana', password: 'senha de teste longa' })
  await b('demo', {})
  const { workspaceId, revision } = await a('workspace')
  const { data } = await b('workspace')
  const next = await a('workspace', { data, revision, workspaceId }, 200, 'PUT')
  const student = data.students[0]
  const link = await a('publication/publish', {
    workspaceId,
    revision: next.revision,
    student: student.id,
    block: student.weeks[0].blocks[0].id,
    previous: 0,
  })
  const route = 'domains/' + workspaceId
  await b(route, undefined, 403)
  const before = await a('privacy/' + workspaceId)
  const pending = await a(route, { host })
  await a(
    'privacy/' + workspaceId,
    {
      current: 'senha de teste longa',
      email: 'trainer@example.org',
      confirm: true,
      confirmation: before.confirmation,
    },
    409,
    'DELETE',
  )
  assert.equal((await a('privacy/' + workspaceId)).impact.domains, 1)
  await b(route + '/revoke', { id: pending.id }, 403)
  await a(route + '/alias', { token: link.token }, 409)
  db.prepare("UPDATE delivery_domains SET status='active',checked=?,validUntil=? WHERE owner=?").run(
    Date.now(),
    Date.now() + day,
    workspaceId,
  )
  const initialImpact = await a('privacy/' + workspaceId)
  const { url: secondary } = await a(route + '/alias', { token: link.token })
  const nextImpact = await a('privacy/' + workspaceId)
  assert.equal(nextImpact.impact.aliases, 1)
  assert.notEqual(nextImpact.confirmation, initialImpact.confirmation)
  const short = new URL(secondary).pathname
  const landing = await hit(url, host, short)
  assert.equal(landing.status, 302)
  assert.equal(landing.headers.location, origin + '/t/' + link.token)
  assert.equal(landing.headers['set-cookie'], undefined)
  assert.equal(landing.headers['cache-control'], 'no-store')
  assert.match(landing.headers.vary!, /Host/)
  assert.equal(landing.headers['referrer-policy'], 'no-referrer')
  for (const path of [
    '/',
    '/portal',
    '/api/workspace',
    '/api/portal/home',
    '/sw.js',
    '/t/' + link.token,
    '/api/t/' + link.token,
    short + '?x=1',
  ]) {
    assert.ok([404, 421].includes((await hit(url, host, path)).status), path)
  }
  assert.ok([404, 421].includes((await hit(url, host, short, 'POST')).status))
  assert.equal((await hit(url, 'fake.estudio.example', '/')).status, 421)
  assert.equal((await hit(url, '127.0.0.1:4016', '/api/health')).status, 200)
  assert.equal((await hit(url, '127.0.0.1:4016', '/api/workspace')).status, 421)
  // The alternate host cannot serve APIs or point to a suspended prescription.
  for (const name of ['events', 'connect-events']) {
    assert.equal((await hit(url, host, '/api/billing/' + name, 'POST')).status, 404)
  }
  const choices = 'restrictions/' + workspaceId + '/' + student.id
  const targetExercise = student.weeks[0].blocks[0].rows[0].exercise
  const rules = [
    { target: targetExercise, kind: 'exercise', reason: '', timeZone: 'America/Sao_Paulo', until: '' },
  ]
  const suspension = await a(choices, { revision: 0, rules }, 200, 'PUT')
  assert.equal(suspension.suspended, 1)
  await a('t/' + link.token, undefined, 423)
  const blocked = await hit(url, host, short)
  assert.equal(blocked.status, 404)
  assert.equal(blocked.headers.location, undefined)
  await a(route + '/alias', { token: link.token }, 404)
  await a(choices, { revision: 1, rules: [] }, 200, 'PUT')
  assert.equal((await hit(url, host, short)).status, 404, 'Retirar a exclusão não republica a ficha.')
  const published = await a('publication/publish', {
    workspaceId,
    revision: next.revision,
    student: student.id,
    block: student.weeks[0].blocks[0].id,
    previous: link.version,
  })
  assert.equal(published.token, link.token)
  assert.equal((await hit(url, host, short)).headers.location, origin + '/t/' + link.token)
  const password = 'senha de teste longa',
    email = 'trainer@example.org'
  const headers = { 'Content-Type': 'application/json', 'X-Personal-Max': '1' }
  const session = await fetch(url + '/api/login', {
    method: 'POST',
    headers,
    body: JSON.stringify({ email, password }),
  })
  const cookie = session.headers.get('set-cookie')!.split(';')[0]
  const response = await fetch(url + '/api/privacy/' + workspaceId + '/export', {
    method: 'POST',
    headers: { ...headers, cookie },
    body: JSON.stringify({
      scope: 'account',
      current: password,
      revision: (await a('workspace')).revision,
      files: false,
      photos: false,
    }),
  })
  assert.equal(response.status, 200)
  const archive = unzipSync(new Uint8Array(await response.arrayBuffer()))
  assert.ok(archive['dominios.json'])
  const contents = strFromU8(archive['dominios.json'])
  assert.equal(JSON.parse(contents)[0].host, host)
  assert.ok(!contents.includes(pending.challenge) && !contents.includes(short.slice(3)))
  await a(route + '/revoke', { id: pending.id })
  assert.equal((await hit(url, host, short)).status, 421)
  assert.ok((await a('t/' + link.token)).sheet)
  assert.equal(db.prepare('SELECT count(*) n FROM delivery_aliases').get()?.n, 0)
  await a(
    'privacy/' + workspaceId,
    {
      email,
      current: password,
      confirmation: (await a('privacy/' + workspaceId)).confirmation,
      confirm: true,
    },
    200,
    'DELETE',
  )
  assert.equal(db.prepare('SELECT count(*) n FROM delivery_domains').get()?.n, 0)
})

test('Atalhos deixam de funcionar após perder o link, a confirmação recente ou o destino', async (t) => {
  const { db, registry: r, env, advance } = lab()
  t.after(() => db.close())
  const a = r.register('a', host),
    key = 'a'.repeat(32)
  env.txt = [a.challenge]
  await r.verify('a', a.id)
  const old = new URL(r.alias('a', key)).pathname
  db.prepare('DELETE FROM links WHERE token=?').run(key)
  assert.equal(r.resolve(host, old), null)
  db.prepare("INSERT INTO links VALUES(?,'a','aluno1',3)").run(key)
  const fresh = new URL(r.alias('a', key)).pathname
  assert.notEqual(old, fresh)
  advance(3600000)
  assert.equal(r.resolve(host, fresh), null)
  assert.equal(r.current('a')?.status, 'suspended')
  await r.verify('a', a.id)
  assert.equal(r.current('a')?.status, 'active')
  env.destination = 'outro.personal.example'
  await r.monitor()
  assert.equal(r.current('a')?.status, 'suspended')
  advance(8 * day)
  assert.equal(r.current('a'), null)
})
test('Vencimento ou encerramento da sessão no meio da confirmação não ativa o host', async (t) => {
  const { db, registry: r, env, advance } = lab()
  t.after(() => db.close())
  const a = r.register('a', host)
  env.txt = [a.challenge]
  let authenticated = true
  const request = r.verify('a', a.id, () => {
    if (!authenticated) fail(401, 'expired')
  })
  authenticated = false
  await assert.rejects(request, { status: 401 })
  const second = r.verify('a', a.id)
  advance(day + 1)
  await assert.rejects(second, { status: 410 })
  assert.equal(r.current('a'), null)
})

test('Renovar o TLS diretamente invalida o atalho antigo, mesmo sem abrir o painel', async (t) => {
  const { db, registry: r, env, advance } = lab()
  t.after(() => db.close())
  const d = r.register('a', host)
  const key = 'a'.repeat(32)
  env.txt = [d.challenge]
  env.expires = advance(0) + 1000
  await r.verify('a', d.id)
  const path = new URL(r.alias('a', key)).pathname
  advance(1001)
  assert.equal(r.resolve(host, path), null)
  env.expires = advance(0) + day
  await r.verify('a', d.id)
  assert.equal(r.resolve(host, path), null)
  const next = new URL(r.alias('a', key)).pathname
  assert.notEqual(path, next)
  const check = r.verify('a', d.id)
  advance(3600001)
  await assert.rejects(check, { status: 409 })
  assert.equal(r.resolve(host, next), null)
  advance(7 * day + 1)
  await assert.rejects(r.verify('a', d.id), (e) => [404, 410].includes((e as { status: number }).status))
  assert.equal(r.register('b', host).status, 'pending')
})
test('O monitor sinaliza falha na persistência e bloqueia uma entrega sem TXT', async (t) => {
  const { db, registry: r, env } = lab()
  t.after(() => db.close())
  const d = r.register('a', host),
    key = 'a'.repeat(32)
  env.txt = [d.challenge]
  await r.verify('a', d.id)
  const path = new URL(r.alias('a', key)).pathname
  db.exec(`CREATE TRIGGER block_suspend BEFORE UPDATE ON delivery_domains WHEN NEW.status='suspended'
 BEGIN SELECT RAISE(ABORT,'falha no banco'); END;`)
  env.txt = []
  await assert.rejects(r.monitor(), /falha no banco/)
  assert.equal(r.resolve(host, path), null)
  assert.throws(() => r.alias('a', key))
  db.exec('DROP TRIGGER block_suspend')
  env.txt = [d.challenge]
  await r.verify('a', d.id)
  assert.equal(r.resolve(host, path), null)
  assert.notEqual(new URL(r.alias('a', key)).pathname, path)
})

test('Falha isolada na suspensão não impede verificar a próxima conta', async (t) => {
  const second = 'treino.outro.example'
  const { db, registry: r, env, advance } = lab([host, second])
  t.after(() => db.close())
  const a = r.register('a', host),
    b = r.register('b', second)
  env.txt = [a.challenge]
  await r.verify('a', a.id)
  advance(500)
  env.txt = [b.challenge]
  await r.verify('b', b.id)
  const alias = new URL(r.alias('b', 'b'.repeat(32))).pathname
  assert.ok(r.resolve(second, alias))
  db.exec(`CREATE TRIGGER block_one BEFORE UPDATE ON delivery_domains
 WHEN NEW.status='suspended' AND NEW.owner='a'
 BEGIN SELECT RAISE(ABORT,'primeira conta'); END;`)
  env.txt = []
  await assert.rejects(r.monitor(), /primeira conta/)
  assert.equal(r.resolve(second, alias), null)
  assert.equal(r.current('b')?.status, 'suspended')
})

for (const failure of ['TXT', 'CNAME', 'TLS']) {
  test('Falha de ' + failure + ' suspende a entrega mesmo após perder a sessão', async (t) => {
    const { db, registry: r, env } = lab()
    t.after(() => db.close())
    const d = r.register('a', host)
    env.txt = [d.challenge]
    await r.verify('a', d.id)
    const path = new URL(r.alias('a', 'a'.repeat(32))).pathname
    assert.ok(r.resolve(host, path))
    if (failure === 'TXT') env.txt = []
    if (failure === 'CNAME') env.destination = 'outro.personal.example'
    if (failure === 'TLS') env.expires = 0
    let authenticated = true
    const attempt = r.verify('a', d.id, () => {
      if (!authenticated) fail(401, 'Sessão encerrada')
    })
    authenticated = false
    await assert.rejects(attempt, { status: 401 })
    assert.equal(r.resolve(host, path), null)
    assert.equal(r.current('a')?.status, 'suspended')
    assert.equal(db.prepare('SELECT count(*) n FROM delivery_aliases').get()?.n, 0)
  })
}

for (const revoke of [false, true]) {
  test(
    'Falha atrasada não afeta ' + (revoke ? 'novo cadastro após revogação' : 'verificação mais recente'),
    async (t) => {
      const { db, registry: r, env } = lab()
      t.after(() => db.close())
      const d = r.register('a', host)
      env.txt = [d.challenge]
      await r.verify('a', d.id)
      let resume!: () => void
      env.delay = new Promise<void>((resolve) => (resume = resolve))
      let authenticated = true
      const attempt = r.verify('a', d.id, () => {
        if (!authenticated) fail(401, 'Sessão encerrada')
      })
      authenticated = false
      if (revoke) r.revoke('a', d.id)
      const current = revoke ? r.register('a', host) : d
      env.delay = Promise.resolve()
      env.txt = [current.challenge]
      await r.verify('a', current.id)
      const path = new URL(r.alias('a', 'a'.repeat(32))).pathname
      env.txt = []
      resume()
      await assert.rejects(attempt, (error) => [401, 409].includes((error as { status: number }).status))
      assert.equal(r.resolve(host, path), official + '/t/' + 'a'.repeat(32))
      assert.equal(r.current('a')?.status, 'active')
    },
  )
}
