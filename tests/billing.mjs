import { billingEditor, billingDeletion } from './billingEditor.mjs'
import { createHash, randomBytes } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { launch } from './fixture.ts'
import { stripeFixture } from './stripeFixture.ts'
import { seed } from '../server/seed.ts'
const stripe = await stripeFixture(4021)
const { url, stop, folder } = await launch(4021, stripe.env)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
const trainer = await browser.newContext({ locale: 'pt-BR', viewport: { width: 1440, height: 960 } })
const page = await trainer.newPage()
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
async function studentReturn(workspaceId, student) {
  const db = new DatabaseSync(folder + '/personal.sqlite')
  try {
    const session = randomBytes(32).toString('base64url'),
      binding = crypto.randomUUID()
    const stamp = new Date().toISOString()
    db.prepare(
      'INSERT INTO portal_access(id,owner,student,email,created,verified,expires) VALUES(?,?,?,?,?,?,?)',
    ).run(binding, workspaceId, student, 'aluno@example.org', stamp, stamp, Date.now() + 3600000)
    db.prepare('INSERT INTO portal_sessions(digest,binding,expires) VALUES(?,?,?)').run(
      createHash('sha256').update(session).digest('hex'),
      binding,
      Date.now() + 3600000,
    )
    const request = stripe.requests.find(
      (r) => r.path === '/checkout/sessions' && r.account !== stripe.platform,
    )
    const params = new URLSearchParams(request.data)
    const owners = () => db.prepare('SELECT count(*) n FROM owners').get().n
    const before = owners()
    for (const portal of [false, true]) {
      const pupil = await browser.newPage({ viewport: { width: portal ? 1440 : 320, height: 820 } })
      const context = pupil.context()
      if (portal) {
        await context.addCookies([
          {
            name: 'pm_portal',
            value: session,
            domain: 'localhost',
            path: '/api/portal',
            httpOnly: true,
            sameSite: 'Strict',
          },
        ])
        assert.equal((await pupil.request.get(url + '/api/portal/home')).status(), 200)
      }
      const api = []
      pupil.on('request', (r) => {
        if (new URL(r.url()).pathname.startsWith('/api/')) api.push(r.url())
      })
      for (const target of [
        params.get('success_url'),
        params.get('cancel_url'),
        '/?checkout=retorno',
        '/?checkout=cancelado',
      ]) {
        const destination = new URL(target, stripe.env.PUBLIC_ORIGIN)
        assert.equal(destination.origin, stripe.env.PUBLIC_ORIGIN)
        await pupil.goto(url + destination.pathname + destination.search, { waitUntil: 'networkidle' })
        assert.deepEqual(api, [], 'O retorno do aluno deve permanecer fora da área administrativa')
        assert.equal(owners(), before)
        assert.equal(
          (await context.cookies()).some((c) => c.name === 'pm_session'),
          false,
        )
        const text = await pupil.locator('body').innerText()
        assert.match(text, /confira.*profissional/i)
        assert.doesNotMatch(text, /pagamento (confirmado|cancelado)|editor|demonstração/i)
        assert.ok(await pupil.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      }
      if (portal) assert.equal((await pupil.request.get(url + '/api/portal/home')).status(), 200)
      await pupil.close()
    }
  } finally {
    db.close()
  }
}
try {
  await call('register', { email: 'personal@example.org', name: 'Raul', password: 'senha de teste local' })
  const { workspaceId, revision } = await call('workspace')
  const data = seed(true)
  data.students[1].name = data.students[0].name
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
  const trial = button('Ativar Profissional')
  await trial.waitFor()
  await delayConfig()
  await button('Testar Profissional', section).press('Enter')
  const link = section.getByRole('link', { name: 'Abrir checkout de teste' })
  await link.waitFor()
  assert.equal(await trial.isVisible(), false, 'Checkout em aberto bloqueia as ações do piloto')
  assert.equal(await button('Ativar Estúdio').isVisible(), false)
  await page.getByText('Checkout de teste iniciado').waitFor()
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
  await trial.waitFor()
  await page.getByText(/Conciliação.*cancelada/i).waitFor()
  assert.equal((await call('pilot/' + workspaceId)).subscription.active, 'free')
  await button('Voltar aos treinos').click()
  await button('Gestão').click()
  await button('Financeiro').press('Enter')
  const receipts = page.getByRole('region', { name: 'Recebimento direto de teste' })
  await receipts.waitFor()
  await fit(receipts)
  await button('Nova cobrança').press('Enter')
  const studentSelect = page.getByRole('dialog').getByRole('combobox', { name: 'Aluno' })
  await studentSelect.waitFor()
  const names = await studentSelect
    .locator('option')
    .filter({ hasText: data.students[0].name })
    .allTextContents()
  assert.equal(names.length, 2)
  assert.notEqual(names[0], names[1], 'O cadastro deve distinguir alunos homônimos')
  assert.match(names[0], /aluno 1/i)
  assert.match(names[1], /aluno 2/i)
  await studentSelect.press('Home')
  await studentSelect.press('ArrowDown')
  assert.equal(await studentSelect.inputValue(), data.students[1].id)
  await page.getByLabel('Plano ou serviço').fill('Mensal')
  await page.getByLabel('Valor (R$)').fill('130,00')
  await page.locator('dialog input[type=date]').fill('2030-08-30')
  await button('Salvar cobrança').press('Enter')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  const rows = page.locator('.financeGrid.managementRow')
  assert.equal(await rows.count(), 2)
  for (const name of names) assert.equal(await rows.filter({ hasText: name }).count(), 1)
  await button('Opções da cobrança de ' + names[1]).press('Enter')
  await button('Registrar recebimento').press('Enter')
  await page.getByRole('dialog').getByText(names[1], { exact: true }).waitFor()
  await button('Cancelar', page.getByRole('dialog')).press('Enter')
  await button('Vincular conta de teste', receipts).press('Enter')
  const connected = receipts.getByRole('link', { name: 'Concluir cadastro na Stripe' })
  await connected.waitFor()
  assert.ok((await connected.getAttribute('href')).startsWith('https://connect.stripe.com/'))
  const account = [...stripe.accounts.values()][0]
  account.ready = true
  await button('Conferir vínculo', receipts).click()
  const invoice = receipts.getByLabel('Cobrança de teste')
  const options = invoice.locator('option').filter({ hasText: 'Mensal' })
  await options.nth(1).waitFor({ state: 'attached' })
  const labels = await options.allTextContents()
  assert.notEqual(labels[0], labels[1], 'O checkout deve distinguir alunos homônimos')
  for (const [i, name] of names.entries()) assert.ok(labels[i].includes(name))
  await invoice.press('ArrowDown')
  await invoice.press('ArrowDown')
  assert.equal(await invoice.locator('option:checked').textContent(), labels[1])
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
  await receipts.getByText(names[1], { exact: true }).waitFor()
  await studentReturn(workspaceId, data.students[1].id)
  direct.state = 'paid'
  await button('Conferir recebimento', receipts).click()
  await receipts.getByText('Recebida', { exact: true }).waitFor()
  await page.locator('.financeGrid .billStatus.paid').first().waitFor()
  const settled = (await call('workspace')).data.students
  assert.equal(settled[0].invoices[0].paid, '')
  assert.match(settled[1].invoices[0].paid, /^\d{4}-/)
  direct.state = 'refunded'
  await button('Conferir recebimento', receipts).click()
  await receipts.getByText('Estornada', { exact: true }).waitFor()
  assert.equal((await call('workspace')).data.students[1].invoices[0].paid, '')
  await button('Gerar link de teste', receipts).click()
  await hosted.waitFor()
  await button('Opções da cobrança de ' + names[1]).click()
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
  await page.keyboard.press('Escape')
  await billingEditor({ page, url, stripe, call, button, workspaceId, name: names[0] })
  await billingDeletion({ page, url, stripe, call, button, workspaceId, fit, name: names[0] })
  assert.deepEqual(errors, [])
  console.log('OK · assinatura, cancelamento, recebimento direto, estorno e Pix de 320 a 1440 px')
} finally {
  await browser.close()
  await stop()
  stripe.stop()
}
