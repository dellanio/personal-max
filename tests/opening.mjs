import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { existsSync, writeFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { checkTask, recipient, reference } from '../src/fieldTask.ts'
import { newRow } from '../src/model.ts'
import { client, launch } from './fixture.ts'

// Dedicated synthetic check. Each observation starts with a new profile, empty cache and no installed PWA.
const release = existsSync('dist/.vite/library.json')
if (process.argv.includes('--release')) assert.ok(release, 'Execute npm run check:release antes do ensaio.')
const { url, stop } = await launch(
  3931,
  release ? { NODE_ENV: 'production', PUBLIC_ORIGIN: 'https://personalmax.example' } : {},
)
let browser
try {
  const health = await fetch(url + '/api/health')
  assert.equal(health.status, 200)
  assert.deepEqual(await health.json(), { ok: true })
  assert.equal(
    health.headers.has('strict-transport-security'),
    release,
    'O modo da API deve corresponder ao pacote',
  )
  const trainer = client(url)
  await trainer('demo', {})
  const { workspaceId, revision, data } = await trainer('workspace')
  const student = data.students[0],
    block = student.weeks[0].blocks[0]
  block.title = 'Ficha de referência'
  block.rows = reference.map((r) => newRow(r.exercise, String(r.sets), String(r.reps), '', String(r.rest)))
  const saved = await trainer('workspace', { workspaceId, revision, data }, 200, 'PUT')
  const { token } = await trainer('publication/publish', {
    workspaceId,
    revision: saved.revision,
    student: student.id,
    block: block.id,
    previous: 0,
  })
  const { sheet } = await trainer('t/' + token)
  assert.equal(sheet.student.name, recipient)
  assert.equal(checkTask(sheet.block).next, -1, 'A ficha publicada deve seguir a referência de campo')
  console.log('Ficha de referência ·', release ? 'pacote e API de produção' : 'pacote e API internos')
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
  const network = { offline: false, latency: 100, downloadThroughput: 500000, uploadThroughput: 125000 }
  const cpuRate = 2
  const samples = []
  for (let i = 0; i < 5; i++) {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      locale: 'pt-BR',
    })
    const page = await ctx.newPage()
    const cdp = await ctx.newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions', network)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpuRate })
    await page.addInitScript(() => {
      const observer = new MutationObserver(() => {
        const button = document.querySelector('.go')
        if (!button || button.disabled || !button.getBoundingClientRect().width) return
        observer.disconnect()
        requestAnimationFrame(() => requestAnimationFrame(() => performance.mark('pm-ready')))
      })
      observer.observe(document, { childList: true, subtree: true })
    })
    await page.goto(url + '/t/' + token, { waitUntil: 'domcontentloaded' })
    const button = page.getByRole('button', { name: 'Iniciar treino', exact: true })
    await button.waitFor({ timeout: 12000 })
    await page.waitForFunction(() => performance.getEntriesByName('pm-ready').length > 0)
    const ms = await page.evaluate(() => Math.round(performance.getEntriesByName('pm-ready')[0].startTime))
    assert.ok(await button.isEnabled())
    await page.getByText('8 exercícios', { exact: true }).waitFor()
    samples.push(ms)
    console.log('Abertura', i + 1, ms, 'ms')
    await ctx.close()
  }
  const medianMs = samples.toSorted((a, b) => a - b)[2]
  const result = {
    mode: release ? 'production' : 'internal',
    fixture: 'field',
    chromium: browser.version(),
    processor: cpus()[0].model,
    cpuRate,
    network,
    samples,
    medianMs,
    goalMs: 2000,
  }
  writeFileSync('test-results/opening.json', JSON.stringify(result, null, 2) + '\n')
  console.log('Mediana', medianMs, 'ms · Meta de 2 s', medianMs <= 2000 ? 'atingida' : 'pendente')
  if (medianMs > 2000) process.exitCode = 1
} finally {
  await browser?.close()
  await stop()
}
