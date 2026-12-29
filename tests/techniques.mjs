import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { chromium } from 'playwright'
import { launch } from './fixture.ts'

const { url, stop } = await launch(3939)
const button = (root, name) => root.getByRole('button', { name, exact: true })
const click = (root, name) => button(root, name).click()
const errors = []
let browser
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
  const p = await browser.newPage({ viewport: { width: 1440, height: 1024 }, locale: 'pt-BR' })
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(5500)
  const call = async (path, data, method = data ? 'POST' : 'GET') => {
    const r = await p.request.fetch(url + '/api/' + path, {
      method,
      headers: { 'X-Personal-Max': '1' },
      data,
    })
    assert.equal(r.status(), 200, path)
    return r.json()
  }
  await call('demo', {})
  const home = await call('workspace'),
    b = home.data.students[0].weeks[0].blocks[0]
  b.rows = b.rows.slice(0, 3)
  b.rows.forEach((r, i) => {
    r.sets = i === 1 ? '3' : '2'
    r.rest = '60'
    r.reps = '10'
  })
  b.rows[2].load = '20'
  const { revision } = await call('workspace', home, 'PUT')
  const { token } = await call('publication/publish', {
    workspaceId: home.workspaceId,
    revision,
    student: home.data.students[0].id,
    block: b.id,
    previous: 0,
  })
  const { sheet } = await call('t/' + token)
  await p.goto(url)
  const d = p.locator('dialog.techniqueDialog')
  const open = () => click(p, 'Técnicas de intensidade')
  const apply = () => click(d, 'Aplicar técnica')
  async function pdfText() {
    const download = p.waitForEvent('download')
    await click(p, 'Baixar PDF')
    const file = await download
    const task = getDocument({
      data: new Uint8Array(await readFile(await file.path())),
      useSystemFonts: true,
    })
    const doc = await task.promise
    const contents = (await (await doc.getPage(1)).getTextContent()).items.map((x) => x.str).join(' ')
    await task.destroy()
    return contents
  }
  const series = p.locator('.workout .sets input')
  await open()
  assert.ok((await button(d, 'Aplicar técnica').boundingBox()).height >= 48, 'Ação principal de 48 px')
  await d.getByText(/linhas 1 e 2/).waitFor()
  assert.ok(await button(d, 'Aplicar técnica').isDisabled())
  await click(d, 'Fechar')
  await series.nth(1).fill('2')
  // Identical timing outside a circuit must not make its end ambiguous on paper.
  await series.last().press('Alt+d')
  assert.equal(await series.count(), 4)
  await open()
  await click(d, 'Circuito')
  await d.getByLabel('Começar pelo exercício').selectOption('1')
  await d.getByLabel('Transição (s)').fill('60')
  await apply()
  const circuit = await pdfText()
  await p.locator('.workout .rest input').first().press('Tab')
  const reached = await p.locator('.techBand').evaluate((el) => el === document.activeElement)
  await series.nth(1).press('Enter')
  const checks = { limits: circuit.includes('Exercícios 2 a 3'), tab: reached, enter: await d.isVisible() }
  assert.deepEqual(checks, { limits: true, tab: true, enter: true })
  await p.keyboard.press('Escape')
  await p.getByTitle('Desfazer', { exact: true }).click()
  await p.getByTitle('Desfazer', { exact: true }).click()
  assert.equal(await series.count(), 3)
  for (const kind of ['Tri-set', 'Circuito', 'Supersérie']) {
    await open()
    await click(d, kind)
    if (kind === 'Circuito') await d.getByLabel('Quantidade de exercícios').selectOption('3')
    await apply()
    await p.locator('.techBand').getByText(kind, { exact: true }).waitFor()
    assert.ok((await pdfText()).includes(kind + ' · 2 voltas'))
    await p.locator('.techBand').click()
    await click(d, 'Desfazer vínculo')
  }
  await open()
  await d.getByLabel('Transição (s)').fill('5')
  await d.getByLabel('Descanso (s)').fill('60')
  await apply()
  assert.ok(await series.first().evaluate((el) => el.readOnly))
  await series.first().press('Alt+ArrowDown')
  assert.equal(await p.locator('.workout .load input').first().inputValue(), '40')
  await p.locator('.techBand').click()
  await d.getByLabel('Voltas').fill('3')
  assert.ok(await button(d, 'Salvar técnica').isDisabled())
  await d.getByRole('checkbox').check()
  await click(d, 'Salvar técnica')
  assert.deepEqual(await series.evaluateAll((els) => els.map((el) => el.value)), ['3', '3', '2'])
  await p.getByTitle('Desfazer', { exact: true }).click()
  assert.deepEqual(await series.evaluateAll((els) => els.map((el) => el.value)), ['2', '2', '2'])
  await open()
  await click(d, 'Drop-set')
  await d.getByLabel('Carga da etapa 2').fill('25')
  await d.getByLabel('Repetições da etapa 2').fill('8')
  assert.ok(await button(d, 'Aplicar técnica').isDisabled())
  await d.getByLabel('Carga da etapa 2').fill('15')
  await click(d, 'Adicionar redução')
  await d.getByLabel('Carga da etapa 3').fill('10')
  await d.getByLabel('Repetições da etapa 3').fill('6')
  await d.getByLabel('Transição (s)').fill('0')
  await d.getByLabel('Descanso (s)').fill('0')
  for (const width of [1440, 320, 390]) {
    await p.setViewportSize({ width, height: width === 1440 ? 1024 : 844 })
    assert.ok(await d.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
    if (width !== 320)
      await p.screenshot({ path: 'test-results/tecnicas-' + width + '.png', animations: 'disabled' })
  }
  await apply()
  await p.setViewportSize({ width: 1440, height: 1024 })
  await p.locator('.editorFooter').getByText('Alterações salvas', { exact: true }).waitFor()
  await p.reload()
  await p.locator('.techBand').nth(1).waitFor()
  await p.screenshot({ path: 'test-results/treino-tecnicas.png', animations: 'disabled' })
  const contents = await pdfText()
  assert.match(contents, /Bi-set.*2 voltas.*5 s de transição.*60 s após a volta/)
  assert.match(contents, /Drop-set.*2 séries.*Etapa 2.*15 kg.*Etapa 3.*10 kg/)
  await click(p, 'Visualizar')
  await p
    .locator('.preview')
    .getByText(/Bi-set.*2 voltas/)
    .first()
    .waitFor()
  await p.keyboard.press('Escape')
  await click(p, 'Publicar treino')
  await click(p, 'Confirmar publicação')
  const link = await p.locator('#shareUrl').inputValue()
  await click(p, 'Fechar')
  assert.equal((await call('workspace')).data.students[0].weeks[0].blocks[0].techniques.length, 2)
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' })
  const holder = await mobile.newPage()
  await holder.goto(url + '/mark.svg')
  const m = await mobile.newPage()
  m.on('pageerror', (e) => errors.push(e.message))
  m.setDefaultTimeout(7000)
  // Restore a real linear version, one set away from finishing, after its link became advanced.
  await m.goto(url + '/mark.svg')
  await m.evaluate(
    ({ sheet, token }) => {
      const sets = sheet.block.rows.flatMap((r) =>
        Array.from({ length: +r.sets }, (_, i) => ({ set: i + 1, row: r.id, reps: r.reps, load: r.load })),
      )
      sets.pop()
      localStorage.setItem(
        'personalmax:' + token,
        JSON.stringify({
          sheet,
          logs: [],
          queue: [],
          progress: { sheet, sets, started: Date.now() - 300000, loads: {}, until: 0, paused: 0 },
        }),
      )
    },
    { sheet, token },
  )
  await m.goto(link)
  await m.getByText('6 de 7 séries', { exact: true }).waitFor()
  await m.waitForFunction((token) => !localStorage.getItem('personalmax:' + token), token)
  await click(m, 'Concluir série')
  await m.getByText('Seu treino foi registrado.').waitFor()
  await click(m, 'Voltar ao treino')
  await m
    .getByText(/Bi-set.*2 voltas/)
    .first()
    .waitFor()
  await m.waitForFunction(() => navigator.serviceWorker.controller)
  await m.context().setOffline(true)
  await click(m, 'Iniciar treino')
  const current = async (text) => m.locator('.session').getByText(text, { exact: true }).waitFor()
  const complete = async (drop = false) => {
    await m.waitForTimeout(375)
    await click(m, drop ? 'Concluir etapa' : 'Concluir série')
  }
  const skip = async (seconds) => {
    const pause = m.locator('.restBar b')
    await pause.waitFor()
    const left = await pause.textContent()
    const elapsed = left.split(':').reduce((a, n) => 60 * a + Number(n), 0)
    assert.ok(elapsed <= seconds && elapsed >= seconds - 2, left)
    await click(m, 'Pular')
  }
  await current('Bi-set · Volta 1 · Exercício 1')
  await complete()
  await skip(5)
  await current('Bi-set · Volta 1 · Exercício 2')
  await complete()
  await skip(60)
  await current('Bi-set · Volta 2 · Exercício 1')
  await complete()
  await skip(5)
  await complete()
  await skip(60)
  await current('Drop-set · Série 1 · Etapa 1')
  await complete(true)
  const weight = m.locator('#load')
  assert.equal(await weight.inputValue(), '15')
  await weight.fill('14,5')
  await m.getByLabel('Repetições feitas').fill('7')
  await complete(true)
  await current('Drop-set · Série 1 · Etapa 3')
  // Keep the shared write pending until the new page has restored the tab's draft.
  await holder.evaluate(
    (token) =>
      new Promise((resolve) => {
        const held = Promise.withResolvers()
        window.releaseUndo = held.resolve
        navigator.locks.request('personalmax:v2:' + token, () => {
          resolve()
          return held.promise
        })
      }),
    token,
  )
  await click(m, 'Desfazer última etapa')
  await m.reload({ waitUntil: 'domcontentloaded' })
  await weight.waitFor()
  await holder.evaluate(() => window.releaseUndo())
  await holder.close()
  await current('Drop-set · Série 1 · Etapa 2')
  assert.equal(await weight.inputValue(), '14,5')
  assert.equal(await m.getByLabel('Repetições feitas').inputValue(), '7')
  for (const width of [320, 390]) {
    await m.setViewportSize({ width, height: 844 })
    assert.ok(await m.locator('.phoneScroll').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  }
  await m.screenshot({ path: 'test-results/execucao-tecnica.png', animations: 'disabled' })
  for (const kg of ['14,5', '10', '20', '14,5', '10']) {
    assert.equal(await weight.inputValue(), kg)
    await complete(true)
  }
  await m.getByText('Aguardando sincronização').waitFor()
  await m.reload({ waitUntil: 'domcontentloaded' })
  await m.getByText('Aguardando sincronização').waitFor()
  await m.context().setOffline(false)
  await m.getByText('Aguardando sincronização').waitFor({ state: 'hidden' })
  const training = await call('workspace')
  assert.equal(training.logs.length, 2)
  assert.equal(training.logs[1].version, sheet.version)
  const done = training.logs[0].sets
  assert.deepEqual(
    done.map((s) => s.stage),
    [1, 2, 1, 2, 1, 2, 3, 1, 2, 3],
  )
  assert.equal(done[5].actualReps, 7)
  assert.equal(done[5].load, '14,5')
  await click(m, 'Registrar treino anterior')
  await click(m, 'Registrar treino')
  await m.getByText('Seu treino foi registrado.').waitFor()
  await click(m, 'Voltar ao treino')
  await click(m, 'Iniciar treino')
  await complete()
  await click(m, 'Pular')
  await m.getByLabel('Senti desconforto').check()
  await click(m, 'Interromper e registrar relato')
  await click(m, 'Confirmar interrupção')
  await m.getByText('Seu relato foi enviado ao personal.').waitFor()
  const after = await call('workspace')
  assert.equal(after.logs.length, 3)
  assert.equal(after.logs[0].manual, true)
  assert.equal(after.logs[0].sets.length, 10)
  assert.deepEqual(
    after.interruptions[0].sets.map((s) => s.stage),
    [1, 2],
  )
  // A 1.0 tab may have finished offline after 1.1 already created its own queue.
  const ids = await m.evaluate(
    ({ token, oldSession, sheet }) => {
      const key = 'personalmax:v2:' + token,
        latest = JSON.parse(localStorage.getItem(key))
      const onlyOld = { ...oldSession, id: crypto.randomUUID() }
      const both = { ...oldSession, id: crypto.randomUUID() }
      const onlyNew = { ...latest.logs[0], id: crypto.randomUUID() }
      localStorage.setItem(
        'personalmax:' + token,
        JSON.stringify({ sheet, logs: [onlyOld, both], queue: [onlyOld, both] }),
      )
      localStorage.setItem(key, JSON.stringify({ ...latest, queue: [both, onlyNew] }))
      return [onlyOld.id, both.id, onlyNew.id]
    },
    { token, oldSession: training.logs[1], sheet },
  )
  await m.reload()
  await m.waitForFunction((token) => {
    const current = JSON.parse(localStorage.getItem('personalmax:v2:' + token))
    return current.queue.length === 0 && !localStorage.getItem('personalmax:' + token)
  }, token)
  const merged = await call('workspace')
  assert.deepEqual(
    merged.logs
      .filter((l) => ids.includes(l.id))
      .map((l) => l.id)
      .sort(),
    ids.sort(),
  )
  assert.deepEqual(errors, [])
  console.log(
    'OK · edição, validação, PDF, publicação, cache antigo, pausa, desfazer, recarga offline, histórico e interrupção',
  )
} finally {
  await browser?.close()
  await stop()
}
