import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import { launch } from './fixture.ts'

const { url, stop, restart } = await launch(3929)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
const page = () => browser.newPage({ viewport: { width: 1360, height: 900 }, locale: 'pt-BR' })
const p = await page(),
  admin = await page()
const errors = []
for (const tab of [p, admin]) {
  tab.setDefaultTimeout(6000)
  tab.on('pageerror', (e) => errors.push(e))
}
const click = (name, root = p) => root.getByRole('button', { name, exact: true }).first().click()
const shot = async (name, tab = p) => {
  await tab.evaluate(() => document.fonts.ready)
  await tab.screenshot({ path: 'test-results/' + name + '.png' })
}
async function fit(tab, selector) {
  for (const width of [320, 375, 390, 768, 1024, 1360]) {
    await tab.setViewportSize({ width, height: width < 700 ? 810 : 900 })
    const overflow = await tab
      .locator(selector)
      .first()
      .evaluate((d) => d.scrollWidth - d.clientWidth)
    assert.ok(overflow < 2, selector + ' em ' + width + ' px excedeu em ' + overflow)
  }
}
const password = 'Acesso de teste 7'
async function account(tab, name, email) {
  const res = await tab.request.post(url + '/api/register', {
    data: { email, password, name },
    headers: { 'X-Personal-Max': '1' },
  })
  assert.ok(res.ok())
  return (await (await tab.request.get(url + '/api/workspace')).json()).workspaceId
}
const dialog = p.getByRole('dialog')
const enter = async (tab) => {
  await click('Minha conta', tab)
  await click('Planos e uso', tab)
}
try {
  const supervisor = await account(admin, 'Aline Ramos', 'admin@example.com')
  await account(p, 'Rafael Mendes', 'rafael@example.com')
  await restart({ PILOT_ADMIN_IDS: supervisor })
  await p.goto(url)
  await p.locator('.guideStart').waitFor()
  await fit(p, '.guideBox')
  await shot('primeiros-passos')
  await click('Ocultar guia')
  await p.locator('.guideBox').waitFor({ state: 'detached' })
  await p.reload()
  await p.getByText('Crie uma ficha do zero', { exact: false }).waitFor()
  await click('Minha conta')
  await click('Primeiros passos')
  await click('Cadastrar primeiro aluno')
  await p.getByLabel('Nome do aluno').fill('=Ana Carvalho')
  await click('Cadastrar aluno', dialog)
  await click('Usar modelo')
  await dialog.locator('.item').first().click()
  await click('Aplicar ao Treino A')
  await fit(p, '.guideBox')
  await click('Revisar e publicar')
  await dialog.getByText('=Ana Carvalho', { exact: false }).first().waitFor()
  await click('Confirmar publicação', dialog)
  await p.locator('#shareUrl').waitFor()
  await click('Fechar', dialog)
  assert.equal(await p.locator('.guideBox').count(), 0)
  await enter(p)
  await p.locator('.pilotBars').waitFor()
  await fit(p, '.pilot')
  await p.getByLabel('Período', { exact: true }).selectOption('7')
  await p.locator('.pilotBars button:nth-child(7):last-child').waitFor()
  assert.equal(await p.getByText('Administração').count(), 0)
  await click('Ver planos')
  await p.locator('.pilotChoices').waitFor()
  await fit(p, '.pilot')
  await shot('piloto-planos')
  await click('Ativar Profissional')
  await click('Confirmar mudança', dialog)
  await click('Participar')
  await click('Aceitar e participar', dialog)
  await click('Depende do preço')
  await click('Salvar resposta', dialog)
  await p.locator('.pilotQuestion [aria-pressed=true]').waitFor()
  await click('Pedir renovação')
  await click('Solicitar renovação', dialog)
  await p.getByText(/em análise desde/).waitFor()
  await click('Visão geral')
  await fit(p, '.pilot')
  const [file] = await Promise.all([p.waitForEvent('download'), click('Baixar CSV')])
  assert.ok(readFileSync(await file.path(), 'utf8').includes("'=Ana Carvalho"))
  await admin.goto(url)
  await enter(admin)
  await click('Administração', admin)
  await admin.getByLabel('Senha atual').fill(password)
  await click('Acessar painel', admin)
  await admin.locator('.pilotRequest').waitFor()
  await fit(admin, '.pilot')
  await click('Aprovar', admin)
  await click('Confirmar renovação', admin)
  await admin.getByText('Nenhuma solicitação pendente.').waitFor()
  await click('Planos')
  await p.getByText('Renovação aprovada', { exact: false }).waitFor()
  await click('Voltar ao Essencial')
  await click('Confirmar mudança', dialog)
  await p.getByText('Retorno ao Essencial').waitFor()
  await click('Sair da pesquisa')
  await click('Apagar e sair', dialog)
  await p.getByText('Opcional · Desativada').waitFor()
  await click('Voltar aos treinos')
  await p.getByRole('heading', { name: '=Ana Carvalho' }).waitFor()
  assert.deepEqual(errors, [])
  console.log('OK · guia, planos, CSV, consentimento, administração e renovação')
} catch (e) {
  await shot('erro-piloto')
  await shot('erro-admin', admin)
  throw e
} finally {
  await browser.close()
  await stop()
}
