import { chromium } from 'playwright'
import { launch } from './fixture.ts'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { url, stop } = await launch(3920)
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  headless: true,
})
const p = await browser.newPage({
  viewport: { width: 1440, height: 930 },
  locale: 'pt-BR',
  timezoneId: 'America/Sao_Paulo',
})
p.setDefaultTimeout(9000)
const errors = []
p.on('pageerror', (e) => errors.push(String(e)))
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 120))
})
const modal = p.getByRole('dialog')
const click = (name, root = p) => root.getByRole('button', { name, exact: true }).first().click()
const shot = async (name) => {
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({ path: 'test-results/' + name + '.png' })
}
const view = (width) => p.setViewportSize({ width, height: width < 600 ? 844 : 930 })
async function widths(name) {
  for (const w of [320, 390, 640, 750, 1440]) {
    await view(w)
    const overflow = await modal.evaluate((d) => d.scrollWidth - d.clientWidth)
    assert.ok(overflow <= 1, name + ' transbordou em ' + w + ' por ' + overflow)
    if (w === 390) await shot(name + '-celular')
  }
}
const home = () => p.request.get(url + '/api/workspace').then((r) => r.json())
try {
  await p.goto(url)
  await p.locator('.workTools').waitFor()
  await shot('editor-v3')
  const initial = await home()
  await click('Importar planilha ou PDF')
  const dl = p.waitForEvent('download')
  await modal.getByText('Baixar modelo de planilha').click()
  assert.deepEqual(readFileSync(await (await dl).path()), readFileSync('public/modelo-treinos.xlsx'))
  await modal.locator('input[type=file]').setInputFiles('public/modelo-treinos.xlsx')
  await modal.getByText('Confira as colunas').waitFor()
  await widths('colunas')
  await click('Revisar treinos')
  await modal.getByText('2 treinos · 6 exercícios').waitFor()
  await widths('importacao')
  assert.equal(await modal.getByLabel('Carga (kg)', { exact: true }).nth(1).inputValue(), '7,5')
  await shot('importacao')
  await click('Adicionar à semana')
  await p.getByText('Treino D', { exact: true }).click()
  await p.waitForFunction(() => document.body.innerText.includes('Alterações salvas'))
  let workspace = await home()
  assert.equal(workspace.data.students[0].weeks[0].blocks.length, 5)
  assert.equal(workspace.data.students[0].weeks[0].blocks[3].rows[1].load, '7,5')
  assert.deepEqual(
    workspace.data.students[0].weeks[0].blocks.slice(0, 3),
    initial.data.students[0].weeks[0].blocks,
  )

  await click('Importar planilha ou PDF')
  await modal.locator('input[type=file]').setInputFiles({
    name: 'antiga.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(
      'Atividade;Séries;Rep;Carga;Intervalo\nRosca diret;3;8;6,5;1:30\nElevação no step;-1;10;;60',
    ),
  })
  await click('Revisar treinos')
  assert.ok(await modal.getByRole('button', { name: 'Adicionar à semana' }).isDisabled())
  await click('Usar Rosca direta', modal)
  await modal.getByLabel('Exercício do catálogo').nth(1).selectOption('__new__')
  await modal.getByLabel('Séries', { exact: true }).nth(1).fill('2')
  await click('Adicionar à semana')
  await p.getByText('Treino F', { exact: true }).waitFor()
  await p.waitForFunction(() => document.body.innerText.includes('Alterações salvas'))
  await p.reload()
  await p.locator('.row').getByText('Elevação no step', { exact: true }).waitFor()
  workspace = await home()
  assert.equal(workspace.data.students[0].weeks[0].blocks[5].rows[0].rest, '90')
  assert.equal(workspace.data.custom[0].name, 'Elevação no step')
  console.log('Excel, arquivo CSV, validação, cadastro e preservação da semana OK')

  await click('Montar com IA')
  await click('Costas e bíceps', modal)
  await click('Barra', modal)
  await click('Polia', modal)
  await modal.getByLabel('Exercícios a evitar').selectOption('272')
  await widths('assistente')
  await shot('assistente')
  await click('Gerar rascunho')
  await modal.getByText('Revisar sugestão').waitFor()
  await widths('sugestao')
  await shot('sugestao')
  const ids = await modal
    .getByLabel('Exercício do catálogo')
    .evaluateAll((items) => items.map((i) => i.value))
  assert.ok(ids.length >= 2 && !ids.includes('272'))
  const req = p.waitForResponse((r) => r.url().endsWith('/api/assist'))
  await click('Outra sugestão')
  await req
  await modal.getByLabel('Séries', { exact: true }).first().fill('2')
  await click('Adicionar à semana')
  await p.getByText('Treino G', { exact: true }).waitFor()
  await p.waitForFunction(() => document.body.innerText.includes('Alterações salvas'))
  workspace = await home()
  assert.equal(workspace.links.length, 0)
  assert.equal(workspace.data.students[0].weeks[0].blocks[6].rows[0].sets, '2')
  await click('Montar com IA')
  await modal.getByLabel('Objetivo').selectOption('Liberação')
  await modal.getByLabel('Qual é o foco do treino?').fill('Corpo inteiro só com bola de massagem')
  await click('Gerar rascunho', modal)
  await modal.getByText('Revisar sugestão').waitFor()
  const selected = await modal
    .getByLabel('Exercício do catálogo')
    .evaluateAll((items) => items.map((i) => i.value))
  assert.deepEqual(new Set(selected), new Set(['pm290', 'pm291', 'pm292']))
  assert.equal(await modal.getByLabel('Repetições', { exact: true }).first().inputValue(), '30 s')
  await click('Voltar', modal)
  await click('Cancelar', modal)
  console.log('Rascunho por IA, filtros, variação, liberação com bola e edição OK')

  await click('Avaliação física')
  await click('Nova avaliação')
  const field = (k) => modal.locator('[name="' + k + '"]')
  await field('date').fill('2025-03-12')
  await field('weight').fill('72,5')
  await field('height').fill('168')
  await field('fat').fill('21')
  await field('waist').fill('78')
  await field('hip').fill('100')
  await field('limits').fill('ANAMNESE_RESERVADA')
  await widths('medidas')
  await click('Salvar avaliação')
  await modal.getByText('ANAMNESE_RESERVADA', { exact: false }).waitFor()
  await click('Nova avaliação')
  await field('date').fill('2025-05-12')
  await field('weight').fill('70,5')
  await field('height').fill('168')
  await field('fat').fill('20')
  await field('method').fill('Bioimpedância')
  await field('waist').fill('75')
  await field('hip').fill('99')
  await field('notes').fill('NOTA_RESERVADA')
  await click('Salvar avaliação')
  await modal.getByText('-2 kg', { exact: true }).waitFor()
  await widths('avaliacao')
  await shot('avaliacao')
  await modal.getByLabel('Indicador de evolução').selectOption('bmi')
  await click('Editar', modal)
  await field('armR').fill('32')
  await click('Salvar avaliação')
  await modal.getByText('32 cm').waitFor()
  await p.reload()
  await click('Avaliação física')
  await modal.getByText('32 cm').waitFor()
  const pdf = p.waitForEvent('download')
  await click('Baixar PDF', modal)
  await (await pdf).saveAs('test-results/avaliacao.pdf')
  assert.equal(readFileSync('test-results/avaliacao.pdf').toString('ascii', 0, 4), '%PDF')
  assert.ok(!JSON.stringify(await home()).includes('RESERVADA'))
  await view(390)
  await click('Excluir avaliação', modal)
  await click('Excluir avaliação', modal)
  await modal.getByText('ANAMNESE_RESERVADA', { exact: false }).waitFor()
  await click('Fechar', modal)
  await click('Publicar treino')
  await click('Confirmar publicação')
  const token = (await modal.locator('#shareUrl').inputValue()).split('/').pop()
  const response = await fetch(url + '/api/t/' + token)
  assert.equal(response.status, 200)
  const payload = await response.json()
  assert.equal(payload.sheet.block.rows[0].sets, '2')
  assert.doesNotMatch(JSON.stringify(payload), /RESERVADA|Bioimpedância|\bweight\b/)
  assert.deepEqual(errors, [])
  console.log('Avaliações, histórico, comparação, edição, persistência, PDF e exclusão OK')
} catch (e) {
  await shot('erro-produtividade')
  throw e
} finally {
  await browser.close()
  await stop()
}
