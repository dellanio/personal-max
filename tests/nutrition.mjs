import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { unzipSync } from 'fflate'
import { chromium } from 'playwright'
import { date, identity, nutritionFixture, pdf, session } from './nutritionFixture.ts'

process.env.TMPDIR = resolve('test-results')
const f = await nutritionFixture(4031)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
const errors = []
const button = (page, name) => page.getByRole('button', { name, exact: true })
const click = (page, name) => button(page, name).click()
const setSession = async (page, client, portal) => {
  const [name, value] = client.cookie().split('=')
  await page.context().addCookies([
    {
      name,
      value,
      domain: 'localhost',
      path: portal ? '/api/portal' : '/',
      httpOnly: true,
      sameSite: 'Strict',
    },
  ])
}
const pageFor = async (client, portal = false) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 920 }, locale: 'pt-BR' })
  const page = await context.newPage()
  if (portal || client === f.author) await page.clock.install()
  page.setDefaultTimeout(6000)
  page.on('pageerror', (error) => errors.push(error.message))
  await setSession(page, client, portal)
  await page.goto(f.url + (portal ? '/portal#vinculo=' + f.binding : ''))
  return page
}
const fits = async (page, title) => {
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 920 })
    await page.evaluate(() => document.fonts.ready)
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth + 1 &&
          [...document.querySelectorAll('dialog,.nutrition,.nutrition article')].every(
            (item) => item.scrollWidth <= item.clientWidth + 1,
          ) &&
          [...document.querySelectorAll('.nutrition button')].every(
            (el) => el.getBoundingClientRect().height >= 48,
          ),
      ),
      title + ' a ' + width + 'px',
    )
    if (width === 320 || width === 1440)
      await page.screenshot({
        path: 'test-results/nutrition-' + title + '-' + width + '.png',
        fullPage: true,
        animations: 'disabled',
      })
  }
}
const focused = (target) => target.evaluate((el) => el === document.activeElement)
const refresh = (page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
async function interrupt(page, path, area, truncated = false) {
  await page.route(
    '**/api/' + path,
    (route) =>
      truncated
        ? route.fulfill({ status: 200, contentType: 'application/json', body: '{"enabled":' })
        : route.abort(),
    { times: 1 },
  )
  await refresh(page)
  await area.getByRole('alert').waitFor()
  assert.equal(await area.locator('form, input').count(), 0, 'o rascunho deve sair do DOM')
  assert.equal(await area.getByText(identity.name, { exact: true }).count(), 0)
}
async function waitForRoute(promise) {
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(Error('A requisição esperada não chegou.')), 10000)
  })
  try {
    await Promise.race([promise, timeout])
  } finally {
    clearTimeout(timer)
  }
}

