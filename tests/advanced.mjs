import { chromium } from 'playwright'
import { launch } from './fixture.ts'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const { url, stop } = await launch(3921)
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  headless: true,
  args: process.env.TEST_MIC
    ? [
        '--use-fake-device-for-media-stream',
        '--use-fake-ui-for-media-stream',
        '--use-file-for-fake-audio-capture=' + process.env.TEST_MIC + '%noloop',
      ]
    : [],
})
const p = await browser.newPage({
  viewport: { width: 1440, height: 960 },
  locale: 'pt-BR',
  timezoneId: 'America/Sao_Paulo',
})
p.setDefaultTimeout(12000)
const errors = [],
  requests = []
p.on('pageerror', (e) => errors.push(String(e)))
p.on('request', (r) => {
  if (r.method() !== 'GET') requests.push(new URL(r.url()).pathname)
})
p.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') console.log(m.text().slice(0, 180))
})
const modal = p.getByRole('dialog')
const click = (name, root = p) => root.getByRole('button', { name, exact: true }).first().click()
const shot = async (name) => {
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({ path: 'test-results/' + name + '.png' })
}
const view = (width) => p.setViewportSize({ width, height: width < 600 ? 844 : 960 })
const measure = (field, value) => modal.locator('[name="' + field + '"]').fill(value)
async function widths(name) {
  for (const w of [320, 390, 640, 790, 1440]) {
    await view(w)
    const overflow = await modal.evaluate((d) => d.scrollWidth - d.clientWidth)
    assert.ok(overflow <= 1, name + ' excedeu a largura ' + w + ' em ' + overflow)
    if (w === 390) await shot(name + '-mobile')
  }
}
const fold = async (date, values) => {
  await click('Nova avaliação', modal)
  await measure('date', date)
  await measure('weight', date === '2025-09-11' ? '72,5' : '71')
  await measure('height', '170')
  await modal.getByLabel('Composição corporal').selectOption('7')
  await modal.getByRole('combobox', { name: 'Equação' }).selectOption('F')
  await modal.getByLabel('Idade na avaliação').fill('32')
  assert.ok(await modal.getByRole('button', { name: 'Salvar avaliação' }).isDisabled())
  for (const [i, key] of [
    'Peitoral',
    'Axilar média',
    'Tricipital',
    'Subescapular',
    'Abdominal',
    'Supra-ilíaca',
    'Coxa',
  ].entries()) {
    await modal.getByLabel(key + ' (mm)', { exact: true }).fill(String(values[i]))
  }
  await modal.locator('.foldResult').waitFor()
  await modal.evaluate((d) => (d.scrollTop = 0))
  await widths('dobras')
  await shot('dobras')
  await measure('notes', 'SEGREDO_DO_PROFISSIONAL')
  await click('Salvar avaliação')
  await modal.locator('.photosEntry').waitFor()
}
async function photo(file) {
  await modal.locator('.photosEntry').click()
  await modal.getByLabel('Escolher foto de evolução').setInputFiles(file)
  assert.equal(await modal.getByRole('button', { name: 'Salvar foto' }).isEnabled(), false)
  await modal.getByRole('checkbox').check()
  await click('Salvar foto')
  await modal.getByText(/Autorização confirmada/).waitFor()
  await p.waitForFunction(() =>
    Array.from(document.querySelectorAll('.progressImage img')).every(
      (i) => i.naturalWidth > 0 && i.src.includes('/photos/'),
    ),
  )
}
try {
  await p.goto(url)
  await click('Importar planilha ou PDF')
  requests.length = 0
  await modal.locator('input[type=file]').setInputFiles('docs/exemplos/treino.pdf')
  await modal.getByText('Conferir leitura do PDF').waitFor()
  assert.equal(await modal.locator('.pdfRows').first().locator('p').count(), 6)
  await widths('importar-pdf')
  await shot('importar-pdf')
  await click('Revisar treinos')
  await modal
    .getByText(/6 exercícios/)
    .first()
    .waitFor()
  assert.equal(await modal.getByLabel('Carga (kg)', { exact: true }).first().inputValue(), '40')
  assert.equal(await modal.getByLabel('Nome do treino').inputValue(), 'Peito e tríceps')
  assert.deepEqual(requests, [])
  await click('Adicionar à semana')
  await p.getByText('Treino D', { exact: true }).waitFor()
  await p.waitForFunction(() => document.body.innerText.includes('Alterações salvas'))
  console.log('Leitura do PDF no navegador e importação revisada OK')
  await click('Montar com IA')
  await click('Ditar pedido')
  await widths('ditado')
  await shot('ditado')
  if (process.env.TEST_VOICE) {
    await modal.getByLabel('Escolher áudio').setInputFiles(process.env.TEST_VOICE)
    await modal.getByText('Ditar pedido').waitFor({ timeout: 45000 })
    const text = await modal.locator('textarea').inputValue()
    console.log('Ditado de arquivo concluído')
    assert.match(text, /pernas/i)
    assert.equal(requests.includes('/api/assist'), false)
  } else {
    await click('Cancelar ditado')
  }
  if (process.env.TEST_MIC) {
    await modal.locator('textarea').fill('')
    await click('Ditar pedido')
    await click('Gravar')
    await modal.getByRole('button', { name: /Parar e transcrever · 5 s/ }).click()
    await modal.getByText('Ditar pedido').waitFor({ timeout: 35000 })
    assert.match(await modal.locator('textarea').inputValue(), /pernas/i)
    console.log('Ditado por microfone simulado concluído')
  }
  await click('Fechar', modal)
  await click('Avaliação física')
  await fold('2025-09-11', [12, 14, 19, 17, 22, 17, 25])
  await photo('public/icon-192.png')
  await click('Avaliações')
  await fold('2025-11-11', [10, 12, 16, 15, 21, 16, 22])
  await photo('public/icon-512.png')
  assert.equal(await modal.locator('.progressImage img').count(), 2)
  await widths('fotos')
  await shot('fotos')
  await click('Avaliações')
  await modal.locator('.foldDetails').first().waitFor()
  await shot('evolucao')
  const pdf = p.waitForEvent('download')
  await click('Baixar PDF', modal)
  await (await pdf).saveAs('test-results/relatorio-dobras.pdf')
  assert.equal(readFileSync('test-results/relatorio-dobras.pdf').toString('ascii', 0, 4), '%PDF')
  await p.reload()
  await click('Avaliação física')
  await modal.locator('.photosEntry').click()
  await p.waitForFunction(
    () =>
      [...document.querySelectorAll('.progressImage img')].filter((i) => i.naturalWidth > 0).length === 2,
  )
  await click('Perfil', modal)
  assert.equal(await modal.locator('.progressImage img').count(), 0)
  await click('Frente', modal)
  await click('Excluir foto', modal)
  await click('Confirmar exclusão')
  await modal.getByText('Adicionar foto').waitFor()
  assert.equal(await modal.locator('.progressImage img').count(), 1)
  await click('Avaliações')
  await click('Editar')
  assert.equal(await modal.getByLabel('Coxa (mm)').inputValue(), '22')
  await click('Salvar avaliação')
  await modal.getByText('Ver e comparar').waitFor()
  await click('Fechar', modal)
  assert.deepEqual(errors, [])
  console.log('Protocolo, fotos privadas, autorização, comparação e PDF OK')
} catch (e) {
  await shot('erro-avancados')
  console.log((await modal.innerText({ timeout: 500 }).catch(() => '')).slice(-450))
  throw e
} finally {
  await browser.close()
  await stop()
}
