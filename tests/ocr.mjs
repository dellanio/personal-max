import assert from 'node:assert/strict'
import { jsPDF } from 'jspdf'
import { chromium } from 'playwright'
import { launch } from './fixture.ts'
import { readFileSync } from 'node:fs'
const { url, stop } = await launch(3997)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
const long = process.argv.includes('--20-pages')
const p = await browser.newPage({
  locale: 'pt-BR',
  ...(long
    ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
    : { viewport: { width: 1440, height: 960 } }),
})
p.setDefaultTimeout(long ? 25000 : 9000)
const modal = p.getByRole('dialog')
const btn = (name) => p.getByRole('button', { name, exact: true })
const errors = [],
  external = [],
  writes = []
p.on('pageerror', (e) => errors.push(e.message))
p.context().on('request', (r) => {
  if (/^https?:/.test(r.url()) && !r.url().startsWith(url + '/')) external.push(r.url())
  if (r.method() !== 'GET') writes.push(new URL(r.url()).pathname)
})
async function scan(doc, line, angle = 0) {
  const data = await p.evaluate(
    ({ line, angle }) => {
      const c = document.createElement('canvas')
      c.width = 1400
      c.height = 1800
      const ctx = c.getContext('2d')
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, c.width, c.height)
      ctx.fillStyle = 'black'
      ctx.translate(95, 190)
      ctx.rotate((angle * Math.PI) / 180)
      ctx.font = '46px Arial'
      if (Array.isArray(line)) {
        ctx.font = '34px Arial'
        line.forEach((fields, row) =>
          fields.forEach((field, i) => ctx.fillText(field, [0, 415, 595, 785, 1010][i], row * 85)),
        )
      } else if (line) ctx.fillText(line, 0, 0)
      else {
        ctx.fillStyle = '#ccc'
        ctx.fillRect(10, 18, 3, 2)
      }
      return c.toDataURL('image/png')
    },
    { line, angle },
  )
  doc.addImage(data, 'PNG', 0, 0, 210, 270)
}
const upload = async (doc) =>
  modal.locator('input[type=file]').setInputFiles({
    name: 'teste.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from(doc.output('arraybuffer')),
  })
