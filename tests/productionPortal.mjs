// Production API behind a loopback-only TLS proxy. Only the disposable test certificate is trusted.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer, request as secure } from 'node:https'
import { request as plain } from 'node:http'
import { launch } from './fixture.ts'
import { mailbox } from './mailbox.mjs'
import { seed } from '../server/seed.ts'
import { id, newRow, today } from '../src/model.ts'

const port = 4158
const smtp = await mailbox()
const proxy = createServer(smtp.tls, (req, res) => {
  const upstream = plain(
    {
      hostname: '127.0.0.1',
      port,
      method: req.method,
      path: req.url,
      headers: { ...req.headers, 'x-forwarded-proto': 'https', 'x-real-ip': req.socket.remoteAddress },
    },
    (reply) => {
      res.writeHead(reply.statusCode, reply.headers)
      reply.pipe(res)
    },
  )
  upstream.on('error', () => {
    res.writeHead(502)
    res.end()
  })
  req.pipe(upstream)
})

function session(origin, kind) {
  let cookie = ''
  return async function call(path, body, status = 200, method = body ? 'POST' : 'GET') {
    const payload = body ? JSON.stringify(body) : undefined
    const req = secure(origin + '/api/' + path, {
      method,
      ca: smtp.tls.cert,
      headers: {
        origin,
        'X-Personal-Max': '1',
        'Content-Type': 'application/json',
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
        cookie,
      },
    })
    const response = once(req, 'response')
    req.end(payload)
    const [res] = await response
    assert.equal(res.socket.authorized, true)
    assert.equal(res.headers['strict-transport-security'], 'max-age=31536000')
    assert.equal(res.headers['cache-control'], 'no-store')
    const data = []
    for await (const chunk of res) data.push(chunk)
    assert.equal(res.statusCode, status, path.split('/')[0])
    const next = res.headers['set-cookie']?.[0]
    if (next) {
      assert.match(next, /; Secure/)
      assert.match(next, /; HttpOnly/)
      if (kind === 'portal') {
        assert.match(next, /^pm_portal=/)
        assert.match(next, /; Path=\/api\/portal;/)
        assert.match(next, /; SameSite=Strict/)
      } else {
        assert.equal(kind, 'trainer')
        assert.match(next, /^pm_session=/)
        assert.match(next, /; SameSite=Lax/)
      }
      cookie = next.split(';')[0]
    }
    return JSON.parse(Buffer.concat(data).toString())
  }
}

async function setup(send, email, mark) {
  await send('register', { email, name: 'Profissional de teste', password: 'senha somente de laboratório' })
  const { workspaceId, revision } = await send('workspace')
  const data = seed(true)
  const student = data.students[0].id
  const block = data.students[0].weeks[0].blocks[0]
  block.title = mark
  block.rows = [newRow('73', '1', '12', '', '60')]
  block.rows[0].alternatives = [{ exercise: '75', reps: '8', load: '12,5' }]
  const saved = await send('workspace', { workspaceId, revision, data }, 200, 'PUT')
  const { token, version } = await send('publication/publish', {
    workspaceId,
    student,
    block: block.id,
    revision: saved.revision,
    previous: 0,
  })
  return {
    token,
    version,
    title: mark,
    student: data.students[0].name,
    row: block.rows[0].id,
    route: 'student-access/' + workspaceId + '/' + student,
  }
}

let app
try {
  assert.ok(
    smtp.tls?.cert && smtp.tls?.key,
    'Use o certificado temporário da caixa de teste para o proxy local',
  )
  proxy.listen(0, '127.0.0.1')
  await once(proxy, 'listening')
  const origin = 'https://127.0.0.1:' + proxy.address().port
  app = await launch(port, {
    ...smtp.env,
    NODE_ENV: 'production',
    PUBLIC_ORIGIN: origin,
    PORTAL_PROXY_IP: '127.0.0.1',
  })
  const owner = session(origin, 'trainer'),
    other = session(origin, 'trainer'),
    guest = session(origin)
  assert.deepEqual(await guest('health'), { ok: true })
  const a = await setup(owner, 'a@example.org', 'Fluxo A')
  const b = await setup(other, 'b@example.org', 'Fluxo B')
  const email = 'aluna@example.org'
  async function activate(binding) {
    const device = session(origin, 'portal')
    const input = { email, invite: binding.invite }
    const index = smtp.messages.length
    assert.equal((await device('portal/code', input)).id, binding.id)
    const code = await smtp.code(index, email)
    assert.equal((await device('portal/confirm', { ...input, code })).id, binding.id)
    return device
  }
  const workoutId = id()
  async function verifyPortal(device, binding, publication) {
    const page = await device('portal/home')
    assert.equal(page.id, binding.id)
    assert.equal(page.student, publication.student)
    assert.deepEqual(
      page.links.map(({ token, title }) => ({ token, title })),
      [{ token: publication.token, title: publication.title }],
    )
    const expected = publication === a ? [workoutId] : []
    assert.deepEqual(
      page.logs.map((log) => log.id),
      expected,
    )
    if (publication === a) {
      const [log] = page.logs
      assert.equal(log.sets[0].alternative, '75')
      assert.equal(log.exercises[a.row], '75')
      assert.equal(log.prescribed[a.row].exercise, '73')
    }
  }
  const invite = await owner(a.route, { email, previous: null })
  const pupil = await activate(invite)
  const secondInvite = await other(b.route, { email, previous: null })
  const peer = await activate(secondInvite)
  assert.notEqual(invite.id, secondInvite.id)
  assert.notEqual(a.token, b.token)
  assert.equal(a.student, b.student)
  await guest('t/' + a.token, {
    id: workoutId,
    version: a.version,
    date: today(),
    duration: 60,
    manual: false,
    sets: [{ row: a.row, set: 1, reps: '8', load: '12,5', alternative: '75' }],
  })
  await verifyPortal(pupil, invite, a)
  await verifyPortal(peer, secondInvite, b)
  await pupil('portal/home?binding=' + secondInvite.id, undefined, 401)
  await peer('portal/home?binding=' + invite.id, undefined, 401)
  await verifyPortal(pupil, invite, a)
  await guest('portal/home', undefined, 401)
  await other(a.route, undefined, 404)
  const renewed = await owner(a.route, { email, previous: invite.id })
  assert.notEqual(renewed.id, invite.id)
  await pupil('portal/home', undefined, 401)
  const replacement = await activate(renewed)
  await verifyPortal(replacement, renewed, a)
  await pupil('portal/home', undefined, 401)
  await pupil('portal/home?binding=' + renewed.id, undefined, 401)
  await verifyPortal(peer, secondInvite, b)
  await owner(a.route, { previous: renewed.id }, 200, 'DELETE')
  await replacement('portal/home', undefined, 401)
  await verifyPortal(peer, secondInvite, b)
  for (const published of [a, b]) {
    const { sheet } = await guest('t/' + published.token)
    assert.equal(sheet.student.name, published.student)
    assert.equal(sheet.block.title, published.title)
  }
  await guest('portal/home', undefined, 401)
  console.log(
    'OK · HTTPS e STARTTLS locais, cookies seguros, cabeçalhos privados, históricos de homônimos, substituição de acesso e links independentes',
  )
} finally {
  await app?.stop()
  if (proxy.listening) await new Promise((resolve) => proxy.close(resolve))
  await smtp.stop()
}
