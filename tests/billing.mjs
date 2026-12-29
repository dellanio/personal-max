import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { launch } from './fixture.ts'
import { stripeFixture } from './stripeFixture.ts'
import { seed } from '../server/seed.ts'
const stripe = await stripeFixture(4021)
const { url, stop } = await launch(4021, stripe.env)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
const page = await browser.newPage({ locale: 'pt-BR', viewport: { width: 1440, height: 960 } })
page.setDefaultTimeout(6500)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const call = async (path, data, method = data ? 'POST' : 'GET') => {
  const res = await page.request.fetch(url + '/api/' + path, {
    method,
    data,
    headers: { 'X-Personal-Max': '1' },
  })
  assert.equal(res.status(), 200)
  return res.json()
}
const button = (name, root = page) => root.getByRole('button', { name, exact: true }).first()
const fit = async (node) => {
  for (const width of [320, 375, 580, 768, 980, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(() => document.fonts.ready)
    assert.ok(await node.evaluate((el) => el.scrollWidth <= el.clientWidth + 2), 'Largura ' + width)
  }
}
try {
  await call('register', { email: 'personal@example.org', name: 'Raul', password: 'senha de teste local' })
  const { workspaceId, revision } = await call('workspace')
  const data = seed(true)
  data.students[0].invoices = [
    { id: crypto.randomUUID(), plan: 'Mensal', amount: 13000, due: '2030-08-30', paid: '' },
  ]
  await call('workspace', { workspaceId, data, revision }, 'PUT')
  await call('pilot/' + workspaceId + '/guide', { hidden: true }, 'PUT')
  await page.goto(url)
  await button('Minha conta').click()
  await button('Planos e uso').click()
  await button('Ver planos').press('Enter')
  const section = page.getByRole('region', { name: 'Assinatura de teste' })
  await section.waitFor()
  await fit(section)
  const delayConfig = async () =>
    page.route(
      '**/api/billing/' + workspaceId,
      async (route) => {
        const response = await route.fetch()
        await new Promise((resolve) => setTimeout(resolve, 150))
        await route.fulfill({ response })
      },
      { times: 1 },
    )
  await delayConfig()
  await button('Testar Profissional', section).press('Enter')
  const link = section.getByRole('link', { name: 'Abrir checkout de teste' })
  await link.waitFor()
  assert.ok(await link.evaluate((a) => a === document.activeElement), 'Foco no checkout da assinatura')
  const sub = [...stripe.sessions.values()][0]
  assert.equal(await link.getAttribute('href'), 'https://checkout.stripe.com/c/pay/' + sub.id)
  assert.equal((await call('pilot/' + workspaceId)).subscription.active, 'free')
  await section.getByText('Aguardando pagamento', { exact: true }).waitFor()
  await fit(section)
  sub.state = 'paid'
  await button('Conferir pagamento', section).click()
  await section.getByText('Ativa', { exact: true }).waitFor()
  assert.equal((await call('pilot/' + workspaceId)).subscription.active, 'pro')
  await button('Cancelar assinatura', section).press('Enter')
  await button('Confirmar cancelamento', section).click()
  await section.getByText('Cancelada', { exact: true }).waitFor()
  assert.equal((await call('pilot/' + workspaceId)).subscription.active, 'free')
  await button('Voltar aos treinos').click()
  await button('Gestão').click()
  await button('Financeiro').press('Enter')
  const receipts = page.getByRole('region', { name: 'Recebimento direto de teste' })
  await receipts.waitFor()
  await fit(receipts)
  await button('Vincular conta de teste', receipts).press('Enter')
  const connected = receipts.getByRole('link', { name: 'Concluir cadastro na Stripe' })
  await connected.waitFor()
  assert.ok((await connected.getAttribute('href')).startsWith('https://connect.stripe.com/'))
  const account = [...stripe.accounts.values()][0]
  account.ready = true
  await button('Conferir vínculo', receipts).click()
  const invoice = receipts.getByLabel('Cobrança de teste')
  await invoice.selectOption({
    label: await invoice.locator('option').filter({ hasText: 'Mensal' }).first().innerText(),
  })
  const action = button('Gerar link de teste', receipts)
  await delayConfig()
  await action.press('Enter')
  const hosted = receipts.getByRole('link', { name: 'Abrir pagamento de teste' })
  await hosted.waitFor()
  assert.ok(await hosted.evaluate((a) => a === document.activeElement), 'Foco no checkout do recebimento')
  const direct = [...stripe.sessions.values()].find((x) => x.mode === 'payment')
  assert.equal(direct.stripeAccount, account.id)
  assert.equal(await hosted.getAttribute('href'), 'https://checkout.stripe.com/c/pay/' + direct.id)
  await fit(receipts)
  direct.state = 'paid'
  await button('Conferir recebimento', receipts).click()
  await receipts.getByText('Recebida', { exact: true }).waitFor()
  await page.locator('.financeGrid .billStatus.paid').first().waitFor()
  assert.match((await call('workspace')).data.students[0].invoices[0].paid, /^\d{4}-/)
  direct.state = 'refunded'
  await button('Conferir recebimento', receipts).click()
  await receipts.getByText('Estornada', { exact: true }).waitFor()
  assert.equal((await call('workspace')).data.students[0].invoices[0].paid, '')
  await button('Gerar link de teste', receipts).click()
  await hosted.waitFor()
  await button('Opções da cobrança de ' + data.students[0].name).click()
  await button('Editar cobrança').click()
  await page.getByLabel('Valor (R$)').fill('145,00')
  await button('Salvar alterações').click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  assert.equal(await hosted.isVisible(), false, 'Um checkout de valor antigo não pode ser copiado')
  await button('Cancelar link de teste', receipts).click()
  await receipts.getByText('Checkout vencido', { exact: true }).waitFor()
  await button('Gerar link de teste', receipts).click()
  await hosted.waitFor()
  const retry = [...stripe.sessions.values()].at(-1)
  assert.equal(retry.amount, 14500)
  retry.state = 'failed'
  await button('Conferir recebimento', receipts).click()
  await button('Encerrar tentativa recusada', receipts).press('Enter')
  await receipts.getByText('Cancelada', { exact: true }).waitFor()
  await button('Gerar link de teste', receipts).waitFor()
  await button('Pausar recebimentos', receipts).click()
  await button('Retomar vínculo', receipts).waitFor()
  await button('Dados de pagamento').click()
  const pix = page.getByRole('dialog').getByLabel('Chave Pix', { exact: true })
  await pix.fill('pix@example.org')
  assert.equal(await pix.inputValue(), 'pix@example.org')
  assert.deepEqual(errors, [])
  console.log('OK · assinatura, cancelamento, recebimento direto, estorno e Pix de 320 a 1440 px')
} finally {
  await browser.close()
  await stop()
  stripe.stop()
}