const fit = async (name) => {
  for (const width of [320, 390, 768, 1440]) {
    await p.setViewportSize({ width, height: 900 })
    await p.evaluate(() => document.fonts.ready)
    assert.ok(await modal.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), name + ' ' + width)
    if (width === 320 || width === 1440)
      await p.screenshot({ path: 'test-results/' + name + '-' + width + '.png', animations: 'disabled' })
  }
}
async function standard() {
  const doc = new jsPDF({ compress: true })
  doc.text('Supino reto com barra 3 x 12 40 kg 60 s', 20, 40)
  doc.addPage()
  await scan(doc, 'Rosca direta 3 x 10 12,5 kg 60 s')
  doc.addPage()
  await scan(doc, 'Agachamento livre 4 x 8 15 kg 75 s', 3)
  doc.addPage()
  await scan(doc, '')
  const state = () => p.request.get(url + '/api/workspace').then((r) => r.json())
  await p.goto(url)
  await btn('Importar planilha ou PDF').click()
  const original = await state()
  writes.length = 0
  await upload(doc)
  await modal.getByText('Conferir leitura do PDF').waitFor()
  assert.equal(await modal.locator('.pdfRows').first().locator('p').count(), 1)
  const check = (i) => modal.getByRole('checkbox', { name: 'Ler página ' + i, exact: true })
  await check(2).waitFor()
  assert.equal(await check(1).count(), 0)
  for (const n of [2, 3, 4]) assert.ok(await check(n).isChecked())
  const start = btn('Ler páginas com OCR')
  await fit('ocr-escolha')
  // Terminate after PDF.js has sent Ready but before the document arrives.
  // Its pending request need not settle once the PDF worker is destroyed.
  await p.evaluate(() => {
    const send = Worker.prototype.postMessage
    Worker.prototype.postMessage = function (payload, ...args) {
      const result = send.call(this, payload, ...args)
      if (payload?.action === 'Ready') {
        Worker.prototype.postMessage = send
        queueMicrotask(() =>
          [...document.querySelectorAll('button')]
            .find((b) => b.textContent === 'Cancelar leitura')
            ?.click(),
        )
      }
      return result
    }
  })
  await start.press('Enter')
  await modal.getByText(/Leitura cancelada/).waitFor()
  await start.waitFor()
  // Also cancel while a page is in the OCR worker, then retry on the same file.
  const ready = p.waitForEvent('worker', (worker) => worker.url().includes('ocr.worker'))
  await start.click()
  const worker = await ready
  const closed = new Promise((done) => worker.once('close', done))
  assert.ok(await btn('Cancelar leitura').evaluate((el) => el === document.activeElement))
  await p.keyboard.press('Enter')
  await closed
  await start.waitFor()
  assert.ok(await start.evaluate((el) => el === document.activeElement))
  assert.equal(await modal.locator('.pdfRows').first().locator('p').count(), 1)
  assert.deepEqual((await state()).data, original.data)
  await check(4).uncheck()
  await start.click()
  await modal.getByText(/OCR concluído em 2 páginas/).waitFor({ timeout: 45000 })
  assert.equal(await check(2).count(), 0)
  assert.equal(await check(3).count(), 0)
  assert.ok(await check(4).isChecked())
  await start.click()
  await modal.getByText(/OCR concluído em 3 páginas/).waitFor({ timeout: 30000 })
  const origins = modal.locator('.pdfRows').first().locator('p')
  const items = await origins.allInnerTexts()
  assert.equal(items.length, 3, JSON.stringify(items))
  assert.match(items[0], /Pág. 1.*Supino/)
  assert.match(items[1], /Pág. 2.*12,5\s*kg/)
  assert.match(items[2], /Pág. 3.*Agachamento/i)
  await modal.getByText(/Páginas sem exercícios reconhecidos · 4/).waitFor()
  assert.ok(await btn('Revisar treinos').evaluate((el) => el === document.activeElement))
  assert.equal(await check(2).count(), 0)
  await btn('Revisar treinos').click()
  await modal.getByText('3 exercícios', { exact: false }).first().waitFor()
  const lines = modal.locator('.reviewLine')
  assert.equal(await lines.count(), 3)
  const row = lines.nth(1)
  assert.equal(await row.getByLabel('Carga (kg)', { exact: true }).inputValue(), '12,5')
  assert.equal(await row.getByLabel('Descanso (s)', { exact: true }).inputValue(), '60')
  const apply = btn('Adicionar à semana')
  assert.ok(await apply.isDisabled())
  assert.equal(await modal.getByRole('checkbox').count(), 2)
  await fit('ocr-revisao')
  for (const i of [1, 2]) {
    const target = lines.nth(i)
    const select = target.getByLabel('Exercício do catálogo')
    if (!(await select.inputValue()))
      await select.selectOption({ label: i === 1 ? 'Rosca direta' : 'Agachamento livre' })
    await target.getByRole('checkbox').check()
  }
  assert.ok(await apply.isEnabled())
  await row.getByLabel('Carga (kg)', { exact: true }).fill('13')
  assert.ok(await apply.isDisabled())
  await row.getByRole('checkbox').check()
  assert.deepEqual((await state()).data, original.data)
  assert.deepEqual(writes, [])
  assert.deepEqual(external, [])
  await apply.click()
  await p.getByText('Treino D', { exact: true }).waitFor()
  await p.waitForFunction(() => document.body.innerText.includes('Alterações salvas'))
  const current = await state()
  const newBlock = current.data.students[0].weeks[0].blocks.at(-1)
  assert.equal(newBlock.rows.length, 3)
  assert.equal(newBlock.rows[1].load, '13')
  assert.ok(!JSON.stringify(newBlock).includes('ocr'))
  assert.deepEqual(current.links, original.links)
  // An OCR confirmation is never permission to bypass a student's restriction.
  const removed = newBlock.rows[1].exercise
  const scope = current.workspaceId + '/' + current.data.students[0].id
  const restrict = await p.request.put(url + '/api/restrictions/' + scope, {
    headers: { 'X-Personal-Max': '1' },
    data: {
      revision: 0,
      rules: [{ kind: 'exercise', target: removed, until: '', timeZone: 'UTC', reason: '' }],
    },
  })
  assert.equal(restrict.status(), 200)
  await p.reload()
  await btn('Importar planilha ou PDF').click()
  const blank = new jsPDF({ compress: true })
  await scan(blank, '')
  await upload(blank)
  await start.click()
  await modal.getByText(/OCR concluído/).waitFor({ timeout: 30000 })
  assert.ok(await btn('Revisar treinos').isDisabled())
  await btn('Trocar arquivo').click()
  const table = new jsPDF({ compress: true })
  await scan(table, [
    ['Exercício', 'Séries', 'Reps', 'Carga (kg)', 'Descanso (min)'],
    ['Rosca direta', '3', '12', '8,5', '2'],
  ])
  table.addPage()
  await scan(table, [
    ['Exercício', 'Séries', 'Reps', 'Carga (lb)', 'Descanso (s)'],
    ['Supino reto com barra', '3', '10', '12,5', '60'],
  ])
  await upload(table)
  await start.click()
  await modal.getByText(/OCR concluído/).waitFor({ timeout: 30000 })
  assert.equal(await origins.count(), 2, await modal.innerText())
  await btn('Revisar treinos').click()
  assert.equal(await lines.first().getByLabel('Carga (kg)', { exact: true }).inputValue(), '8,5')
  assert.equal(await lines.first().getByLabel('Descanso (s)', { exact: true }).inputValue(), '120')
  const pounds = lines.nth(1)
  const choice = pounds.getByLabel('Exercício do catálogo')
  if (!(await choice.inputValue())) await choice.selectOption('73')
  await pounds.getByRole('checkbox').check()
  assert.match(await pounds.getByRole('alert').innerText(), /Carga.*em kg/)
  const confirmation = lines.first().getByRole('checkbox')
  await confirmation.check()
  assert.ok(await apply.isDisabled(), 'As exclusões continuam válidas depois de confirmar a leitura')
  const catalogue = lines.first().getByLabel('Exercício do catálogo')
  assert.equal(await catalogue.locator('option:enabled[value="' + removed + '"]').count(), 0)
  await catalogue.selectOption('73')
  assert.equal(await confirmation.isChecked(), false)
  assert.ok(await apply.isDisabled())
  await confirmation.check()
  assert.ok(await apply.isDisabled(), 'A carga em libras exige correção mesmo com a linha conferida')
  await pounds.getByLabel('Carga (kg)', { exact: true }).fill('5,67')
  assert.equal(await pounds.getByRole('checkbox').isChecked(), false)
  await pounds.getByRole('checkbox').check()
  assert.ok(await apply.isEnabled())
  assert.deepEqual((await state()).data, current.data)
  assert.deepEqual(external, [])
  assert.deepEqual(errors, [])
  assert.doesNotMatch(readFileSync('dist/offline.json', 'utf8'), /tesseract|traineddata|ocr\.worker/i)
  console.log(
    'OK · OCR local, PDF misto e inclinado, página ilegível, cancelamento, decimal e confirmação por linha',
  )
}

