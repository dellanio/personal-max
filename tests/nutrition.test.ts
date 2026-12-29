import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { date, identity, nutritionFixture, session, pdf, password } from './nutritionFixture.ts'
import { unzipSync, strFromU8 } from 'fflate'

async function scenario(t: TestContext, enabled = true) {
  const fixture = await nutritionFixture(4030)
  t.after(fixture.stop)
  const db = new DatabaseSync(fixture.folder + '/personal.sqlite')
  t.after(() => db.close())
  if (enabled) await fixture.enable()
  return { ...fixture, db }
}

test('Área desligada por padrão, registro e confirmação independentes da conta do personal', async (t) => {
  const f = await scenario(t, false)
  const { owner, author, authorId, desk, pupil, portal, workspaceId, restart, credentials } = f
  assert.equal((await pupil.request('portal/home')).nutrition, undefined)
  assert.equal((await author.request('workspace')).nutritionAuthor, undefined)
  await author.request(desk, undefined, 403)
  await pupil.request(portal, undefined, 403)
  await restart({ NUTRITION_ENABLED: '1', NUTRITION_AUTHORS: JSON.stringify([credentials]) })
  await author.request(desk, undefined, 403)
  await f.enable()
  assert.equal((await author.request('workspace')).nutritionAuthor, true)
  assert.equal((await pupil.request('portal/home')).nutrition, true)
  assert.deepEqual((await author.request(desk)).author, identity)
  assert.equal((await owner.request('workspace')).nutritionAuthor, undefined)
  await owner.request(desk, undefined, 403)
  await owner.request('nutrition/' + workspaceId + '/invite', { ...identity }, 403)
  await owner.request(portal, undefined, 401)
  await author.request(portal, undefined, 401)
  await author.request('nutrition/' + workspaceId, undefined, 403)
  await restart({ NUTRITION_AUTHORS: JSON.stringify([{ ...credentials, validUntil: date(-1) }]) })
  await author.request('nutrition/' + authorId, undefined, 403)
  assert.ok((await pupil.request('portal/home')).id)
})

test('Código de uso único identifica o autor antes da decisão e fica preso ao vínculo exato', async (t) => {
  const { url, desk, author, pupil, portal, binding, bind, data, db } = await scenario(t)
  const second = session(url)
  const other = 'portal/nutrition/' + (await bind(second, data.students[1].id))
  await second.request(portal, undefined, 401)
  await pupil.request(other, undefined, 401)
  assert.equal((await pupil.request(portal)).grant, null)
  const declined = await author.request(desk + '/invite', {})
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM nutrition_codes').all()).includes(declined.code))
  const preview = await pupil.request(portal + '/inspect', { code: declined.code })
  assert.deepEqual(preview.author, identity)
  assert.equal(preview.binding, binding)
  assert.equal(preview.reference, declined.reference)
  assert.deepEqual((await author.request(desk)).grants, [])
  await second.request(other + '/inspect', { code: declined.code }, 410)
  await second.request(other + '/decision', { invitation: preview.invitation, accept: true }, 410)
  await pupil.request(portal + '/decision', { invitation: preview.invitation, accept: false })
  await pupil.request(portal + '/decision', { invitation: preview.invitation, accept: true }, 410)
  assert.deepEqual((await author.request(desk)).grants, [])
  const expired = await author.request(desk + '/invite', {})
  db.prepare('UPDATE nutrition_codes SET expires=0').run()
  await pupil.request(portal + '/inspect', { code: expired.code }, 410)
  const { code, reference } = await author.request(desk + '/invite', {})
  const { invitation } = await pupil.request(portal + '/inspect', { code })
  await pupil.request(portal + '/decision', { invitation, accept: true })
  await pupil.request(portal + '/decision', { invitation, accept: true }, 410)
  const current = (await pupil.request(portal)).grant
  assert.deepEqual(current.author, identity)
  assert.equal(current.reference, reference)
  const access = await author.request(desk)
  assert.equal(access.grants.length, 1)
  assert.equal(access.grants[0].id, current.id)
  assert.ok(!JSON.stringify(access).includes(binding))
  assert.doesNotMatch(JSON.stringify(access), /estudante@|Perfil editável/)
  await second.request(other + '/revoke', { grant: current.id }, 409)
  await pupil.request(portal + '/revoke', { grant: current.id })
  assert.equal((await pupil.request(portal)).grant, null)
  assert.deepEqual((await author.request(desk)).grants, [])
})

