import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { existsSync, writeFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { checkTask, recipient, reference } from '../src/fieldTask.ts'
import { newRow } from '../src/model.ts'
import { watchStart, calibrate } from './openingProbe.mjs'
import { client, launch } from './fixture.ts'

// Dedicated synthetic check. Each observation starts with a new profile, empty cache and no installed PWA.
const release = existsSync('dist/.vite/library.json')
const profiles = process.argv.includes('--profiles')
if (profiles || process.argv.includes('--release'))
  assert.ok(release, 'Execute npm run check:release antes do ensaio.')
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
  await calibrate(browser)
  const normal = { offline: false, latency: 100, downloadThroughput: 500000, uploadThroughput: 125000 }
  const referenceProfile = {
    profile: 'reference',
    viewport: { width: 390, height: 844 },
    cpuRate: 2,
    network: normal,
    goalMs: 2000,
  }
  const runs = [referenceProfile]
  if (profiles)
    runs.push(
      {
        profile: 'compact',
        viewport: { width: 320, height: 640 },
        cpuRate: 2,
        network: normal,
        goalMs: null,
      },
      {
        profile: 'limited',
        viewport: { width: 360, height: 740 },
        cpuRate: 4,
        network: { offline: false, latency: 180, downloadThroughput: 250000, uploadThroughput: 62500 },
        goalMs: null,
      },
    )
  const setup = {
    mode: release ? 'production' : 'internal',
    fixture: 'field',
    measurement: 'emulated',
    chromium: browser.version(),
    processor: cpus()[0].model,
    deviceScaleFactor: 2,
  }
  const output = (run, samples, medianMs = null) => {
    const suffix = run.profile === 'reference' ? '' : '-' + run.profile
    const data = { ...setup, ...run, samples, medianMs }
    writeFileSync('test-results/opening' + suffix + '.json', JSON.stringify(data, null, 2) + '\n')
  }
  // An incomplete run must never inherit a median from a previous attempt.
  for (const run of runs) output(run, [])
  for (const run of runs) {
    const samples = []
    console.log('Perfil emulado ·', run.profile)
    for (let i = 0; i < 5; i++) {
      const ctx = await browser.newContext({
        viewport: run.viewport,
        deviceScaleFactor: setup.deviceScaleFactor,
        isMobile: true,
        hasTouch: true,
        locale: 'pt-BR',
      })
      try {
        const page = await ctx.newPage()
        const cdp = await ctx.newCDPSession(page)
        await cdp.send('Network.enable')
        await cdp.send('Network.emulateNetworkConditions', run.network)
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: run.cpuRate })
        await page.addInitScript(watchStart)
        await page.goto(url + '/t/' + token, { waitUntil: 'domcontentloaded' })
        const button = page.getByRole('button', { name: 'Iniciar treino', exact: true })
        await button.waitFor({ timeout: 12000 })
        await page.waitForFunction(() => performance.getEntriesByName('pm-ready').length > 0)
        const ms = await page.evaluate(() =>
          Math.round(performance.getEntriesByName('pm-ready')[0].startTime),
        )
        assert.ok(await button.isEnabled())
        await page.getByText('8 exercícios', { exact: true }).waitFor()
        samples.push(ms)
        console.log('Abertura', i + 1, ms, 'ms')
      } finally {
        await ctx.close()
        output(run, samples)
      }
    }
    const medianMs = samples.toSorted((a, b) => a - b)[2]
    output(run, samples, medianMs)
    console.log(
      'Mediana',
      medianMs,
      'ms',
      run.goalMs
        ? medianMs <= run.goalMs
          ? '· Meta de 2 s atingida'
          : '· Meta de 2 s pendente'
        : '· Perfil complementar',
    )
    if (run.goalMs && medianMs > run.goalMs) process.exitCode = 1
  }
} finally {
  await browser?.close()
  await stop()
}
