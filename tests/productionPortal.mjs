// Production API behind a loopback-only TLS proxy. Only the disposable test certificate is trusted.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer, request as secure } from 'node:https'
import { request as plain } from 'node:http'
import { launch } from './fixture.ts'
import { mailbox } from './mailbox.mjs'
import { seed } from '../server/seed.ts'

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
  const saved = await send('workspace', { workspaceId, revision, data }, 200, 'PUT')
  const { token } = await send('publication/publish', {
    workspaceId,
    student,
    block: block.id,
    revision: saved.revision,
    previous: 0,
  })
  return { token, route: 'student-access/' + workspaceId + '/' + student }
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
    pupil = session(origin, 'portal'),
    guest = session(origin)
  assert.deepEqual(await guest('health'), { ok: true })
  const a = await setup(owner, 'a@example.org', 'Fluxo A')
  const b = await setup(other, 'b@example.org', 'Fluxo B')
  const email = 'aluna@example.org'
  const invite = await owner(a.route, { email, previous: null })
  const input = { email, invite: invite.invite }
  await pupil('portal/code', input)
  await pupil('portal/confirm', { ...input, code: await smtp.code(0, email) })
  const page = await pupil('portal/home')
  assert.deepEqual(
    page.links.map((l) => l.title),
    ['Fluxo A'],
  )
  const first = (await guest('t/' + a.token)).sheet
  const second = (await guest('t/' + b.token)).sheet
  assert.equal(first.student.name, second.student.name)
  assert.equal(second.block.title, 'Fluxo B')
  await guest('portal/home', undefined, 401)
  await other(a.route, undefined, 404)
  const renewed = await owner(a.route, { email, previous: invite.id })
  await pupil('portal/home', undefined, 401)
  await owner(a.route, { previous: renewed.id }, 200, 'DELETE')
  assert.equal((await guest('t/' + a.token)).sheet.block.title, 'Fluxo A')
  console.log(
    'OK · HTTPS e STARTTLS locais, cookies seguros, cabeçalhos privados, homônimos, sessão antiga e publicação independente',
  )
} finally {
  await app?.stop()
  if (proxy.listening) await new Promise((resolve) => proxy.close(resolve))
  await smtp.stop()
}