function upload(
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

test('Somente o aluno certo lê o PDF vigente. Substituição e retirada invalidam a versão anterior', async (t) => {
  const f = await scenario(t)
  const { desk, author, owner, pupil, portal, workspaceId, db, bind, data, url } = f
  const grant = await f.grant(),
    plan = desk + '/document',
    open = portal + '/document'
  const second = session(url)
  const other = 'portal/nutrition/' + (await bind(second, data.students[1].id))
  const first = pdf(),
    current = pdf('Documento atual')
  await owner.request('nutrition/' + workspaceId + '/document', upload(grant, 0), 403)
  await owner.request(plan, upload(grant, 0), 403)
  await author.request(plan, upload(grant, 0, first, date(1), date(2)))
  const expected = { grant, previous: 1 }
  await pupil.request(open, expected, 410)
  assert.equal((await pupil.request(portal)).grant.plan.status, 'scheduled')
  await author.request(plan, upload(grant, 0), 409)
  await author.request(plan, upload(grant, 1, current))
  await pupil.request(open, expected, 409)
  const latest = { grant, previous: 2 }
  await second.request(other + '/document', latest, 409)
  await second.request(open, latest, 401)
  await owner.request(open, latest, 401)
  await author.request(open, latest, 401)
  await session(url).request(open, latest, 401)
  assert.deepEqual(await pupil.request(open, latest), current)
  const info = (await pupil.request(portal)).grant
  assert.equal(info.plan.status, 'current')
  assert.equal(info.plan.version, 2)
  assert.deepEqual(info.author, identity)
  const stored = db.prepare('SELECT version,content FROM nutrition_versions ORDER BY version').all()
  assert.equal(stored[0].content, null)
  assert.equal(Buffer.from(stored[1].content as Uint8Array).includes('%PDF'), false)
  await author.request(plan, expected, 409, 'DELETE')
  await author.request(plan, latest, 200, 'DELETE')
  await pupil.request(open, latest, 409)
  assert.equal((await pupil.request(portal)).grant.plan.status, 'withdrawn')
  await pupil.request(open, { grant, previous: 3 }, 410)
  await author.request(plan, upload(grant, 2), 409)
  await author.request(plan, upload(grant, 3))
  assert.equal((await pupil.request(portal)).grant.plan.version, 3, 'retirada não cria outra versão')
  db.prepare('UPDATE nutrition_versions SET until=? WHERE content IS NOT NULL').run(date(-1))
  await pupil.request(open, { grant, previous: 4 }, 410)
  assert.equal((await pupil.request(portal)).grant.plan.status, 'expired')
  assert.equal(db.prepare('SELECT count(content) n FROM nutrition_versions').get()?.n, 0)
})

test('O envio exige vigência válida, PDF passivo real de até 5 MiB e veredito positivo do serviço local', async (t) => {
  const f = await scenario(t)
  const grant = await f.grant()
  const submit = (form: FormData, status: number) => f.author.request(f.desk + '/document', form, status)
  const valid = pdf()
  await submit(upload(grant, 0, valid, date(2), date(1)), 400)
  await submit(upload(grant, 0, valid, date(-10), date(-1)), 400)
  await submit(upload(grant, 0, valid, date(), date(98)), 400)
  await submit(upload(grant, 0, valid, date(), date(5), 'text/plain'), 400)
  await submit(upload(grant, 0, Buffer.alloc(5 * 1024 * 1024 + 1)), 413)
  await submit(upload(grant, 0, Buffer.from('%PDF-1.7\nFolha falsa\n%%EOF')), 400)
  await submit(upload(grant, 0, Buffer.concat([valid, Buffer.from('conteúdo extra')])), 400)
  await submit(upload(grant, 0, pdf('Script', true)), 400)
  await submit(
    upload(
      grant,
      0,
      Buffer.from(valid.toString('latin1').replace('/PageLayout', '/J#61vaScript'), 'latin1'),
    ),
    400,
  )
  f.clam.state.answer = async () => 'stream: Simulacao FOUND\0'
  await submit(upload(grant, 0, valid), 422)
  f.clam.state.answer = async () => 'stream: OK\0unexpected'
  await submit(upload(grant, 0, valid), 503)
  f.clam.state.answer = async () => 'stream: ERROR\0'
  await submit(upload(grant, 0, valid), 503)
  assert.equal((await f.pupil.request(f.portal)).grant.plan, null)
  const split = valid.indexOf('trailer')
  const ceiling = Buffer.concat([
    valid.subarray(0, split),
    Buffer.alloc(5 * 1024 * 1024 - valid.length, 32),
    valid.subarray(split),
  ])
  f.clam.state.answer = async (data) => (data.equals(ceiling) ? 'stream: OK\0' : 'stream: ERROR\0')
  await submit(upload(grant, 0, ceiling), 200)
  assert.deepEqual(await f.pupil.request(f.portal + '/document', { grant, previous: 1 }), ceiling)
  await f.restart({ NUTRITION_CLAMD_PORT: 'http://example.org' })
  await submit(upload(grant, 1, valid), 503)
  assert.deepEqual(await f.pupil.request(f.portal + '/document', { grant, previous: 1 }), ceiling)
})

test('Autoria e revisão são revalidadas entre abas, depois da varredura e ao revogar a habilitação', async (t) => {
  const f = await scenario(t)
  const { desk, author, pupil, portal, clam } = f
  const grant = await f.grant(),
    plan = desk + '/document'
  const hold = () => {
    let start!: () => void, resume!: () => void
    const entered = new Promise<void>((resolve) => {
        start = resolve
      }),
      release = new Promise<void>((resolve) => {
        resume = resolve
      })
    clam.state.answer = async () => {
      start()
      await release
      return 'stream: OK\0'
    }
    return { entered, resume }
  }
  let wait = hold()
  const slow = author.request(plan, upload(grant, 0), 409)
  await Promise.race([wait.entered, slow])
  clam.state.answer = async () => 'stream: OK\0'
  const fast = pdf('Substituição em outra aba')
  await author.request(plan, upload(grant, 0, fast))
  wait.resume()
  await slow
  assert.deepEqual(await pupil.request(portal + '/document', { grant, previous: 1 }), fast)
  wait = hold()
  const stale = author.request(plan, upload(grant, 1), 409)
  await Promise.race([wait.entered, stale])
  await pupil.request(portal + '/revoke', { grant })
  wait.resume()
  await stale
  await pupil.request(portal + '/document', { grant, previous: 1 }, 409)
  const next = await f.grant()
  await author.request(plan, upload(next, 0))
  await f.restart({ NUTRITION_AUTHORS: '[]' })
  await pupil.request(portal + '/document', { grant: next, previous: 1 }, 409)
  await author.request(plan, upload(next, 1), 403)
  await f.restart({ NUTRITION_AUTHORS: JSON.stringify([f.credentials]) })
  assert.equal((await pupil.request(portal)).grant, null)
  assert.equal(f.db.prepare('SELECT count(content) n FROM nutrition_versions').get()?.n, 0)
})

test('Apenas a exportação do aluno inclui versões, trilha e o único arquivo vigente', async (t) => {
  const f = await scenario(t)
  const { desk, author, pupil, portal } = f
  const grant = await f.grant()
  const file = pdf('Plano individual confidencial')
  await author.request(desk + '/document', upload(grant, 0))
  await author.request(desk + '/document', upload(grant, 1, file))
  const input = { grant, previous: 2 }
  await pupil.request(portal + '/document', input)
  await author.request(portal + '/export', input, 401)
  await f.owner.request(portal + '/export', input, 401)
  await pupil.request(portal + '/export', { grant, previous: 1 }, 409)
  const data = unzipSync(await pupil.request(portal + '/export', input))
  assert.deepEqual(Object.keys(data).sort(), ['alimentacao.json', 'plano.pdf'])
  assert.deepEqual(Buffer.from(data['plano.pdf']), file)
  const report = JSON.parse(strFromU8(data['alimentacao.json']))
  assert.deepEqual(report.grants[0].author, identity)
  assert.deepEqual(
    report.grants[0].versions.map((v: { status: string }) => v.status),
    ['replaced', 'current'],
  )
  assert.deepEqual(
    report.grants[0].accesses.map((a: { kind: string }) => a.kind),
    ['download', 'export'],
  )
  assert.ok(!JSON.stringify(report).includes(f.binding))
  await pupil.request(portal + '/revoke', { grant })
  const later = unzipSync(await pupil.request(portal + '/export', { grant: null, previous: 0 }))
  assert.deepEqual(Object.keys(later), ['alimentacao.json'])
  assert.ok(JSON.parse(strFromU8(later['alimentacao.json'])).grants[0].ended)
})

test('Fichas e ZIP do personal não incluem plano, códigos, identidade nem trilha. Autor exporta só a própria credencial', async (t) => {
  const f = await scenario(t)
  const { owner, workspaceId, student, data, author, authorId, pupil, portal, desk, revision } = f
  const grant = await f.grant(),
    file = pdf('Conteúdo de acesso privado')
  await author.request(desk + '/document', upload(grant, 0, file))
  await pupil.request(portal + '/document', { grant, previous: 1 })
  const { token } = await owner.request('publication/publish', {
    workspaceId,
    student,
    revision,
    previous: 0,
    block: data.students[0].weeks[0].blocks[0].id,
  })
  const { code } = await author.request(desk + '/invite', {})
  const clean = (content: string) => {
    for (const secret of [
      identity.name,
      identity.registration,
      code,
      grant,
      file.toString('base64'),
      'nutrition_versions',
      'alimentacao.json',
      'nutrition_access',
    ])
      assert.ok(!content.includes(secret))
  }
  clean(JSON.stringify(await session(f.url).request('t/' + token)))
  clean(JSON.stringify(await owner.request('workspace')))
  clean(JSON.stringify(await pupil.request('portal/home')))
  const config = { current: password, revision, files: false, photos: false }
  for (const scope of [{ scope: 'account' }, { scope: 'student', student }]) {
    const archive = await owner.request('privacy/' + workspaceId + '/export', { ...scope, ...config })
    clean(archive.toString())
    for (const [name, bytes] of Object.entries(unzipSync(archive))) {
      assert.ok(!name.includes('alimenta') && !name.endsWith('.pdf'))
      clean(strFromU8(bytes))
      assert.ok(!Buffer.from(bytes).includes(file))
    }
  }
  const own = unzipSync(
    await author.request('privacy/' + authorId + '/export', { ...config, scope: 'account', revision: 1 }),
  )
  assert.ok(own['credencial-alimentar.json'])
  assert.deepEqual(JSON.parse(strFromU8(own['credencial-alimentar.json'])), identity)
  for (const bytes of Object.values(own)) {
    assert.ok(!strFromU8(bytes).includes(grant) && !Buffer.from(bytes).includes(file))
  }
})

test('Convite substituído, exclusão do aluno e de ambas as contas eliminam todo o conteúdo e a trilha', async (t) => {
  const f = await scenario(t)
  const { owner, workspaceId, student, data, author, authorId, pupil, portal, desk, revision, db } = f
  const clean = () => {
    for (const table of ['nutrition_grants', 'nutrition_versions', 'nutrition_access', 'nutrition_codes']) {
      assert.equal(db.prepare('SELECT count(*) n FROM ' + table).get()?.n, 0, table)
    }
  }
  const issue = async (binding: string) => {
    const path = 'portal/nutrition/' + binding
    const { code } = await author.request(desk + '/invite', {})
    const { invitation } = await pupil.request(path + '/inspect', { code })
    await pupil.request(path + '/decision', { invitation, accept: true })
    const grant = (await pupil.request(path)).grant.id
    await author.request(desk + '/document', upload(grant, 0))
    await pupil.request(path + '/document', { grant, previous: 1 })
    return { grant, previous: 1 }
  }
  const initial = await issue(f.binding)
  const replacement = await f.bind(pupil, student, f.binding)
  clean()
  await pupil.request(portal + '/document', initial, 401)
  await pupil.request('portal/nutrition/' + replacement + '/document', initial, 409)
  const next = await issue(replacement)
  await author.request(desk + '/document', initial, 409, 'DELETE')
  await owner.request(
    'workspace',
    { workspaceId, revision, data: { ...data, students: data.students.slice(1) } },
    200,
    'PUT',
  )
  await pupil.request('portal/nutrition/' + replacement + '/document', next, 401)
  clean()
  const removeAccount = async (client: typeof owner, id: string, email: string) => {
    const path = 'privacy/' + id
    const { confirmation } = await client.request(path)
    await client.request(path, { confirmation, confirm: true, email, current: password }, 200, 'DELETE')
  }
  const another = await f.bind(pupil, data.students[1].id)
  await issue(another)
  await removeAccount(owner, workspaceId, f.coach)
  clean()
  const alternate = session(f.url),
    id = await f.register(alternate, 'alternativa@example.org')
  await alternate.request('workspace', { workspaceId: id, revision: 1, data }, 200, 'PUT')
  const link = await alternate.request('student-access/' + id + '/' + student, {
    email: f.email,
    previous: null,
  })
  const input = { email: f.email, invite: link.invite }
  const index = f.mail.messages.length
  await pupil.request('portal/code', input)
  await pupil.request('portal/confirm', { ...input, code: await f.mail.code(index, f.email) })
  const last = await issue(link.id)
  await author.request(desk + '/invite', {})
  await removeAccount(author, authorId, 'profissional@example.org')
  clean()
  await pupil.request('portal/nutrition/' + link.id + '/document', last, 409)
  assert.equal((await pupil.request('portal/home')).id, link.id)
})

test('Outro autor habilitado não altera, substitui nem retira um plano alheio. Sessão revogada durante a análise bloqueia a gravação', async (t) => {
  const f = await scenario(t)
  const { desk, author, clam, db, pupil, portal } = f
  const other = session(f.url),
    email = 'segunda@example.org'
  const id = await f.register(other, email)
  await f.verify(other, id, email)
  await f.restart({
    NUTRITION_AUTHORS: JSON.stringify([f.credentials, { ...identity, id, registration: 'CRN-2 99998' }]),
  })
  const grant = await f.grant()
  const file = pdf()
  await author.request(desk + '/document', upload(grant, 0, file))
  await other.request('nutrition/' + id + '/document', upload(grant, 1), 409)
  await other.request('nutrition/' + id + '/document', { grant, previous: 1 }, 409, 'DELETE')
  assert.equal((await other.request('nutrition/' + id)).grants.length, 0)
  clam.state.answer = async () => {
    db.prepare('DELETE FROM sessions WHERE owner=?').run(f.authorId)
    return 'stream: OK\0'
  }
  await author.request(desk + '/document', upload(grant, 1), 401)
  assert.deepEqual(await pupil.request(portal + '/document', { grant, previous: 1 }), file)
})

test('Desligar suspende a entrega, preserva o PDF e ainda permite exportar metadados e revogar', async (t) => {
  const f = await scenario(t)
  const grant = await f.grant()
  const file = pdf(),
    input = { grant, previous: 1 }
  await f.author.request(f.desk + '/document', upload(grant, 0, file))
  await f.restart({ NUTRITION_ENABLED: '0', NUTRITION_AUTHORS: '[]' })
  assert.equal((await f.pupil.request('portal/home')).id, f.binding)
  const state = await f.pupil.request(f.portal)
  assert.equal(state.enabled, false)
  assert.equal(state.grant?.id, grant)
  await f.author.request(f.desk + '/invite', {}, 403)
  await f.author.request(f.desk + '/document', upload(grant, 1), 403)
  await f.pupil.request(f.portal + '/document', input, 410)
  assert.equal(f.db.prepare('SELECT count(content) n FROM nutrition_versions').get()?.n, 1)
  const archive = unzipSync(await f.pupil.request(f.portal + '/export', input))
  assert.deepEqual(Object.keys(archive), ['alimentacao.json'])
  await f.restart({ NUTRITION_ENABLED: '1', NUTRITION_AUTHORS: JSON.stringify([f.credentials]) })
  assert.deepEqual(await f.pupil.request(f.portal + '/document', input), file)
  await f.restart({ NUTRITION_ENABLED: undefined, NUTRITION_AUTHORS: '[' })
  await f.pupil.request(f.portal + '/revoke', { grant })
  assert.equal(f.db.prepare('SELECT count(content) n FROM nutrition_versions').get()?.n, 0)
  f.db.prepare('UPDATE nutrition_grants SET ended=?').run(date(-31))
  await f.restart({})
  assert.equal((await f.pupil.request('portal/home')).nutrition, undefined)
  assert.equal(f.db.prepare('SELECT count(*) n FROM nutrition_versions').get()?.n, 0)
})

test('Tempo offline não prorroga a retenção de conteúdo nem do histórico', async (t) => {
  const f = await scenario(t)
  const grant = await f.grant()
  await f.author.request(f.desk + '/document', upload(grant, 0))
  f.db.prepare('UPDATE nutrition_versions SET until=?').run(date(-33))
  f.db.prepare('UPDATE nutrition_grants SET validUntil=?').run(date(-32))
  await f.restart({})
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM nutrition_grants').get()?.n, 0)
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM nutrition_versions').get()?.n, 0)
})

test('Mudar a caixa do UUID preserva a autorização e o PDF ao reiniciar', async (t) => {
  const f = await scenario(t)
  const grant = await f.grant()
  const file = pdf('Documento válido antes e depois da reinicialização')
  await f.author.request(f.desk + '/document', upload(grant, 0, file))
  const before = await f.pupil.request(f.portal)
  const upper = { ...f.credentials, id: f.authorId.toUpperCase() }
  await f.restart({ NUTRITION_AUTHORS: JSON.stringify([upper]) })
  assert.deepEqual(await f.pupil.request(f.portal), before)
  assert.equal((await f.author.request(f.desk)).grants[0].id, grant)
  assert.deepEqual(await f.pupil.request(f.portal + '/document', { grant, previous: 1 }), file)

  // Retirar o profissional de uma lista válida continua sendo uma revogação.
  await f.restart({ NUTRITION_AUTHORS: JSON.stringify([{ ...upper, id: crypto.randomUUID() }]) })
  assert.equal((await f.pupil.request(f.portal)).grant, null)
  assert.equal(f.db.prepare('SELECT COUNT(content) n FROM nutrition_versions').get()?.n, 0)
})

for (const [label, config] of [
  ['ausente', undefined],
  ['vazia', ''],
  ['em branco', '   '],
  ['inválida', '['],
  [
    'com UUID repetido em caixas diferentes',
    (credentials: typeof identity & { id: string }) =>
      JSON.stringify([
        credentials,
        { ...credentials, id: credentials.id.toUpperCase(), registration: 'CRN-2 99998' },
      ]),
  ],
] as const)
  test(
    'Lista de profissionais ' + label + ' pausa leituras sem impedir a restauração ou a revogação',
    async (t) => {
      const f = await scenario(t)
      const value = typeof config === 'function' ? config(f.credentials) : config
      const grant = await f.grant()
      const document = f.portal + '/document',
        input = { grant, previous: 1 }
      const file = pdf('Documento de teste')
      await f.author.request(f.desk + '/document', upload(grant, 0, file))
      await f.restart({ NUTRITION_AUTHORS: value }, true)
      assert.equal((await f.pupil.request(f.portal)).enabled, false)
      await f.author.request(f.desk, undefined, 403)
      await f.pupil.request(document, input, 410)
      const archive = unzipSync(await f.pupil.request(f.portal + '/export', input))
      assert.deepEqual(Object.keys(archive), ['alimentacao.json'])
      await f.restart({ NUTRITION_AUTHORS: JSON.stringify([f.credentials]) })
      assert.deepEqual(await f.pupil.request(document, input), file)
      await f.restart({ NUTRITION_AUTHORS: value }, true)
      await f.pupil.request(f.portal + '/revoke', { grant })
      assert.equal(f.db.prepare('SELECT COUNT(content) n FROM nutrition_versions').get()?.n, 0)
    },
  )

test('O histórico preserva a expiração à meia-noite UTC antes de uma substituição imediata', async (t) => {
  const f = await scenario(t)
  const grant = await f.grant()
  await f.author.request(f.desk + '/document', upload(grant, 0))
  // A nova vigência é cadastrada antes da primeira leitura ou limpeza periódica do dia.
  f.db.prepare('UPDATE nutrition_versions SET starts=?,until=?').run(date(-10), date(-1))
  await f.author.request(f.desk + '/document', upload(grant, 1))
  const zip = unzipSync(await f.pupil.request(f.portal + '/export', { grant, previous: 2 }))
  const [prior, current] = JSON.parse(strFromU8(zip['alimentacao.json'])).grants[0].versions
  assert.equal(prior.status, 'expired')
  assert.equal(prior.closed, date() + 'T00:00:00.000Z')
  assert.equal(current.status, 'current')
})

test('A opção desligada ignora a lista sem aviso. A opção ligada diagnostica a lista inválida', async (t) => {
  const f = await scenario(t, false)
  await f.restart({ NUTRITION_ENABLED: '0', NUTRITION_AUTHORS: '[' })
  assert.equal((await f.pupil.request('portal/home')).nutrition, undefined)
  await f.restart({ NUTRITION_ENABLED: '1' }, true)
  await f.author.request(f.desk, undefined, 403)
})

test('A expiração apaga o PDF durante a pausa sem revogar autorização ainda vigente', async (t) => {
  const f = await scenario(t)
  const grant = await f.grant()
  await f.author.request(f.desk + '/document', upload(grant, 0))
  f.db.prepare('UPDATE nutrition_versions SET until=?').run(date(-1))
  await f.restart({ NUTRITION_ENABLED: '0' })
  const { grant: current } = await f.pupil.request(f.portal)
  assert.equal(current?.id, grant)
  assert.equal(current.plan.status, 'expired')
  assert.equal(f.db.prepare('SELECT count(content) n FROM nutrition_versions').get()?.n, 0)
  await f.restart({ NUTRITION_ENABLED: '1' })
  await f.pupil.request(f.portal + '/document', { grant, previous: 1 }, 410)
  await f.author.request(f.desk + '/document', upload(grant, 1))
})
test('Exclusão da conta reconfere novos acessos do portal e planos do autor sem revelar autorizações ao personal', async (t) => {
  const f = await scenario(t)
  const { owner, workspaceId, author, authorId, desk, data, coach } = f
  const main = 'privacy/' + workspaceId
  const own = 'privacy/' + authorId
  const before = await owner.request(main)
  const initial = await author.request(own)
  const grant = await f.grant()
  const afterGrant = await author.request(own)
  await author.request(desk + '/document', upload(grant, 0))
  const updated = await author.request(own)
  // Only an author can see the totals of their own nutrition area.
  assert.equal((await owner.request(main)).confirmation, before.confirmation)
  assert.equal(before.impact.portalAccess, 1)
  assert.equal(before.impact.authorizations, 0)
  assert.equal(before.impact.documents, 0)
  assert.notEqual(afterGrant.confirmation, initial.confirmation)
  assert.equal(afterGrant.impact.authorizations, 1)
  assert.notEqual(updated.confirmation, afterGrant.confirmation)
  assert.equal(updated.impact.documents, 1)
  await author.request(
    own,
    {
      email: 'profissional@example.org',
      current: password,
      confirmation: afterGrant.confirmation,
      confirm: true,
    },
    409,
    'DELETE',
  )
  await f.bind(session(f.url), data.students[1].id)
  assert.equal((await owner.request(main)).impact.portalAccess, 2)
  await owner.request(
    main,
    { email: coach, current: password, confirmation: before.confirmation, confirm: true },
    409,
    'DELETE',
  )
})

test('Exclusão da conta do autor recusa confirmação anterior à troca de PDF com os mesmos totais', async (t) => {
  const f = await scenario(t)
  const path = 'privacy/' + f.authorId
  const personal = 'privacy/' + f.workspaceId
  const grant = await f.grant()
  await f.author.request(f.desk + '/document', upload(grant, 0))
  const before = await f.author.request(path)
  const coach = await f.owner.request(personal)
  const replacement = pdf('Versão substituída em outra aba')
  await f.author.request(f.desk + '/document', upload(grant, 1, replacement))
  assert.deepEqual((await f.author.request(path)).impact, before.impact)
  assert.equal((await f.owner.request(personal)).confirmation, coach.confirmation)
  await f.author.request(
    path,
    { email: before.email, current: password, confirmation: before.confirmation, confirm: true },
    409,
    'DELETE',
  )
  assert.deepEqual(await f.pupil.request(f.portal + '/document', { grant, previous: 2 }), replacement)
})

test('Exclusão da conta do personal recusa confirmação anterior à reemissão do mesmo acesso', async (t) => {
  const f = await scenario(t)
  const path = 'privacy/' + f.workspaceId
  const before = await f.owner.request(path)
  const replacement = await f.bind(f.pupil, f.student, f.binding)
  assert.notEqual(replacement, f.binding)
  assert.deepEqual((await f.owner.request(path)).impact, before.impact)
  await f.owner.request(
    path,
    { email: f.coach, current: password, confirmation: before.confirmation, confirm: true },
    409,
    'DELETE',
  )
  assert.equal((await f.pupil.request('portal/home')).id, replacement)
})

test('Nova autorização na mesma revisão muda a confirmação apenas do autor', async (t) => {
  const f = await scenario(t)
  const path = 'privacy/' + f.authorId
  const personal = 'privacy/' + f.workspaceId
  const grant = await f.grant()
  const before = await f.author.request(path)
  const coach = await f.owner.request(personal)
  await f.pupil.request(f.portal + '/revoke', { grant })
  assert.notEqual(await f.grant(), grant)
  const after = await f.author.request(path)
  assert.deepEqual(after.impact, before.impact)
  assert.notEqual(after.confirmation, before.confirmation)
  assert.equal((await f.owner.request(personal)).confirmation, coach.confirmation)
})
