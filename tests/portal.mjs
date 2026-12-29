import assert from 'node:assert/strict'
import { unzipSync, strFromU8 } from 'fflate'
import { chromium } from 'playwright'
import { seed } from '../server/seed.ts'
import { mailbox } from './mailbox.mjs'
import { launch } from './fixture.ts'
import { today } from '../src/model.ts'
import { compileSteps } from '../src/techniques.ts'
const smtp = await mailbox()
const { url, stop } = await launch(3982, { ...smtp.env, PORTAL_PROXY_IP: '' })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
const p = await browser.newPage({ viewport: { width: 1440, height: 920 }, locale: 'pt-BR' })
const errors = []
const click = (page, name) => page.getByRole('button', { name, exact: true }).click()
const email = 'estudante@example.org'
const api = async (path, data, method = 'POST') => {
  const r = await p.request.fetch(url + '/api/' + path, {
    data,
    method,
    headers: { 'X-Personal-Max': '1' },
  })
  assert.equal(r.status(), 200, path)
  return r.json()
}
const narrow = async (page, width) => {
  await page.setViewportSize({ width, height: 860 })
  await page.evaluate(() => document.fonts.ready)
  assert.ok(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth + 1 &&
        [...document.querySelectorAll('dialog')].every((d) => d.scrollWidth <= d.clientWidth + 1),
    ),
    'largura ' + width,
  )
}
const shot = (page, name) =>
  page.screenshot({ path: 'test-results/portal-' + name + '.png', animations: 'disabled' })
