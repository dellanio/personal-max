import { waitForAsync } from './waitForAsync.mjs'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { launch } from './fixture.ts'
import assert from 'node:assert/strict'

const { url, stop } = await launch(3919)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
const opts = { locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' }
const p = await browser.newPage({ ...opts, viewport: { width: 1320, height: 960 } })
const m = await browser.newPage({ ...opts, viewport: { width: 390, height: 844 } })
const errors = []
for (const page of [p, m]) {
  page.setDefaultTimeout(5500)
  page.on('pageerror', (e) => {
    errors.push(e)
    console.log(e)
  })
  page.on('request', (r) => {
    if (r.url().startsWith('https://wa.me')) errors.push('Envio externo inesperado')
  })
}
const click = (name, page = p) => page.getByRole('button', { name, exact: true }).first().click()
const saved = async (label) => {
  await p.getByText(label, { exact: true }).waitFor()
  await p.locator('.savingBar').waitFor({ state: 'hidden' })
}
async function shot(name, page = p) {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(220)
  await page.screenshot({ path: 'test-results/' + name + '.png' })
}
async function publish() {
  await click('Publicar treino')
  await click('Confirmar publicação')
  const href = await p.locator('#shareUrl').inputValue()
  await click('Fechar')
  return href
}
async function widths() {
  for (const width of [320, 375, 425, 640, 750, 820, 889, 960, 1080, 1280, 1440]) {
    await p.setViewportSize({ width, height: 860 })
    const bad = await p.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          '.top,.nav,.managementHead,.managementHead nav,.manage,.managementRow,.metricGrid,.metricBox,.brandForm,.tableToolbar',
        ),
      )
        .filter((el) => el.scrollWidth > el.clientWidth + 2)
        .map((el) => el.className),
    )
    assert.deepEqual(bad, [], width + 'px com overflow ' + bad)
  }
  await p.setViewportSize({ width: 1320, height: 960 })
}
try {
  await p.goto(url)
  await p.locator('.chosenStudent').click()
  await p.getByLabel('WhatsApp com DDD (opcional)').fill('11 99999-0001')
  await click('Salvar alterações')
  const old = await publish()
  await click('Gestão')
  await p.getByText('Atenção hoje').waitFor()
  await p.mouse.move(0, 0)
  await p.locator('.toast').waitFor({ state: 'hidden' })
  await shot('gestao')
  await widths()
  await click('Configurar alertas')
  await p.getByLabel('Dias sem registro de treino').fill('5')
  await click('Salvar alertas')
  await saved('Alertas atualizados')
  await click('Gerenciar Lucas Oliveira')
  await click('Adiar por 3 dias')
  await p.locator('.toast').filter({ hasText: 'Alerta adiado' }).waitFor()
  await p.getByLabel('Filtrar acompanhamento').selectOption('Adiados')
  await click('Gerenciar Lucas Oliveira')
  await click('Reativar alerta')
  await saved('Alerta reativado')
  console.log('OK · acompanhamento, filtros, adiamento e reativação')
  await click('Financeiro')
  await click('Dados de pagamento')
  await p.getByLabel('Chave Pix').fill('teste-pix@example.org')
  await click('Salvar dados')
  await saved('Dados de pagamento salvos')
  async function newBill(name, due) {
    await click('Nova cobrança')
    await p.locator('dialog select').selectOption({ label: name })
    await p.getByLabel('Plano ou serviço').fill('Consultoria mensal')
    await p.getByLabel('Valor (R$)').fill('180,90')
    await p.locator('dialog input[type=date]').fill(due)
    await click('Salvar cobrança')
    await saved('Cobrança salva')
  }
  await newBill('Ana Carvalho', '2025-01-31')
  await click('Lembrar Ana Carvalho')
  const target = decodeURIComponent(
    await p.getByRole('link', { name: 'Abrir WhatsApp' }).getAttribute('href'),
  )
  assert.ok(target.includes('wa.me/5511999990001?'))
  assert.ok(target.includes('teste-pix@example.org') && target.includes('180,90'))
  await click('Fechar')
  await click('Opções da cobrança de Ana Carvalho')
  await click('Repetir no próximo mês')
  assert.equal(await p.locator('dialog input[type=date]').inputValue(), '2025-02-28')
  await click('Salvar cobrança')
  await saved('Cobrança salva')
  await click('Dar baixa')
  await click('Confirmar recebimento')
  await saved('Recebimento registrado')
  await newBill('Lucas Oliveira', '2030-07-15')
  await widths()
  await p.locator('.toast').waitFor({ state: 'hidden' })
  await shot('financeiro')
  await p.setViewportSize({ width: 390, height: 844 })
  await shot('financeiro-mobile')
  await p.setViewportSize({ width: 1320, height: 960 })
  await p.getByLabel('Mês de vencimento').selectOption('2025-01')
  await click('Opções da cobrança de Ana Carvalho')
  await click('Desfazer recebimento')
  await click('Reabrir cobrança')
  await saved('Cobrança reaberta')
  console.log(
    'OK · cobrança, dados de pagamento, repetição, texto de WhatsApp, recebimento e estorno de registro',
  )
  await click('Minha marca')
  await p.getByRole('switch').click()
  await p.getByLabel('Nome da marca').fill('Movimento Studio')
  // Original sample logo for the fictional studio, drawn directly as a test fixture.
  const logo = await p.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 192
    const g = c.getContext('2d')
    g.fillStyle = '#008c87'
    g.beginPath()
    g.arc(96, 96, 94, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = '#fff'
    g.lineWidth = 17
    g.lineJoin = 'round'
    g.lineCap = 'round'
    g.stroke(new Path2D('M42 123L62 69L94 109L132 69L150 123'))
    return c.toDataURL().split(',')[1]
  })
  await p
    .getByLabel('Arquivo de logo')
    .setInputFiles({ name: 'movimento.png', mimeType: 'image/png', buffer: Buffer.from(logo, 'base64') })
  await click('#008c87')
  await p.getByLabel('Nome no link').fill('movimento')
  await p.getByLabel(/Ocultar/).check()
  await widths()
  await p.locator('.toast').waitFor({ state: 'hidden' })
  await shot('marca')
  await click('Salvar marca')
  await saved('Marca salva para as próximas publicações')
  await p.reload()
  await p.waitForSelector('.chosenStudent')
  const before = await (await m.request.get(old.replace('/t/', '/api/t/'))).json()
  assert.ok(!before.sheet.branding)
  const shared = await publish()
  assert.equal(shared, old.replace('/t/', '/t/movimento/'))
  const publicData = await (await m.request.get(old.replace('/t/', '/api/t/'))).text()
  for (const text of [
    'invoices',
    'phone',
    'payment',
    '5511999990001',
    'teste-pix',
    '18090',
    'Consultoria mensal',
  ])
    assert.ok(!publicData.includes(text), text)
  await m.goto(shared)
  await m.locator('.author').getByText('Movimento Studio').waitFor()
  await m.waitForFunction(() => document.querySelector('.trainerLogo')?.naturalWidth > 0)
  assert.equal(await m.getByText(/Feito com/).count(), 0)
  const manifest = await m.evaluate(
    async () => await (await fetch(document.querySelector('link[rel="manifest"]').href)).json(),
  )
  assert.equal(manifest.start_url, new URL(shared).pathname)
  await shot('aluno-marca', m)
  const pdf = m.waitForEvent('download')
  await click('PDF', m)
  await (await pdf).saveAs('test-results/marca.pdf')
  const pdfBytes = readFileSync('test-results/marca.pdf')
  assert.ok(pdfBytes.includes(Buffer.from('/SMask')), 'O PDF deve manter a transparência do logo')
  assert.ok(pdfBytes.length < 400000, 'A ficha com o logo de teste deve ser compacta')
  await waitForAsync(
    m,
    async () =>
      navigator.serviceWorker.controller &&
      !!(await caches.match(document.querySelector('.trainerLogo').src)),
  )
  await m.context().setOffline(true)
  await m.reload({ waitUntil: 'domcontentloaded' })
  await m.waitForFunction(() => document.querySelector('.trainerLogo')?.naturalWidth > 0)
  await m.context().setOffline(false)
  await p.bringToFront()
  await click('Minha conta')
  await click('Minha marca')
  await p.getByRole('switch').click()
  await click('Salvar marca')
  await saved('Marca salva para as próximas publicações')
  await click('Treinos')
  assert.equal(await publish(), old)
  await m.goto(shared)
  await m.getByText('Feito com', { exact: false }).waitFor()
  await m.goto(old)
  await m.locator('.author').getByText('Rafael Mendes').waitFor()
  console.log('OK · marca, PDF, sigilo dos dados financeiros, logo offline e compatibilidade de links')
  assert.deepEqual(errors, [])
} catch (e) {
  await shot('gestao-erro')
  await shot('gestao-erro-m', m)
  throw e
} finally {
  await browser.close()
  await stop()
}