try {
  await f.enable()
  const owner = await pageFor(f.owner)
  await click(owner, 'Minha conta')
  assert.equal(await button(owner, 'Planos alimentares').count(), 0)
  const author = await pageFor(f.author)
  const profile = button(author, 'Minha conta')
  await profile.focus()
  await author.keyboard.press('Enter')
  await button(author, 'Planos alimentares').press('Enter')
  const panel = author.getByRole('dialog', { name: 'Planos alimentares' })
  await panel.getByText(identity.name, { exact: true }).waitFor()
  assert.ok(await panel.evaluate((el) => el.contains(document.activeElement)))
  await panel.getByText(/Nenhuma autorização/).waitFor()
  const pupil = await pageFor(f.pupil, true)
  await button(pupil, 'Alimentação').press('Enter')
  const input = pupil.getByLabel('Código do profissional', { exact: true })
  await input.fill('00000000000000000000')
  await input.press('Enter')
  await pupil.getByRole('alert').waitFor()
  const invite = async () => {
    const last = (await panel.getByLabel('Código de vínculo').count())
      ? await panel.getByLabel('Código de vínculo').inputValue()
      : ''
    const generated = author.waitForResponse((r) => r.url().endsWith('/invite'))
    await click(panel, 'Gerar código de vínculo')
    await generated
    const field = panel.getByLabel('Código de vínculo')
    await field.waitFor()
    await author.waitForFunction(
      (previous) => document.querySelector('[aria-label="Código de vínculo"]')?.value !== previous,
      last,
    )
    const code = await field.inputValue()
    assert.match(code, /^[0-9A-F]{20}$/)
    await input.fill(code)
    await input.press('Enter')
    await pupil.getByText(identity.name, { exact: true }).waitFor()
    await pupil.getByText(identity.registration, { exact: true }).waitFor()
  }
  await invite()
  await fits(pupil, 'consentimento')
  await click(pupil, 'Recusar vínculo')
  await input.waitFor()
  const area = pupil.getByRole('region', { name: 'Plano alimentar' })
  await input.fill('A0B1')
  for (const truncated of [false, true]) {
    await interrupt(pupil, f.portal, area, truncated)
    await refresh(pupil)
    await input.waitFor()
    assert.equal(await input.inputValue(), 'A0B1')
    assert.equal(await area.getByRole('alert').count(), 0)
  }
  await click(pupil, 'Fichas')
  await click(pupil, 'Alimentação')
  await input.waitFor()
  assert.equal(await input.inputValue(), '')
  await invite()
  await button(pupil, 'Autorizar profissional').press('Enter')
  await pupil.getByText(/Ainda não há plano/).waitFor()
  await click(panel, 'Atualizar vínculos')
  const planFile = panel.getByLabel('PDF do plano', { exact: true })
  await planFile.waitFor()
  assert.equal(await panel.getByText('Escolher PDF', { exact: true }).count(), 1)
  await planFile.focus()
  assert.ok(await focused(planFile))
  const startDate = panel.getByLabel('Válido de', { exact: true })
  const endDate = panel.getByLabel('Válido até', { exact: true })
  await startDate.fill(date(3))
  await endDate.fill(date(2))
  assert.ok(await endDate.evaluate((el) => el.validity.rangeUnderflow))
  await panel.getByText(/O fim da vigência/).waitFor()
  await startDate.fill(date())
  const send = async (file, label) => {
    await panel
      .getByLabel('PDF do plano')
      .setInputFiles({ name: 'teste.pdf', mimeType: 'application/pdf', buffer: file })
    await panel.getByText('teste.pdf', { exact: true }).waitFor()
    await endDate.fill(date(8))
    const display = (day) => day.split('-').reverse().join('/')
    await panel
      .getByText('Vigência de ' + display(date()) + ' a ' + display(date(8)) + ' (UTC)', { exact: true })
      .waitFor()
    await click(panel, label)
  }
  await send(Buffer.from('Arquivo inválido'), 'Enviar plano')
  await panel.getByRole('alert').waitFor()
  const first = pdf('Plano inicial')
  const fillDraft = async () => {
    await planFile.setInputFiles({ name: 'rascunho.pdf', mimeType: 'application/pdf', buffer: first })
    await startDate.fill(date(1))
    await endDate.fill(date(8))
  }
  const emptyDraft = async () => {
    await planFile.waitFor()
    assert.equal(await planFile.evaluate((el) => el.files.length), 0)
    assert.equal(await startDate.inputValue(), date())
    assert.equal(await endDate.inputValue(), '')
    assert.equal(await panel.getByRole('alert').count(), 0)
  }
  await click(panel, 'Atualizar vínculos')
  await panel.getByRole('alert').waitFor({ state: 'hidden' })
  await author.clock.pauseAt(new Date(Date.now() + 1000))
  await fillDraft()
  for (const truncated of [false, true]) {
    await interrupt(author, f.desk, panel, truncated)
    assert.equal(await panel.getByText('rascunho.pdf').count(), 0)
    assert.equal(await button(panel, 'Enviar plano').count(), 0)
    await refresh(author)
    await planFile.waitFor()
    assert.equal(await planFile.evaluate((el) => el.files[0]?.name), 'rascunho.pdf')
    assert.equal(await startDate.inputValue(), date(1))
    assert.equal(await endDate.inputValue(), date(8))
    assert.equal(await panel.getByRole('alert').count(), 0)
  }
  await startDate.fill(date())
  await click(panel, 'Enviar plano')
  await panel.getByText(/Versão 1/).waitFor()
  assert.equal(await panel.getByText('teste.pdf', { exact: true }).count(), 0)
  await fits(author, 'profissional')
  await click(pupil, 'Atualizar alimentação')
  await pupil.getByText(/Versão 1/).waitFor()
  await fits(pupil, 'aluno')
  await pupil.route(
    '**/api/' + f.portal,
    async (route) => {
      const response = await route.fetch()
      const data = await response.json()
      delete data.grant.author
      await route.fulfill({ response, json: data })
    },
    { times: 1 },
  )
  await click(pupil, 'Atualizar alimentação')
  await pupil.getByRole('alert').waitFor()
  assert.equal(await button(pupil, 'Baixar plano (PDF)').count(), 0)
  await click(pupil, 'Atualizar alimentação')
  await pupil.getByText(/Versão 1/).waitFor()
  const download = async (label) => {
    const pending = pupil.waitForEvent('download')
    await click(pupil, label)
    return readFileSync(await (await pending).path())
  }
  assert.deepEqual(await download('Baixar plano (PDF)'), first)
  const archive = unzipSync(await download('Exportar alimentação'))
  assert.deepEqual(Buffer.from(archive['plano.pdf']), first)
  const second = pdf('Plano substituto')
  await fillDraft()
  await interrupt(author, f.desk, panel)
  const alternate = await pageFor(f.author)
  await click(alternate, 'Minha conta')
  await click(alternate, 'Planos alimentares')
  await alternate.getByLabel('PDF do plano').setInputFiles({
    name: 'atualizado.pdf',
    mimeType: 'application/pdf',
    buffer: second,
  })
  await alternate.getByLabel('Válido até', { exact: true }).fill(date(8))
  await click(alternate, 'Substituir plano')
  await alternate.getByText(/Versão 2/).waitFor()
  await alternate.close()
  await refresh(author)
  await panel.getByText(/Versão 2/).waitFor()
  await emptyDraft()
  await fillDraft()
  await interrupt(author, f.desk, panel)
  await setSession(author, f.owner, false)
  const refused = author.waitForResponse((r) => r.url().endsWith(f.desk) && r.status() === 403)
  await refresh(author)
  await refused
  await panel.getByText(/Área alimentar indisponível/).waitFor()
  assert.equal(await panel.locator('input').count(), 0)
  await setSession(author, f.author, false)
  await refresh(author)
  await emptyDraft()
  await fillDraft()
  await interrupt(author, f.desk, panel)
  await author.keyboard.press('Escape')
  await panel.waitFor({ state: 'hidden' })
  await profile.press('Enter')
  await click(author, 'Planos alimentares')
  await emptyDraft()
  await author.clock.resume()
  await click(pupil, 'Atualizar alimentação')
  await pupil.getByText(/Versão 2/).waitFor()
  assert.deepEqual(await download('Baixar plano (PDF)'), second)
  await click(panel, 'Retirar plano')
  await click(panel, 'Confirmar retirada')
  await panel.getByText(/Retirado/).waitFor()
  await click(pupil, 'Atualizar alimentação')
  await pupil.getByText(/Retirado/).waitFor()
  assert.equal(await button(pupil, 'Baixar plano (PDF)').count(), 0)
  await send(second, 'Enviar plano')
  await panel.getByText(/Versão 3/).waitFor()
  await click(pupil, 'Atualizar alimentação')
  const downloads = []
  pupil.on('download', (download) => downloads.push(download))
  const other = session(f.url)
  await f.bind(other, f.data.students[1].id)
  // Keep periodic reads outside the simulated cookie switch and server restarts.
  // Resume the shared clock before loading the second tab.
  await pupil.clock.pauseAt(new Date(Date.now() + 1000))
  await pupil.route(
    '**/api/' + f.portal + '/export',
    async (route) => {
      const response = await route.fetch()
      assert.equal(response.status(), 200)
      await setSession(pupil, other, true)
      await route.fulfill({ response })
    },
    { times: 1 },
  )
  const denied = pupil.waitForResponse((r) => r.url().endsWith(f.portal) && r.status() === 401)
  await click(pupil, 'Exportar alimentação')
  await denied
  await pupil.getByRole('alert').waitFor()
  assert.equal(downloads.length, 0, 'a troca do vínculo durante a exportação bloqueia o ZIP')
  await setSession(pupil, f.pupil, true)
  await click(pupil, 'Atualizar alimentação')
  await pupil.getByText(/Versão 3/).waitFor()
  await pupil.route(
    '**/api/' + f.portal + '/document',
    async (route) => {
      const response = await route.fetch()
      assert.equal(response.status(), 200)
      await f.restart({ NUTRITION_AUTHORS: '[' }, true)
      await route.fulfill({ response })
    },
    { times: 1 },
  )
  await click(pupil, 'Baixar plano (PDF)')
  await pupil.getByText(/Entrega suspensa/).waitFor()
  await f.restart({ NUTRITION_AUTHORS: JSON.stringify([f.credentials]) })
  await click(pupil, 'Atualizar alimentação')
  await button(pupil, 'Baixar plano (PDF)').waitFor()
  assert.equal(downloads.length, 0, 'a suspensão durante o download impede a entrega do PDF')
  await pupil.clock.resume()
  const sibling = await pupil.context().newPage()
  sibling.setDefaultTimeout(6000)
  await sibling.goto(pupil.url())
  await click(sibling, 'Alimentação')
  const block = Promise.withResolvers(),
    release = Promise.withResolvers()
  await pupil.route(
    '**/api/portal/nutrition/*/document',
    async (route) => {
      const response = await route.fetch()
      assert.equal(response.status(), 200)
      block.resolve()
      await release.promise
      await route.fulfill({ response })
    },
    { times: 1 },
  )
  await click(pupil, 'Baixar plano (PDF)')
  await waitForRoute(block.promise)
  await click(sibling, 'Revogar autorização')
  // Hold the real background GET, then confirm exactly once while it is outstanding.
  const reading = Promise.withResolvers(),
    allowRead = Promise.withResolvers(),
    finished = Promise.withResolvers()
  let revocations = 0
  sibling.on('request', (r) => {
    if (r.method() === 'POST' && r.url().endsWith(f.portal + '/revoke')) revocations++
  })
  await sibling.route(
    '**/api/' + f.portal,
    async (route) => {
      const response = await route.fetch()
      assert.equal(response.status(), 200)
      assert.ok((await response.json()).grant)
      reading.resolve()
      await allowRead.promise
      try {
        await route.fulfill({ response })
      } finally {
        finished.resolve()
      }
    },
    { times: 1 },
  )
  await sibling.clock.fastForward(16000)
  await waitForRoute(reading.promise)
  try {
    const revoked = sibling.waitForResponse(
      (r) => r.url().endsWith(f.portal + '/revoke') && r.status() === 200,
    )
    await click(sibling, 'Confirmar revogação')
    await revoked
    await sibling.getByLabel('Código do profissional').waitFor()
  } finally {
    allowRead.resolve()
    release.resolve()
  }
  await waitForRoute(finished.promise)
  await pupil.getByLabel('Código do profissional').waitFor()
  assert.equal(revocations, 1)
  assert.equal((await f.pupil.request(f.portal)).grant, null)
  assert.equal(await button(sibling, 'Baixar plano (PDF)').count(), 0)
  assert.equal(downloads.length, 0, 'um arquivo suspenso não deve ser entregue após revogação')
  // Even two authorizations for the same people at revision zero have independent drafts.
  const grant = await f.grant()
  await click(panel, 'Atualizar vínculos')
  await panel.getByText(/Ainda não há plano/).waitFor()
  await fillDraft()
  await interrupt(author, f.desk, panel)
  await f.pupil.request(f.portal + '/revoke', { grant })
  assert.notEqual(await f.grant(), grant)
  await refresh(author)
  await emptyDraft()
  await author.keyboard.press('Escape')
  await panel.waitFor({ state: 'hidden' })
  assert.ok(await focused(profile))
  const cache = await pupil.evaluate(async () => {
    await navigator.serviceWorker.ready
    const entries = await Promise.all(
      (await caches.keys()).map(async (key) =>
        (await (await caches.open(key)).keys()).map((r) => new URL(r.url).pathname),
      ),
    )
    return { paths: entries.flat(), local: localStorage.length, session: sessionStorage.length }
  })
  assert.ok(!cache.paths.some((path) => path.startsWith('/api/') || /\.(pdf|zip)$/.test(path)))
  assert.ok(
    !cache.paths.some((path) => path.startsWith('/assets/Nutrition-')),
    'o módulo privado deve ficar fora do cache do treino',
  )
  assert.equal(cache.local, 0)
  assert.equal(cache.session, 0)
  assert.deepEqual(errors, [])
  console.log(
    'OK · alimentação, rascunhos privados, PDF e ZIP, troca de autorização, revisão, revogação em duas abas, consulta automática, cache, teclado, foco e telas de 320 a 1440 px',
  )
} finally {
  await browser.close()
  await f.stop()
}
