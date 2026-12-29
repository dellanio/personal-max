import { DatabaseSync } from 'node:sqlite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { launch } from './fixture.ts'
import { seed } from '../server/seed.ts'
const { url, stop, folder } = await launch(4017, {
  PUBLIC_ORIGIN: 'https://localhost:4017',
  CUSTOM_DOMAIN_TARGET: 'edge.personal.example',
})
const db = new DatabaseSync(folder + '/personal.sqlite')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
const page = await browser.newPage({ locale: 'pt-BR', viewport: { width: 1440, height: 900 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.setDefaultTimeout(5500)
const button = (name) => page.getByRole('button', { name, exact: true }).first()
const call = async (path, data, method = data ? 'POST' : 'GET') => {
  const res = await page.request.fetch(url + '/api/' + path, {
    method,
    data,
    headers: { 'X-Personal-Max': '1' },
  })
  assert.equal(res.status(), 200)
  return res.json()
}
const domain = 'treino.estudio.example'
const card = page.getByRole('region', { name: 'Domínio próprio' })
async function widths(node) {
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 880 })
    await page.evaluate(() => document.fonts.ready)
    assert.ok(await node.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), 'Janela em ' + width)
  }
}
try {
  await call('register', { email: 'joana@example.org', password: 'senha de teste longa', name: 'Joana' })
  const { workspaceId, revision } = await call('workspace')
  await call('workspace', { data: seed(true), workspaceId, revision }, 'PUT')
  await page.goto(url)
  await button('Gestão').click()
  await button('Minha marca').press('Enter')
  const field = card.getByLabel('Subdomínio', { exact: true })
  await field.fill('example.org')
  await button('Iniciar configuração').click()
  await card.getByRole('alert').waitFor()
  await field.fill(domain)
  await button('Iniciar configuração').press('Enter')
  await card.getByText('Aguardando comprovação').waitFor()
  await card.getByText('_personal-max.' + domain).waitFor()
  await page.waitForFunction(() => document.activeElement?.classList.contains('domainHost'))
  await widths(card)
  // Simulate the certificate authority on the isolated fixture. No DNS or public TLS requests.
  await page.route(
    '**/api/domains/*/verify',
    async (route) => {
      db.prepare("UPDATE delivery_domains SET status='active',checked=?,validUntil=? WHERE owner=?").run(
        Date.now(),
        Date.now() + 86400000,
        workspaceId,
      )
      await route.fulfill({ json: (await call('domains/' + workspaceId)).domain })
    },
    { times: 1 },
  )
  await button('Verificar DNS e TLS').click()
  await card.getByText('Ativo', { exact: true }).waitFor()
  await page.waitForFunction(() => document.activeElement?.classList.contains('domainHost'))
  await button('Treinos').click()
  await button('Publicar treino').click()
  await button('Confirmar publicação').click()
  const original = await page.locator('#shareUrl').inputValue()
  assert.ok(original.startsWith(url + '/t/'))
  await button('Usar domínio próprio').press('Enter')
  await button('Usar endereço oficial').waitFor()
  const secondary = await page.locator('#shareUrl').inputValue()
  assert.ok(secondary.startsWith('https://' + domain + '/t/'))
  assert.ok(!secondary.includes(original.split('/').pop()))
  await widths(page.getByRole('dialog'))
  await button('Usar endereço oficial').click()
  assert.equal(await page.locator('#shareUrl').inputValue(), original)
  await button('Fechar').click()
  await button('Gestão').click()
  await button('Minha marca').click()
  await button('Revogar domínio').click()
  await button('Confirmar revogação').click()
  await field.waitFor()
  await page.waitForFunction(
    () => document.activeElement?.getAttribute('placeholder') === 'treino.seuestudio.com.br',
  )
  assert.equal((await page.request.get(original)).status(), 200)
  const student = await browser.newPage({ locale: 'pt-BR', viewport: { width: 390, height: 840 } })
  student.setDefaultTimeout(9000)
  await student.goto(original)
  const file = student.waitForEvent('download')
  await student.getByRole('button', { name: 'PDF', exact: true }).click()
  assert.equal(await (await file).failure(), null)
  await student.waitForFunction(
    async () =>
      navigator.serviceWorker.controller && (await caches.keys()).some((k) => k.startsWith('pm-sheet-')),
  )
  await student.context().setOffline(true)
  await student.reload({ waitUntil: 'domcontentloaded' })
  await student.getByRole('button', { name: 'Iniciar treino', exact: true }).waitFor()
  await student.context().setOffline(false)
  await student.close()
  assert.deepEqual(errors, [])
  console.log(
    'OK · DNS/TLS simulados, domínio próprio, compartilhamento, revogação e link oficial de 320 a 1440 px',
  )
} finally {
  await browser.close()
  db.close()
  await stop()
}
