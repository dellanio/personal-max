import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { client, launch } from './fixture.ts'
import { mailbox } from './mailbox.mjs'
import { seed } from '../server/seed.ts'
import { block, id, newRow } from '../src/model.ts'
const mail = await mailbox()
const { url, stop, folder, restart } = await launch(4041, {
  ...mail.env,
  WEARABLES_SIMULATOR: '1',
  NUTRITION_ENABLED: '1',
  NUTRITION_AUTHORS: '[]',
})
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
const context = await browser.newContext({ locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' })
const p = await context.newPage()
const button = (name, root = p) => root.getByRole('button', { name, exact: true })
const enter = (name, root) => button(name, root).press('Enter')
const api = async (path, data) => {
  const r = await p.request.post(url + '/api/' + path, { data, headers: { 'X-Personal-Max': '1' } })
  assert.equal(r.status(), 200)
  return r.json()
}
const errors = [],
  external = []
p.on('pageerror', (error) => errors.push(error.message))
p.on('request', (r) => {
  if (r.url().startsWith('http') && !r.url().startsWith(url + '/')) external.push(r.url())
})
p.setDefaultTimeout(7000)
async function widths(name) {
  for (const width of [320, 390, 768, 980, 1440]) {
    await p.setViewportSize({ width, height: 900 })
    await p.evaluate(() => document.fonts.ready)
    assert.ok(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth + 1 &&
          [...document.querySelectorAll('dialog,.watchPanel')].every(
            (el) => el.scrollWidth <= el.clientWidth + 1,
          ),
      ),
      'largura ' + width,
    )
    if (width === 320 || width === 1440)
      await p.screenshot({
        path: 'test-results/watch-' + name + '-' + width + '.png',
        animations: 'disabled',
        fullPage: true,
      })
  }
}
try {
  const owner = client(url)
  await owner('register', {
    name: 'Camila',
    email: 'coach@example.org',
    password: 'privacidade do relógio',
  })
  const initial = await owner('workspace')
  const data = seed(true)
  const student = data.students[0]
  const routine = block('Força e controle', [newRow('73', '1')])
  student.weeks[0].blocks = [routine]
  const { workspaceId } = initial
  const { revision } = await owner(
    'workspace',
    { workspaceId, revision: initial.revision, data },
    200,
    'PUT',
  )
  const link = await owner('publication/publish', {
    workspaceId,
    revision,
    student: student.id,
    block: routine.id,
    previous: 0,
  })
  await client(url)('t/' + link.token, {
    id: id(),
    version: link.version,
    date: new Date(Date.now() - 26 * 3600000).toISOString().slice(0, 10),
    duration: 1120,
    manual: false,
    sets: [{ row: routine.rows[0].id, set: 1, reps: '12', load: '25', actualReps: 8 }],
  })
  const email = 'atleta@example.org'
  const access = 'student-access/' + workspaceId + '/' + student.id
  const invite = await owner(access, { email, previous: null })
  const ticket = { email, invite: invite.invite }
  await api('portal/code', ticket)
  await api('portal/confirm', { ...ticket, code: await mail.code(0, email) })
  const local = new Date(Date.now() + 3600000).toISOString().slice(0, 16)
  await owner('calendar/' + workspaceId, {
    student: student.id,
    member: null,
    zone: 'UTC',
    local,
    minutes: 45,
  })
  await p.goto(url + '/portal#vinculo=' + invite.id)
  await p.locator('.portalAppointments li').waitFor()
  await button('Lembretes').waitFor()
  await enter('Alimentação')
  await p.getByLabel('Código do profissional', { exact: true }).waitFor()
  async function unavailable(area, field) {
    await p.route(
      '**/api/portal/home*',
      async (route) => {
        const response = await route.fetch()
        await route.fulfill({ response, json: { ...(await response.json()), [field]: false } })
      },
      { times: 1 },
    )
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await button(area).waitFor({ state: 'detached' })
    await p.locator('.portalAppointments li').waitFor()
    assert.equal(
      await button('Fichas').getAttribute('aria-pressed'),
      'true',
      'A aba de retorno deve ficar selecionada',
    )
    assert.ok(await button('Fichas').evaluate((el) => el === document.activeElement))
    await enter('Atualizar portal')
    await button(area).waitFor()
    assert.equal(
      await button('Fichas').getAttribute('aria-pressed'),
      'true',
      'Reativar a opção não deve reabrir a área privada',
    )
    assert.ok(await button('Atualizar portal').evaluate((el) => el === document.activeElement))
  }
  await unavailable('Alimentação', 'nutrition')
  await enter('Relógio')
  await p.getByRole('region', { name: 'Atividades do relógio' }).waitFor()
  await unavailable('Relógio', 'watchAvailable')
  await enter('Evolução')
  await enter('Fichas')
  await p.locator('.portalAppointments li').waitFor()
  await enter('Relógio')
  const region = p.getByRole('region', { name: 'Atividades do relógio' })
  await region.waitFor()
  const consent = region.getByRole('checkbox', { name: /autorizo/i })
  await consent.waitFor()
  assert.equal(await consent.isChecked(), false)
  assert.ok(await button('Autorizar simulador').isDisabled())
  assert.equal(await region.getByLabel('Fuso das atividades').inputValue(), 'America/Sao_Paulo')
  await widths('consentimento')
  await consent.press('Space')
  await enter('Autorizar simulador')
  const sync = button('Sincronizar atividades')
  await sync.waitFor()
  assert.ok(await sync.evaluate((el) => el === document.activeElement))
  await sync.press('Enter')
  const run = region.getByRole('article', { name: 'Corrida' })
  const walk = region.getByRole('article', { name: 'Caminhada' })
  await run.waitFor()
  assert.equal(await region.getByRole('article').count(), 2)
  await widths('revisao')
  await enter('Manter separada', walk)
  await walk.getByText('Sem associação', { exact: true }).waitFor()
  const select = run.getByLabel('Treino do dia')
  assert.equal(await select.inputValue(), '')
  assert.ok(await button('Confirmar associação', run).isDisabled())
  await select.selectOption({ index: 1 })
  await enter('Confirmar associação', run)
  await run.getByText(/Associada a Força e controle/).waitFor()
  await enter('Alimentação')
  await p.getByLabel('Código do profissional', { exact: true }).waitFor()
  assert.equal(await region.count(), 0)
  await enter('Relógio')
  await run.getByText(/Associada a Força e controle/).waitFor()
  await enter('Sincronizar atividades')
  await region.getByText('Nenhuma atividade nova.').waitFor()
  assert.equal(await region.getByRole('article').count(), 2)
  const download = p.waitForEvent('download')
  const exportWatch = region.getByText('Exportar dados do relógio', { exact: true })
  await exportWatch.press('Enter')
  const file = await download
  assert.equal(file.suggestedFilename(), 'personal-max-relogio.json')
  const contents = readFileSync(await file.path(), 'utf8')
  assert.equal(JSON.parse(contents).activities.length, 2)
  assert.doesNotMatch(contents, /token|credential|secret|cursor|pm_portal|feedback/i)
  assert.ok(
    !(await p.evaluate(() => JSON.stringify([localStorage, sessionStorage]).includes('Força e controle'))),
  )
  await enter('Desfazer associação', run)
  await button('Confirmar associação', run).waitFor()
  await enter('Desvincular relógio')
  const dialog = p.getByRole('dialog')
  await dialog.waitFor()
  await widths('exclusao')
  await p.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert.ok(await button('Desvincular relógio').evaluate((el) => el === document.activeElement))
  const start = Promise.withResolvers(),
    finish = Promise.withResolvers()
  await p.route(
    '**/wearables/*/sync',
    async (r) => {
      const response = await r.fetch()
      start.resolve()
      await finish.promise
      await r.fulfill({ response })
    },
    { times: 1 },
  )
  await sync.click()
  await start.promise
  await enter('Desvincular relógio')
  await dialog.waitFor()
  finish.resolve()
  await region.getByText('Nenhuma atividade nova.').waitFor()
  assert.ok(
    await dialog.isVisible(),
    'O fim da sincronização preserva a confirmação de remoção do mesmo vínculo',
  )
  await p.route(
    '**/wearables/*/disconnect',
    async (r) => {
      const response = await r.fetch()
      await r.fulfill({ response, json: { ...(await response.json()), revoked: false } })
    },
    { times: 1 },
  )
  await enter('Desvincular e apagar', dialog)
  await consent.waitFor()
  assert.match(await region.getByRole('status').innerText(), /origem não confirmou/i)
  assert.equal(await region.getByRole('article').count(), 0)
  assert.equal(await consent.isChecked(), false)
  await consent.check()
  await enter('Autorizar simulador')
  await sync.waitFor()
  await p.route('**/wearables/*/sync', (r) => r.abort(), { times: 1 })
  await sync.click()
  await region.getByRole('alert').waitFor()
  await enter('Atualizar relógio')
  await sync.waitFor()
  await sync.click()
  await run.waitFor()
  const unexpected = []
  p.on('download', (file) => unexpected.push(file.suggestedFilename()))
  const sibling = await context.newPage()
  sibling.setDefaultTimeout(7000)
  await sibling.goto(p.url())
  await enter('Relógio', sibling)
  await button('Desvincular relógio', sibling).waitFor()
  // The server has already prepared a 200. Change only the grant, not the portal binding.
  await p.route(
    '**/wearables/*/export',
    async (route) => {
      const response = await route.fetch()
      assert.equal(response.status(), 200)
      assert.equal((await response.json()).activities.length, 2)
      await enter('Desvincular relógio', sibling)
      await enter('Desvincular e apagar', sibling.getByRole('dialog'))
      await sibling.getByRole('checkbox', { name: /autorizo/i }).check()
      await enter('Autorizar simulador', sibling)
      await sibling.getByText('Permissão de leitura concedida por 30 dias.').waitFor()
      await route.fulfill({ response })
    },
    { times: 1 },
  )
  const outcome = Promise.race([
    p.waitForEvent('download').then(() => 'download'),
    region
      .getByRole('alert')
      .waitFor()
      .then(() => 'blocked'),
  ])
  await exportWatch.press('Enter')
  assert.equal(await outcome, 'blocked', 'não entregar o JSON de uma autorização substituída')
  await sibling.getByText('Permissão de leitura concedida por 30 dias.').waitFor()
  await sibling.close()
  await enter('Atualizar relógio')
  await sync.waitFor()
  assert.equal(await region.getByRole('article').count(), 0)
  await p.route(
    '**/wearables/*/export',
    async (route) => {
      const response = await route.fetch()
      await route.fulfill({ response, json: { ...(await response.json()), activities: [{}] } })
    },
    { times: 1 },
  )
  await exportWatch.press('Enter')
  await region.getByRole('alert').waitFor()
  await enter('Atualizar relógio')
  await sync.waitFor()
  const blocked = p.waitForEvent('requestfailed', (r) => r.url().endsWith('/export'))
  const hold = Promise.withResolvers()
  await p.route(
    '**/wearables/*/export',
    async (route) => {
      const response = await route.fetch()
      assert.equal(response.status(), 200)
      hold.resolve()
      await blocked
      await route.fulfill({ response })
    },
    { times: 1 },
  )
  await exportWatch.press('Enter')
  await Promise.race([hold.promise, blocked])
  await enter('Fichas')
  await blocked
  await enter('Relógio')
  await sync.waitFor()
  assert.deepEqual(unexpected, [])
  await owner(access, { previous: invite.id }, 200, 'DELETE')
  await sync.click()
  await region.waitFor({ state: 'hidden' })
  await p.getByLabel('Seu e-mail', { exact: true }).waitFor()
  const reissued = await owner(access, { email, previous: null })
  const retry = { email, invite: reissued.invite }
  await api('portal/code', retry)
  await api('portal/confirm', { ...retry, code: await mail.code(1, email) })
  await p.goto(url + '/portal#vinculo=' + reissued.id)
  await enter('Relógio')
  await consent.check()
  await enter('Autorizar simulador')
  await sync.click()
  await run.waitFor()
  const db = new DatabaseSync(folder + '/personal.sqlite')
  db.prepare('UPDATE watch_consents SET expires=? WHERE binding=?').run(Date.now() - 1, reissued.id)
  db.close()
  await restart({ WEARABLES_SIMULATOR: '' })
  await enter('Atualizar portal')
  await region.getByText('Permissão encerrada', { exact: true }).waitFor()
  await region.getByText(/simulador está desligado/).waitFor()
  const retained = p.waitForEvent('download')
  await exportWatch.press('Enter')
  assert.equal(JSON.parse(readFileSync(await (await retained).path(), 'utf8')).activities.length, 2)
  // Replace the session cookie with a different student's real portal session during delivery.
  const another = await owner('student-access/' + workspaceId + '/' + data.students[1].id, {
    email: 'outra@example.org',
    previous: null,
  })
  const other = { email: another.email, invite: another.invite }
  await api('portal/code', other)
  const code = await mail.code(2, other.email)
  await p.route(
    '**/wearables/*/export',
    async (route) => {
      const response = await route.fetch()
      assert.equal(response.status(), 200)
      await api('portal/confirm', { ...other, code })
      await route.fulfill({ response })
    },
    { times: 1 },
  )
  const denied = p.waitForResponse(
    (r) => r.url().endsWith('/wearables/' + reissued.id) && r.status() === 401,
  )
  await exportWatch.press('Enter')
  await denied
  await p.getByLabel('Seu e-mail', { exact: true }).waitFor()
  assert.deepEqual(unexpected, ['personal-max-relogio.json'])
  assert.deepEqual(external, [])
  assert.deepEqual(errors, [])
  console.log(
    'OK · relógio simulado, UTC, revisão, exportação cancelável, duas abas, troca de aluno, vencimento, exclusão, foco e 320 a 1440 px',
  )
} finally {
  await browser.close()
  await stop()
  await mail.stop()
}
