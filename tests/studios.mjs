import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { launch } from './fixture.ts'
import { seed } from '../server/seed.ts'
const { url, stop } = await launch(3925)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
const opts = { locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' }
const p = await browser.newPage({ ...opts, viewport: { width: 1400, height: 930 } })
const m = await browser.newPage({ ...opts, viewport: { width: 390, height: 850 } })
const errors = []
for (const page of [p, m]) {
  page.setDefaultTimeout(6500)
  page.on('pageerror', (e) => {
    errors.push(e)
    console.error(e)
  })
}
const click = (page, name) => page.getByRole('button', { name, exact: true }).first().click()
const modal = (page) => page.getByRole('dialog').last()
const field = (page, key, value) =>
  modal(page)
    .locator('[name="' + key + '"]')
    .fill(value)
const view = (page, width) => page.setViewportSize({ width, height: width < 600 ? 850 : 930 })
const shot = async (page, name) => {
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: 'test-results/' + name + '.png' })
}
async function widths(page, selector) {
  for (const width of [320, 360, 390, 475, 520, 750, 890, 1050, 1440]) {
    await view(page, width)
    const over = await page
      .locator(selector)
      .evaluateAll((els) =>
        els
          .filter((e) => e.scrollWidth > e.clientWidth + 2)
          .map((e) => [e.className, e.scrollWidth, e.clientWidth]),
      )
    assert.deepEqual(over, [], selector + ' ' + width + ' ' + JSON.stringify(over))
  }
}
const owner = 'rafael@example.com',
  teacher = 'marina@example.com',
  password = 'teste senha segura'
