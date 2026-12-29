import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { jsPDF } from 'jspdf'
import { seed } from '../server/seed.ts'
import { launch } from './fixture.ts'
import { mailbox } from './mailbox.mjs'

export const date = (delta = 0) => new Date(Date.now() + delta * 86400000).toISOString().slice(0, 10)
export const password = 'teste local de alimentação'
export const identity = {
  name: 'Profissional Fictícia',
  registration: 'CRN-3 99999',
  verifiedOn: date(-1),
  validUntil: date(100),
}

export function pdf(text = 'Documento privado 101', active = false) {
  const doc = new jsPDF({ compress: true })
  doc.text(text, 12, 18)
  if (active) doc.addJS('void(0)')
  return Buffer.from(doc.output('arraybuffer'))
}

export function upload(
  grant: string,
  previous: number,
  data = pdf(),
  from = date(),
  until = date(15),
  type = 'application/pdf',
) {
  const form = new FormData()
  form.set('grant', grant)
  form.set('previous', String(previous))
  form.set('from', from)
  form.set('until', until)
  form.set('pdf', new Blob([new Uint8Array(data)], { type }), 'documento.pdf')
  return form
}

// The only simulated service besides SMTP. Refuse wrong packet lengths and partial PDFs.
async function scanner() {
  const state = {
    answer: async (_data: Buffer) => 'stream: OK\0',
  }
  const listener = createServer((socket) => {
    let received = Buffer.alloc(0)
    socket.on('error', () => socket.destroy())
    socket.on('data', async (chunk) => {
      received = Buffer.concat([received, Buffer.from(chunk)])
      if (received.length < 14) return
      if (received.subarray(0, 10).toString() !== 'zINSTREAM\0') return socket.destroy()
      const parts = []
      for (let i = 10; i + 4 <= received.length;) {
        const size = received.readUInt32BE(i)
        i += 4
        if (size === 0) {
          const data = Buffer.concat(parts)
          if (
            i !== received.length ||
            data.subarray(0, 5).toString() !== '%PDF-' ||
            !data.subarray(-20).includes('%%EOF')
          )
            return socket.destroy()
          return socket.end(await state.answer(data))
        }
        if (i + size > received.length) return
        parts.push(received.subarray(i, i + size))
        i += size
      }
    })
  })
  listener.listen(0, '127.0.0.1')
  await once(listener, 'listening')
  const address = listener.address()
  assert.ok(address && typeof address === 'object')
  return {
    state,
    port: String(address.port),
    async stop() {
      listener.close()
      await once(listener, 'close')
    },
  }
}

export function session(url: string) {
  let cookie = ''
  const request = async (path: string, body?: unknown, status = 200, method = body ? 'POST' : 'GET') => {
    const multipart = body instanceof FormData
    const result = await fetch(url + '/api/' + path, {
      method,
      headers: {
        cookie,
        'X-Personal-Max': '1',
        ...(!multipart && body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: multipart ? body : JSON.stringify(body),
    })
    const next = result.headers.get('set-cookie')
    if (next) cookie = next.split(';')[0]
    assert.equal(result.status, status, path + ' · HTTP ' + result.status + ', esperado ' + status)
    assert.match(result.headers.get('cache-control')!, /no-store/)
    if (/^application\/(pdf|zip)/.test(result.headers.get('content-type') || '')) {
      assert.match(result.headers.get('content-disposition')!, /^attachment;/)
      assert.equal(result.headers.get('cross-origin-resource-policy'), 'same-origin')
      return Buffer.from(await result.arrayBuffer())
    }
    return result.json()
  }
  return { request, cookie: () => cookie }
}

export async function nutritionFixture(port: number) {
  const mail = await mailbox()
  const clam = await scanner()
  const expected: number[] = [],
    received: number[] = []
  let generation = 0
  function consumeWarning(line: string) {
    if (line !== 'PersonalMax: confira a configuração dos profissionais de alimentação.') return false
    received.push(generation)
    return expected[received.length - 1] === generation
  }
  const server = await launch(
    port,
    {
      ...mail.env,
      PORTAL_PROXY_IP: '',
      NUTRITION_ENABLED: '',
      NUTRITION_AUTHORS: undefined,
      NUTRITION_CLAMD_PORT: clam.port,
    },
    process.cwd(),
    consumeWarning,
  )
  async function restart(overrides: Record<string, string | undefined>, expectWarning = false) {
    generation++
    if (expectWarning) expected.push(generation)
    await server.restart(overrides)
  }
  const { url } = server
  const owner = session(url),
    author = session(url),
    pupil = session(url)
  const coach = 'treinador@example.org',
    professional = 'profissional@example.org',
    email = 'estudante@example.org'
  const register = async (client: ReturnType<typeof session>, email: string) => {
    await client.request('register', { name: 'Perfil editável', email, password })
    return (await client.request('workspace')).workspaceId as string
  }
  const workspaceId = await register(owner, coach),
    authorId = await register(author, professional)
  const verify = async (client: ReturnType<typeof session>, workspaceId: string, email: string) => {
    const index = mail.messages.length
    await client.request('mail/verify', { workspaceId })
    await client.request('mail/verify', { workspaceId, code: await mail.code(index, email) })
  }
  const data = seed(true),
    student = data.students[0].id
  const { revision } = await owner.request('workspace', { workspaceId, revision: 1, data }, 200, 'PUT')
  const access = 'student-access/' + workspaceId + '/' + student
  const bind = async (target: ReturnType<typeof session>, id: string, previous: string | null = null) => {
    const address = 'student-access/' + workspaceId + '/' + id
    const link = await owner.request(address, { email, previous })
    const input = { email, invite: link.invite }
    const index = mail.messages.length
    await target.request('portal/code', input)
    await target.request('portal/confirm', { ...input, code: await mail.code(index, email) })
    return link.id as string
  }
  const binding = await bind(pupil, student)
  const portal = 'portal/nutrition/' + binding,
    desk = 'nutrition/' + authorId
  const credentials = { ...identity, id: authorId }
  const enable = async (overrides: Record<string, string> = {}) => {
    await verify(author, authorId, professional)
    await restart({
      NUTRITION_ENABLED: '1',
      NUTRITION_AUTHORS: JSON.stringify([credentials]),
      ...overrides,
    })
  }
  const grant = async () => {
    const { code } = await author.request(desk + '/invite', {})
    const { invitation } = await pupil.request(portal + '/inspect', { code })
    await pupil.request(portal + '/decision', { invitation, accept: true })
    return (await pupil.request(portal)).grant.id as string
  }
  return {
    ...server,
    restart,
    owner,
    author,
    pupil,
    email,
    desk,
    authorId,
    portal,
    binding,
    access,
    identity,
    credentials,
    coach,
    workspaceId,
    data,
    student,
    revision,
    enable,
    grant,
    bind,
    register,
    verify,
    mail,
    clam,
    async stop() {
      await server.stop()
      await clam.stop()
      await mail.stop()
      assert.deepEqual(
        received,
        expected,
        'deve haver exatamente um aviso em cada inicialização com lista inválida e área ligada',
      )
    },
  }
}