// PSS accounts for a shared page once across Chromium processes. Use only the
// current browser's PIDs, and discard incomplete samples rather than reporting zero.
async function browserMB(cdp) {
  if (process.platform !== 'linux') return null
  const { processInfo } = await cdp.send('SystemInfo.getProcessInfo')
  let kb = 0
  for (const { id } of processInfo) {
    if (!Number.isSafeInteger(id) || id < 1) return null
    try {
      const pss = readFileSync('/proc/' + id + '/smaps_rollup', 'utf8').match(/^Pss:\s+(\d+)\s+kB/m)
      if (!pss) return null
      kb += Number(pss[1])
    } catch (error) {
      if (['ENOENT', 'EACCES', 'EPERM', 'ESRCH'].includes(error.code)) return null
      throw error
    }
  }
  return kb ? Math.round((kb * 1024) / 100000) / 10 : null
}

async function longDocument() {
  const compact = process.argv.includes('--compact')
  const doc = new jsPDF({ compress: true })
  doc.text('Supino reto com barra 3 x 12 40 kg 60 s', 20, 40)
  for (let i = 2; i <= 20; i++) {
    doc.addPage()
    // Distinct rest times reveal missing, repeated or reordered pages.
    await scan(
      doc,
      compact
        ? 'Rosca direta 3 x 10 12,5 kg ' + (59 + i) + ' s'
        : [
            ['Exercício', 'Séries', 'Reps', 'Carga (kg)', 'Descanso (s)'],
            ['Rosca direta', '3', '10', '12,5', String(59 + i)],
          ],
    )
  }
  const cpu = await p.context().newCDPSession(p)
  await cpu.send('Emulation.setCPUThrottlingRate', { rate: 2 })
  await p.goto(url)
  await btn('Importar planilha ou PDF').click()
  const state = async () => (await (await p.request.get(url + '/api/workspace')).json()).data
  const original = await state()
  writes.length = 0
  const monitor = await browser.newBrowserCDPSession()
  const initial = await browserMB(monitor)
  const readings = []
  let pending, failure
  const timer = setInterval(() => {
    if (pending || failure) return
    pending = browserMB(monitor)
      .then((value) => {
        if (value !== null) readings.push(value)
      })
      .catch((e) => {
        failure = e
      })
      .finally(() => {
        pending = undefined
      })
  }, 250)
  let cancelMs, readMs, pages, missing
  try {
    await upload(doc)
    await modal.getByRole('checkbox', { name: 'Ler página 20', exact: true }).waitFor()
    const checked = modal.locator('input[type=checkbox]:checked')
    assert.equal(await checked.count(), 19)
    const start = btn('Ler páginas com OCR')
    const [worker] = await Promise.all([
      p.waitForEvent('worker', (w) => w.url().includes('ocr.worker')),
      start.click(),
    ])
    const cancelled = performance.now()
    await Promise.all([
      worker.waitForEvent('close', { timeout: 25000 }),
      modal.getByText(/Leitura cancelada/).waitFor(),
      btn('Cancelar leitura').click(),
    ])
    cancelMs = Math.round(performance.now() - cancelled)
    assert.equal(await checked.count(), 19)
    const rows = modal.locator('.pdfRows').first().locator('p')
    assert.equal(await rows.count(), 1)
    assert.deepEqual(await state(), original)
    const began = performance.now()
    await start.click()
    await modal.getByText(/OCR concluído em 19 páginas/).waitFor({ timeout: 420000 })
    readMs = Math.round(performance.now() - began)
    const all = await rows.allInnerTexts()
    assert.match(all[0], /Pág\. 1 .*Supino reto com barra.*40\s*kg/i)
    pages = all.map((row) => Number(/^Pág\. (\d+) · /.exec(row)?.[1]))
    const full = Array.from({ length: 20 }, (_, i) => i + 1)
    assert.deepEqual(
      pages,
      full.filter((n) => pages.includes(n)),
      'Ordem original e uma linha por página aceita',
    )
    missing = full.filter((n) => !pages.includes(n))
    if (missing.length)
      await modal
        .getByText('Páginas sem exercícios reconhecidos · ' + missing.join(', '), { exact: true })
        .waitFor()
    for (const text of all.slice(1)) assert.match(text, /Rosca direta.*12,5/i)
  } finally {
    clearInterval(timer)
    await pending
  }
  if (failure) throw failure
  await btn('Revisar treinos').click()
  const lines = modal.locator('.reviewLine')
  await lines.nth(pages.length - 1).waitFor()
  assert.equal(await lines.count(), pages.length)
  assert.equal(await lines.getByRole('checkbox').count(), pages.length - 1)
  assert.ok(await btn('Adicionar à semana').isDisabled())
  for (const [i, line] of (await lines.all()).entries()) {
    const name = i ? 'Rosca direta' : 'Supino reto com barra'
    const exercise = line.getByLabel('Exercício do catálogo', { exact: true })
    const reason = 'Exercício divergente na página ' + pages[i] + '. H04 · Repetir.'
    const source = await line.locator('.matchName small').innerText()
    assert.equal(source.split(' · ').at(-1).trim().toLowerCase(), name.toLowerCase(), reason)
    assert.equal(await exercise.inputValue(), i ? '91' : '73', reason)
    assert.equal(await exercise.locator('option:checked').innerText(), name, reason)
    for (const [label, expected] of Object.entries({
      Séries: '3',
      Repetições: i ? '10' : '12',
      'Carga (kg)': i ? '12,5' : '40',
      'Descanso (s)': String(59 + pages[i]),
    }))
      assert.equal(
        await line.getByLabel(label, { exact: true }).inputValue(),
        expected,
        'Página ' + pages[i] + ' · ' + label,
      )
  }
  assert.deepEqual(await state(), original)
  assert.deepEqual(writes, [])
  assert.deepEqual(external, [])
  assert.deepEqual(errors, [])
  console.log(
    JSON.stringify({
      layout: compact ? 'compact' : 'table',
      recognized: pages.length,
      missing,
      cancelMs,
      readMs,
      pssBaseMB: initial,
      pssPeakMB: readings.length ? Math.max(...readings) : null,
      samples: readings.length,
    }),
  )
  assert.deepEqual(missing, [], 'H04 · Repetir. A prévia alertou sobre páginas sem prescrição reconhecida.')
  console.log(
    'OK · 20 páginas emuladas, cancelamento, nova leitura, revisão obrigatória e rascunho preservado',
  )
}

try {
  if (long) await longDocument()
  else await standard()
} finally {
  await browser.close()
  await stop()
}
