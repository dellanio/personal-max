import { strict as assert } from 'node:assert'
import { chromium } from 'playwright'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { once } from 'node:events'
import { catalog } from '../scripts/libraryCandidates.ts'
import { buildReviewKit } from '../scripts/review-library.mjs'

mkdirSync('test-results', { recursive: true })
const temp = mkdtempSync(resolve('test-results', 'review-'))
const file = pathToFileURL(join(temp, 'index.html')).href
const log = []
let browser, server
try {
  const inventory = JSON.parse(readFileSync('docs/biblioteca/revisoes.json', 'utf8'))
  for (const change of Object.values(inventory.changes)) {
    delete change.coach
    delete change.rights
    delete change.returned
  }
  const files = await buildReviewKit(inventory)
  assert.equal(Object.keys(files).filter((f) => f.startsWith('media/')).length, 780)
  assert.equal(Object.keys(files).filter((f) => f.endsWith('.mp4')).length, 276)
  for (const [path, bytes] of Object.entries(files)) {
    const dst = join(temp, path)
    assert.ok(dst.startsWith(temp + '/'))
    mkdirSync(dirname(dst), { recursive: true })
    writeFileSync(dst, bytes)
  }
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
  const { createReviewServer } = await import(pathToFileURL(join(temp, 'local.mjs')).href)
  server = createReviewServer()
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port + '/'
  assert.equal((await fetch(origin + 'local.mjs')).status, 404)
  assert.equal((await fetch(origin + 'revisoes.json')).status, 404)
  assert.equal((await fetch(origin + 'creditos.txt', { method: 'POST' })).status, 405)
  const rope = catalog.find((e) => e.id === 'f148').video.slice(1)
  const part = await fetch(origin + rope, { headers: { range: 'bytes=1-22' } })
  assert.equal(part.status, 206)
  assert.deepEqual(Buffer.from(await part.arrayBuffer()), files[rope].subarray(1, 23))
  const local = await browser.newPage()
  await local.goto(origin)
  await local.getByRole('heading', { level: 1, name: 'Pular corda' }).waitFor()
  await local.waitForFunction(() => document.querySelector('video')?.videoWidth === 640)
  await local.getByRole('button', { name: 'Próximo quadro' }).click()
  await local.waitForFunction(() => document.querySelector('video').currentTime > 0)
  await local.close()
  let exported
  for (const width of [1440, 768, 390, 320]) {
    const p = await browser.newPage({
      viewport: { width, height: 900 },
      locale: 'pt-BR',
      reducedMotion: 'reduce',
    })
    p.setDefaultTimeout(8000)
    p.on('pageerror', (e) => log.push(e.message))
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) log.push(r.url())
    })
    await p.context().setOffline(true)
    const btn = (name) => p.getByRole('button', { name, exact: true })
    const fits = async () =>
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), width + 'px')
    const openList = async () => {
      if (await btn('Abrir fila').isVisible()) await btn('Abrir fila').click()
    }
    const entry = async (id) => {
      await openList()
      await p.getByRole('searchbox').fill(id)
      await p.locator('[data-exercise="' + id + '"]').click()
      await p.locator('h1').waitFor()
    }
    try {
      await p.goto(file)
    } catch (err) {
      if (!String(err).includes('ERR_BLOCKED_BY_ADMINISTRATOR')) throw err
      // Some managed browsers disallow file:// navigation. Replay only the exported
      // files in memory with the network offline and fail any external request.
      const origin = 'http://127.0.0.1:17538/'
      await p.route(origin + '**', (route) => {
        const path = route.request().url().slice(origin.length)
        if (!Object.hasOwn(files, path)) return route.abort()
        if (path.endsWith('.mp4')) {
          const body = files[path]
          const range = route
            .request()
            .headers()
            .range?.match(/^bytes=(\d+)-(\d*)$/)
          const start = Number(range?.[1] || 0),
            end = Number(range?.[2] || body.length - 1)
          return route.fulfill({
            status: range ? 206 : 200,
            contentType: 'video/mp4',
            headers: {
              'accept-ranges': 'bytes',
              ...(range ? { 'content-range': 'bytes ' + start + '-' + end + '/' + body.length } : {}),
            },
            body: body.subarray(start, end + 1),
          })
        }
        return route.fulfill({ path: join(temp, path) })
      })
      p.removeAllListeners('request')
      p.on('request', (r) => {
        if (!r.url().startsWith(origin) && !r.url().startsWith('data:') && !r.url().startsWith('blob:'))
          log.push(r.url())
      })
      await p.goto(origin + 'index.html')
    }
    await p.getByRole('heading', { level: 1, name: 'Pular corda' }).waitFor()
    await p.waitForFunction(() => document.querySelector('video')?.videoWidth === 640)
    await p.evaluate(() => document.fonts.ready)
    await fits()
    if (width === 1440 || width === 390)
      await p.screenshot({ path: 'test-results/review-' + width + '.png' })
    if (width === 1440) {
      await btn('Próximo quadro').click()
      await p.waitForFunction(() => document.querySelector('video').currentTime > 0)
      await btn('Quadro anterior').click()
      await p.waitForFunction(() => document.querySelector('video').currentTime === 0)
      await btn('Reproduzir').click()
      await p.waitForFunction(() => document.querySelector('video').currentTime > 0.1)
      await btn('Pausar').click()
      await p.getByRole('slider').press('End')
      await p.waitForFunction(() => document.querySelector('video').currentTime > 5.9)
      await p.getByLabel('Velocidade').selectOption('0.5')
      assert.equal(await p.locator('video').evaluate((video) => video.playbackRate), 0.5)
      assert.ok(await btn('Exportar pareceres').isDisabled())
      await btn('Aprovar').click()
      await p
        .getByRole('alert')
        .filter({ hasText: /Informe um código/ })
        .waitFor()
      await p.getByLabel('Código do responsável').fill('Teste técnico')
      await btn('Pedir ajuste').click()
      await p
        .getByRole('alert')
        .filter({ hasText: /Descreva o ajuste/ })
        .waitFor()
      await p.getByLabel('Observação').fill('Rever o início do movimento.')
      await btn('Pedir ajuste').click()
      assert.ok(await btn('Aprovar').isDisabled(), 'um ajuste local bloqueia a versão')
      await btn('Direitos').click()
      assert.ok(await btn('Aprovar').isEnabled(), 'outro papel tem parecer independente')
      await p.getByLabel('Código do responsável').fill('Teste autoral')
      await btn('Aprovar').click()
      await p.reload()
      const [download] = await Promise.all([p.waitForEvent('download'), btn('Exportar pareceres').click()])
      exported = readFileSync(await download.path())
      const { opinions } = JSON.parse(exported)
      assert.equal(opinions.length, 2)
      assert.deepEqual(
        opinions.map((x) => [x.id, x.role, x.decision, x.by]),
        [
          ['f148', 'coach', 'changes', 'Teste técnico'],
          ['f148', 'rights', 'approved', 'Teste autoral'],
        ],
      )
      await p.locator('select[name="scope"]').selectOption('pilot')
      assert.equal(await p.locator('[data-exercise]').count(), 12)
      await p.locator('select[name="scope"]').selectOption('3-10')
      assert.equal(await p.locator('[data-exercise]').count(), 13)
      await p.locator('select[name="scope"]').selectOption('all')
    } else {
      await p
        .locator('input[type=file]')
        .setInputFiles({ name: 'transferencia.json', mimeType: 'application/json', buffer: exported })
      await p.getByText(/2 pareceres carregados/).waitFor()
    }
    assert.ok(await btn('Aprovar').isDisabled(), 'o ajuste persiste após recarregar ou importar')
    await p.getByText(/Ajuste solicitado por Teste técnico/).waitFor()
    await p.getByText('0 aprovações · 1 pedido de ajuste', { exact: true }).waitFor()
    await entry('pm321')
    assert.ok(await btn('Aprovar').isEnabled(), 'outro item permanece disponível')
    await p.waitForFunction(
      () =>
        Array.from(document.querySelectorAll('main figure img')).filter((i) => i.naturalWidth > 0)
          .length === 2,
    )
    await fits()
    await btn('Direitos').click()
    await p
      .getByText(/LicenseRef-PersonalMax-Original/)
      .first()
      .waitFor()
    await fits()
    await entry('pm303')
    await p.waitForFunction(
      (path) => document.querySelector('video')?.src.endsWith(path),
      catalog.find((e) => e.id === 'pm303').video,
    )
    await fits()
    await btn('Como revisar').click()
    await p.getByRole('dialog').waitFor()
    await p.keyboard.press('Escape')
    await p.getByRole('dialog').waitFor({ state: 'hidden' })
    await p.close()
  }
  assert.deepEqual(log, [])
  console.log('OK · kit offline, 390 itens, navegação, dois papéis, pareceres, exportação, 320 a 1440 px')
} finally {
  await browser?.close()
  server?.close()
  rmSync(temp, { force: true, recursive: true })
}