async function done(page) {
  await Promise.all([page.waitForEvent('load'), click(page, 'Já guardei o código')])
  await page.getByRole('button', { name: 'Minha conta' }).waitFor()
}
async function register(page, name, email) {
  await page.goto(url)
  await click(page, 'Minha conta')
  await click(page, 'Criar conta gratuita')
  await field(page, 'name', name)
  await field(page, 'email', email)
  await field(page, 'password', password)
  await click(modal(page), 'Criar conta gratuita')
  const code = await page.getByLabel('Código de recuperação').inputValue()
  assert.match(code, /^PM-/)
  await done(page)
  return code
}
async function team(page) {
  await click(page, 'Minha conta')
  await click(page, 'Equipe e estúdios')
}
const headers = { 'X-Personal-Max': '1' }
try {
  const recovery = await register(p, 'Rafael Mendes', owner)
  const initial = await (await p.request.get(url + '/api/workspace')).json()
  const workspace = seed(true)
  assert.ok(
    (await p.request.put(url + '/api/workspace', { headers, data: { ...initial, data: workspace } })).ok(),
  )
  await p.reload()
  await click(p, 'Gestão')
  await click(p, 'Equipe')
  await click(p, 'Criar estúdio')
  await field(p, 'name', 'Estúdio Movimento')
  await click(modal(p), 'Criar estúdio')
  await click(p, 'Convidar professor')
  await field(p, 'email', teacher)
  const allow = (name, role) => p.getByLabel('Acesso a ' + name).selectOption(role)
  await allow('Ana Carvalho', 'publish')
  await allow('Bruno Almeida', 'view')
  await allow('Camila Rocha', 'edit')
  await widths(p, 'dialog, .permissionList')
  await shot(p, 'permissoes')
  await click(p, 'Gerar convite')
  const code = await p.getByLabel('Código do convite').inputValue()
  await click(p, 'Concluir')
  await p.getByText('Pendente').waitFor()
  await register(m, 'Marina Costa', teacher)
  await team(m)
  await click(m, 'Usar convite')
  await field(m, 'code', code)
  await click(m, 'Entrar no estúdio')
  await m.locator('.studentAccess').first().waitFor()
  assert.equal(await m.locator('.studentAccess').count(), 3)
  const student = (name) => m.locator('button.studentAccess').filter({ hasText: name }).first().click()
  await widths(m, '.manage, .managementHead nav,.studioCard')
  await view(m, 390)
  await shot(m, 'equipe-celular')
  await student('Bruno Almeida')
  await m.getByText('Somente consulta').waitFor()
  assert.equal(await m.locator('dialog input').count(), 0)
  await click(m, 'Fechar ficha')
  await student('Camila Rocha')
  await m.locator('.sharedPlan .workout').waitFor()
  assert.equal(await modal(m).getByRole('button', { name: 'Publicar', exact: true }).count(), 0)
  await click(m, 'Semana')
  await click(m, 'Adicionar exercício')
  await m.getByPlaceholder('Buscar exercício', { exact: true }).fill('supino')
  await m.locator('.exercisePicker .studentAccess').first().click()
  await click(m, 'Salvar ficha')
  await m.getByText('Ficha salva').waitFor()
  await click(modal(m), 'Fechar')
  await student('Ana Carvalho')
  await m.locator('.sharedPlan .sets input').first().fill('5')
  assert.ok(await modal(m).getByRole('button', { name: 'Publicar', exact: true }).isDisabled())
  await click(m, 'Salvar ficha')
  await m.getByText('Ficha salva').waitFor()
  await widths(m, '.sharedPlan,.planFooter,.planTabs,.sharedPlan .workout')
  await view(m, 1100)
  await shot(m, 'ficha-compartilhada')
  await view(m, 390)
  await click(m, 'Publicar')
  // A new owner draft must never be published under an earlier confirmation.
  await m.getByRole('button', { name: 'Confirmar publicação' }).waitFor()
  const concurrent = await (await p.request.get(url + '/api/workspace')).json()
  concurrent.data.students[0].weeks[0].blocks[0].note = 'Revisado pelo responsável.'
  assert.ok((await p.request.put(url + '/api/workspace', { headers, data: concurrent })).ok())
  await m.evaluate(() => window.dispatchEvent(new Event('focus')))
  await m.getByText(/Revise antes de publicar/).waitFor()
  assert.equal(await m.getByRole('button', { name: 'Confirmar publicação' }).count(), 0)
  await click(m, 'Publicar')
  await click(m, 'Confirmar publicação')
  const link = await m.getByLabel('Link de Ana Carvalho').inputValue()
  const published = await (await m.request.get(url + '/api/t/' + link.split('/').at(-1))).json()
  assert.equal(published.sheet.block.rows[0].sets, '5')
  assert.equal(published.sheet.block.note, 'Revisado pelo responsável.')
  await click(modal(m), 'Fechar')
  await click(modal(m), 'Fechar')
  await click(p, 'Atualizar equipe')
  await p.getByText('Marina Costa', { exact: true }).first().waitFor()
  await p.locator('.activity').first().waitFor()
  await widths(p, '.manage,.managementHead nav,.studioCard,.teacherAccess')
  await view(p, 1400)
  await shot(p, 'equipe')
  await click(p, 'Permissões')
  await allow('Ana Carvalho', '')
  await click(p, 'Salvar permissões')
  await p.getByText('2 alunos', { exact: true }).waitFor()
  await student('Ana Carvalho')
  await m.getByText(/Seu acesso a este aluno mudou/).waitFor()
  await click(modal(m), 'Fechar')
  await m.locator('.studentAccess').filter({ hasText: 'Ana Carvalho' }).waitFor({ state: 'detached' })
  await click(p, 'Remover ' + teacher)
  await click(p, 'Remover acesso')
  await p.getByText('Convide seu primeiro professor').waitFor()
  await click(p, 'Treinos')
  assert.equal(await p.locator('.sets input').first().inputValue(), '5')
  await click(p, 'Minha conta')
  await Promise.all([p.waitForEvent('load'), click(p, 'Sair')])
  await click(p, 'Minha conta')
  await click(p, 'Entrar')
  await click(p, 'Esqueci minha senha')
  await field(p, 'email', owner)
  await field(p, 'code', recovery)
  await field(p, 'password', 'nova senha de teste')
  await field(p, 'confirm', 'nova senha de teste')
  await click(p, 'Redefinir senha')
  await p.getByText('Guarde seu código', { exact: true }).waitFor()
  const next = await p.getByLabel('Código de recuperação').inputValue()
  assert.notEqual(next, recovery)
  await done(p)
  assert.equal(await p.locator('.sets input').first().inputValue(), '5')
  await click(p, 'Minha conta')
  await click(p, 'Segurança')
  await field(p, 'current', 'nova senha de teste')
  await click(p, 'Gerar novo código')
  assert.notEqual(await p.getByLabel('Código de recuperação').inputValue(), next)
  await done(p)
  assert.deepEqual(errors, [])
  console.log(
    'Estúdio, convite, 3 permissões, edição, publicação, revogação e recuperação em duas contas OK',
  )
} catch (e) {
  for (const page of [p, m])
    console.log(
      await page
        .locator('body')
        .innerText()
        .then((s) => s.slice(-520)),
    )
  throw e
} finally {
  await browser.close()
  await stop()
}