// Let the real request commit and keep its headers, then cut the response body.
const truncate = async (route) => {
  const response = await route.fetch()
  assert.equal(response.status(), 200)
  await route.fulfill({ response, body: '{"id":' })
}
try {
  p.setDefaultTimeout(4500)
  p.on('pageerror', (e) => errors.push(e.message))
  await api('register', {
    email: 'treinador@example.org',
    name: 'Rafael Mendes',
    password: 'Teste local do portal',
  })
  const { workspaceId } = await api('workspace', undefined, 'GET'),
    data = seed(true)
  const student = data.students[0]
  student.weeklyGoal = 3
  const { revision } = await api('workspace', { workspaceId, revision: 1, data }, 'PUT')
  const publish = async (b, prev = 0) =>
    api('publication/' + (prev ? 'revoke' : 'publish'), {
      workspaceId,
      student: student.id,
      revision,
      block: b.id,
      previous: prev,
    })
  const links = []
  for (const b of student.weeks[0].blocks.slice(0, 3)) {
    const l = await publish(b)
    links.push(l)
    await api('t/' + l.token, {
      id: crypto.randomUUID(),
      duration: 2700,
      manual: false,
      version: l.version,
      date: today(),
      sets: compileSteps(b).map((s) => ({ row: s.row, set: s.set, load: s.load, reps: s.reps })),
    })
  }
  await p.goto(url)
  const trigger = p.getByRole('button', { name: 'Portal do aluno', exact: true })
  await trigger.focus()
  await p.keyboard.press('Enter')
  const modal = p.getByRole('dialog')
  const address = modal.getByLabel('E-mail do aluno')
  await address.waitFor()
  assert.ok(await modal.evaluate((el) => el.contains(document.activeElement)))
  await p.keyboard.press('Tab')
  assert.ok(await address.evaluate((el) => el === document.activeElement))
  await p.keyboard.type(email)
  const accessPath = 'student-access/' + workspaceId + '/' + student.id
  await p.route('**/api/' + accessPath, truncate, { times: 1 })
  await address.press('Enter')
  await modal.getByRole('alert').waitFor()
  assert.equal(await modal.getByText(/Convite criado/).count(), 0)
  assert.equal(await modal.getByLabel('Link de convite', { exact: true }).count(), 0)
  const lost = await api(accessPath, undefined, 'GET')
  assert.equal(lost.status, 'pending')
  await p.route('**/api/' + accessPath, truncate, { times: 1 })
  await click(modal, 'Consultar acesso novamente')
  await modal
    .getByRole('alert')
    .filter({ hasText: /consulta do acesso/ })
    .waitFor()
  assert.equal(await address.count(), 0)
  await click(modal, 'Consultar acesso novamente')
  await modal.getByText('Aguardando confirmação', { exact: true }).waitFor()
  assert.equal(await address.inputValue(), email)
  await click(modal, 'Gerar novo convite')
  assert.match(await modal.innerText(), /planos alimentares.+relógio/i)
  await click(modal, 'Confirmar novo convite')
  await modal.getByLabel('Link de convite', { exact: true }).waitFor()
  const link = await modal.getByLabel('Link de convite', { exact: true }).inputValue()
  assert.match(link, /portal#convite=/)
  for (const w of [320, 390, 768, 1440]) await narrow(p, w)
  await shot(p, 'convite')
  await p.keyboard.press('Escape')
  await modal.waitFor({ state: 'hidden' })
  assert.ok(await trigger.evaluate((el) => el === document.activeElement))
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    locale: 'pt-BR',
  })
  const aluno = await context.newPage()
  aluno.on('pageerror', (e) => errors.push(e.message))
  aluno.setDefaultTimeout(5500)
  await aluno.clock.install()
  await aluno.goto(link)
  await aluno.getByLabel('Seu e-mail').fill(email)
  await aluno.keyboard.press('Enter')
  const input = aluno.getByLabel('Código de 8 dígitos')
  await input.waitFor()
  assert.ok(await input.evaluate((el) => el === document.activeElement))
  await aluno.keyboard.type(await smtp.code(0, email))
  await shot(aluno, 'confirmacao')
  const expected = (await api(accessPath, undefined, 'GET')).id
  assert.notEqual(lost.id, expected)
  const recoveries = []
  aluno.on('request', (request) => {
    const endpoint = new URL(request.url())
    if (endpoint.pathname === '/api/portal/home') recoveries.push(endpoint.searchParams.get('binding'))
  })
  await aluno.route('**/api/portal/confirm', truncate, { times: 1 })
  await aluno.keyboard.press('Enter')
  await aluno.waitForURL(/#vinculo=/)
  assert.equal(aluno.url(), url + '/portal#vinculo=' + expected)
  await aluno.getByText('Peito e tríceps', { exact: true }).waitFor()
  assert.deepEqual(recoveries, [expected])
  assert.ok(!aluno.url().includes('convite'))
  assert.equal(await aluno.locator('a[href^="/t/"]').count(), 3)
  assert.equal(await aluno.evaluate(() => localStorage.length), 0)
  assert.equal(await aluno.request.get(url + '/api/workspace').then((r) => r.json()), null)
  for (const w of [320, 390, 768, 1440]) await narrow(aluno, w)
  await shot(aluno, 'desktop')
  await narrow(aluno, 390)
  await shot(aluno, 'aluno')
  await click(aluno, 'Evolução')
  await aluno.getByText('1 dia ativo', { exact: true }).waitFor()
  await aluno.getByText('Meta de 3 dias', { exact: true }).waitFor()
  assert.equal(await aluno.getByLabel('Meta semanal').count(), 0)
  await narrow(aluno, 320)
  await shot(aluno, 'evolucao')
  await narrow(aluno, 390)
  await click(aluno, 'Fichas')
  await aluno.getByText('Peito e tríceps', { exact: true }).click()
  await aluno.getByRole('button', { name: 'Iniciar treino' }).waitFor()
  await aluno.goBack()
  await aluno.getByText('Peito e tríceps', { exact: true }).waitFor()
  const portalUrl = aluno.url()
  const binding = portalUrl.split('#vinculo=')[1]
  assert.ok(binding)
  const archive = await p.request.post(url + '/api/privacy/' + workspaceId + '/export', {
    headers: { 'X-Personal-Max': '1' },
    data: {
      scope: 'student',
      student: student.id,
      current: 'Teste local do portal',
      revision,
      photos: false,
      files: false,
    },
  })
  assert.equal(archive.status(), 200)
  const files = unzipSync(await archive.body())
  const access = JSON.parse(strFromU8(files['portal.json']))
  assert.equal(access.length, 1)
  assert.equal(access[0].email, email)
  assert.ok(access[0].verified)
  for (const file of Object.values(files)) {
    assert.ok(!strFromU8(file).includes(binding))
    assert.ok(!strFromU8(file).includes(link.split('#convite=')[1]))
  }
  const pm = (await context.cookies()).find((c) => c.name === 'pm_portal')
  assert.ok(pm.httpOnly && pm.sameSite === 'Strict' && pm.path === '/api/portal')
  assert.ok(!(await aluno.evaluate(() => document.cookie)).includes('pm_portal'))
  const rejected = await aluno.request.post(url + '/api/portal/code', {
    headers: { 'X-Personal-Max': '1' },
    data: { email, invite: link.split('#convite=')[1] },
  })
  assert.equal(rejected.status(), 410)
  // A proxy can deliver HTTP 200 and close the connection midway through the JSON.
  await aluno.route(
    '**/api/portal/home*',
    (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: '{"id":',
      }),
    { times: 1 },
  )
  await click(aluno, 'Atualizar portal')
  await aluno.getByRole('button', { name: 'Tentar novamente' }).waitFor()
  assert.equal(await aluno.locator('a[href^="/t/"]').count(), 0)
  await click(aluno, 'Tentar novamente')
  await aluno.getByText('Peito e tríceps', { exact: true }).waitFor()
  const same = await aluno.context().newPage()
  await same.goto(portalUrl)
  await same.getByText('Peito e tríceps', { exact: true }).waitFor()
  await click(aluno, 'Sair')
  await aluno.getByLabel('Seu e-mail').waitFor()
  await same.getByLabel('Seu e-mail').waitFor({ timeout: 6000 })
  await same.close()
  await aluno.getByLabel('Seu e-mail').fill(email)
  await click(aluno, 'Receber código')
  await aluno.getByLabel('Código de 8 dígitos').fill(await smtp.code(1, email))
  await click(aluno, 'Entrar no portal')
  await aluno.getByText('Peito e tríceps', { exact: true }).waitFor()
  // A second invitation uses the same email. The confirmation commits elsewhere,
  // leaving this tab with the first student's cookie and only a partial body.
  const other = await api('student-access/' + workspaceId + '/' + data.students[1].id, {
    email,
    previous: null,
  })
  const tab = await context.newPage()
  tab.setDefaultTimeout(5500)
  tab.on('pageerror', (e) => errors.push(e.message))
  await tab.goto(url + '/portal#convite=' + other.invite)
  await tab.getByLabel('Seu e-mail').fill(email)
  await click(tab, 'Receber código')
  await tab.getByLabel('Código de 8 dígitos').fill(await smtp.code(2, email))
  await tab.route('**/api/portal/confirm', async (route) => {
    const session = await api('portal/confirm', route.request().postDataJSON())
    assert.equal(session.id, other.id)
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"id":' })
  })
  const scoped = tab.waitForResponse((r) => r.url().includes('/api/portal/home'))
  await click(tab, 'Entrar no portal')
  const denied = await scoped
  assert.equal(new URL(denied.url()).searchParams.get('binding'), other.id)
  assert.equal(denied.status(), 401)
  await tab.getByLabel('Seu e-mail').waitFor()
  assert.equal(tab.url(), url + '/portal#vinculo=' + other.id)
  assert.equal(await tab.getByText('Peito e tríceps', { exact: true }).count(), 0)
  await tab.close()
  await publish(student.weeks[0].blocks[0], links[0].version)
  await click(aluno, 'Atualizar portal')
  await aluno.getByText('Peito e tríceps', { exact: true }).waitFor({ state: 'detached' })
  await click(p, 'Portal do aluno')
  await click(modal, 'Revogar acesso')
  assert.match(await modal.innerText(), /planos alimentares.+relógio/i)
  await click(modal, 'Confirmar revogação')
  await modal.getByText('Acesso revogado.', { exact: true }).waitFor()
  // Hold a real 401 past the next poll. A second poll must not discard it.
  const slow = Promise.withResolvers()
  const started = Promise.withResolvers()
  let calls = 0
  await aluno.route('**/api/portal/home*', async (route) => {
    calls++
    const response = await route.fetch()
    assert.equal(response.status(), 401)
    started.resolve()
    await slow.promise
    await route.fulfill({ response })
  })
  await click(aluno, 'Atualizar portal')
  await started.promise
  await aluno.clock.fastForward(16000)
  slow.resolve()
  await aluno.getByLabel('Seu e-mail').waitFor()
  assert.equal(calls, 1, 'não deve sobrepor duas consultas ao portal')
  assert.equal(await aluno.locator('a[href^="/t/"]').count(), 0)
  await aluno.goto(url + '/t/' + links[1].token)
  await aluno.getByRole('button', { name: 'Iniciar treino' }).waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'OK · portal, e-mail STARTTLS local, duas abas, acesso móvel, meta consolidada, logout e revogação',
  )
} finally {
  await browser.close()
  await stop()
  await smtp.stop()
}
