import { waitForAsync } from './waitForAsync.mjs'
import { chromium } from 'playwright'
import { launch } from './fixture.ts'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const { url, stop } = await launch(3918)
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  headless: true,
})
const errors = []
async function page(width, height) {
  const context = await browser.newContext({
    viewport: { width, height },
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  })
  const p = await context.newPage()
  p.setDefaultTimeout(5000)
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(String(e))
  })
  p.on('console', (m) => {
    if (
      m.type() === 'error' &&
      !m.text().includes('ERR_INTERNET_DISCONNECTED') &&
      !m.text().includes('404 (Not Found)')
    )
      console.log(m.text().slice(0, 130))
  })
  return p
}
const click = async (p, name) => p.getByRole('button', { name, exact: true }).first().click()
async function shot(p, name) {
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(230)
  await p.screenshot({ path: 'test-results/' + name + '.png' })
}
async function publish(p) {
  await click(p, 'Publicar treino')
  await p.getByText('Publicar este treino apenas para', { exact: false }).waitFor()
  await click(p, 'Confirmar publicação')
  const link = await p.locator('#shareUrl').inputValue()
  assert.match(link, /\/t\/[\w-]{32}/)
  await click(p, 'Fechar')
  return link
}
const p = await page(1440, 930)
let m
try {
  await p.goto(url)
  await p.getByText('Peito e tríceps', { exact: true }).waitFor()
  await shot(p, 'desktop')
  await p.getByPlaceholder('Buscar aluno...').fill('brun')
  await p.locator('.student').first().click()
  assert.equal(await p.locator('h1').innerText(), 'Bruno Almeida')
  await p.getByPlaceholder('Buscar aluno...').fill('')
  await p.locator('.student').first().click()
  await p.getByPlaceholder('Buscar exercício...').fill('agachamnto')
  assert.match(await p.locator('.exerciseInfo').first().innerText(), /Agachamento/)
  await p.getByPlaceholder('Buscar exercício...').fill('bench press')
  assert.equal(await p.locator('.exerciseInfo strong').first().innerText(), 'Supino reto com barra')
  await p.getByPlaceholder('Buscar exercício...').fill('')
  await p.getByLabel('Categoria', { exact: true }).selectOption('Mobilidade')
  assert.ok((await p.locator('.exercise').count()) >= 5)
  await p.getByLabel('Categoria', { exact: true }).selectOption('')
  await click(p, 'Visualizar')
  await p.locator('dialog .go').click()
  await p.locator('dialog video').waitFor()
  assert.ok(
    await p
      .locator('video')
      .first()
      .evaluate((v) => v.muted && v.loop && v.playsInline),
  )
  await p.locator('dialog .modalHeader .icon').click()
  const download = p.waitForEvent('download')
  await click(p, 'Baixar PDF')
  const file = await download
  await file.saveAs('test-results/treino.pdf')
  assert.equal(readFileSync('test-results/treino.pdf').toString('ascii', 0, 4), '%PDF')
  const full = await publish(p)
  m = await page(390, 844)
  await m.goto(full)
  const manifest = await m.evaluate(
    async () => await (await fetch(document.querySelector('link[rel="manifest"]').href)).json(),
  )
  assert.equal(manifest.start_url, new URL(full).pathname)
  await m.locator('.go').waitFor()
  await shot(m, 'aluno')
  await click(m, 'Iniciar treino')
  await m.locator('video').waitFor()
  await m.waitForTimeout(350)
  await shot(m, 'serie')
  console.log('OK · editor, filtros, mídia e PDF')
  await click(p, 'Novo aluno')
  await p.getByLabel('Nome do aluno').fill('Aluno de teste')
  await click(p, 'Cadastrar aluno')
  await click(p, 'Adicionar exercício')
  await p.keyboard.type('bench press')
  await p.keyboard.press('Enter')
  await p.locator('.sets input').fill('2')
  await p.keyboard.press('Tab')
  await p.keyboard.type('8')
  await p.keyboard.press('Tab')
  await p.keyboard.type('25')
  await p.locator('.rest input').fill('90')
  await p.keyboard.press('Alt+d')
  assert.equal(await p.locator('.row').count(), 2)
  await p
    .locator('.row')
    .last()
    .getByRole('button', { name: /Opções de/ })
    .click()
  await click(p, 'Remover')
  assert.equal(await p.locator('.row').count(), 1)
  await p.locator('.editTitle').click()
  await p.getByLabel('Nome do treino').fill('Ficha de teste')
  await p.keyboard.press('Enter')
  await p.locator('#notes').fill('Foco na execução')
  await p.getByText('Alterações salvas').waitFor()
  await p.reload()
  await p.getByText('Ficha de teste', { exact: true }).waitFor()
  assert.equal(await p.locator('.reps input').inputValue(), '8')
  assert.equal(await p.locator('.load input').inputValue(), '25')
  const link = await publish(p)
  console.log('OK · criação, atalhos, persistência e publicação')
  await m.goto(link)
  await click(m, 'Iniciar treino')
  await m.locator('#load').fill('26,5')
  await click(m, 'Concluir série')
  await m.locator('.restBar').waitFor()
  await shot(m, 'timer')
  await waitForAsync(
    m,
    async () => !!(navigator.serviceWorker.controller && (await caches.match('/media/73.mp4'))),
  )
  await m.context().setOffline(true)
  await m.reload({ waitUntil: 'domcontentloaded' })
  await m.locator('.restBar').waitFor()
  assert.equal(await m.locator('#load').inputValue(), '26,5')
  await m.waitForFunction(() => document.querySelector('video')?.readyState > 1)
  await click(m, 'Pausar')
  await click(m, '+15 s')
  await click(m, 'Retomar')
  await click(m, 'Pular')
  await m.locator('#load').fill('27')
  await click(m, 'Concluir série')
  await m.getByText('Treino concluído!').waitFor()
  await m.getByText('Aguardando sincronização').waitFor()
  await m.context().setOffline(false)
  await m.getByText('Seu treino foi registrado.').waitFor()
  await click(m, 'Voltar ao treino')
  await click(m, 'Alternar tema')
  await m.locator('.player.light').waitFor()
  await click(m, 'Registrar treino anterior')
  await m.locator('input[type=date]').fill('2025-02-01')
  await click(m, 'Registrar treino')
  await m.getByText('Seu treino foi registrado.').waitFor()
  await p.bringToFront()
  await click(p, 'Histórico')
  await p.locator('dialog details').first().click()
  await p
    .locator('dialog')
    .getByText(/26,5 kg/)
    .waitFor()
  assert.equal(await p.locator('dialog details').count(), 2)
  await click(p, 'Revogar link')
  await click(p, 'Confirmar')
  await p.getByText('Link desativado.').waitFor()
  await m.reload()
  await m.getByText(/link foi desativado/).waitFor()
  console.log('OK · sessão sem rede, cronômetro, reconexão, histórico e revogação')
  await p.setViewportSize({ width: 375, height: 812 })
  await click(p, 'Modelos')
  await p.getByText('Costas e bíceps', { exact: true }).first().click()
  await click(p, 'Substituir Treino A')
  await p.locator('.editTitle').getByText('Costas e bíceps').waitFor()
  await click(p, 'Biblioteca')
  await p.locator('#librarySearch').fill('prancha')
  await click(p, 'Adicionar Prancha isométrica')
  await p.locator('.rowName').getByText('Prancha isométrica').waitFor()
  await click(p, 'Opções de semana')
  await click(p, 'Duplicar semana')
  await p
    .locator('.week')
    .getByText('Semana 2')
    .or(p.getByText('Semana 2', { exact: true }))
    .first()
    .waitFor()
  await p.getByText('Alterações salvas').waitFor()
  await p.locator('.nav').getByText('Alunos').click()
  await p.locator('dialog').getByText('Ana Carvalho').click()
  for (const width of [320, 375, 390, 640, 768, 890, 1024, 1080, 1180, 1280, 1366, 1600]) {
    await p.setViewportSize({ width, height: 810 })
    await p.waitForTimeout(90)
    const over = await p.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          '.middle,.row,.nav,.studentHeader,.editBounds,.week,.stats,.side,.kinds,.tabbar,.blockTitle',
        ),
      )
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.className),
    )
    assert.deepEqual(over, [], String(width) + 'px com overflow em ' + over)
    if ([390, 1280].includes(width)) await shot(p, 'editor-' + width)
  }
  assert.deepEqual(errors, [])
  console.log('OK · modelos, duplicação de semana, edição móvel e 12 larguras')
} catch (e) {
  await shot(p, 'erro')
  if (m) await shot(m, 'erro-mobile')
  throw e
} finally {
  await browser.close()
  await stop()
}
