import { chromium } from 'playwright'
import { launch } from './fixture.ts'
import { today, id } from '../src/model.ts'
import assert from 'node:assert/strict'
const { url, stop } = await launch(3937)
const button = (root, name) => root.getByRole('button', { name, exact: true })
const click = (root, name) => button(root, name).click()
const errors = []
let browser
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
  const p = await browser.newPage({ viewport: { width: 1440, height: 1024 }, locale: 'pt-BR' })
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(5500)
  await p.goto(url)
  const savedStatus = p.locator('.editorFooter').getByText('Alterações salvas', { exact: true })
  const home = async () => (await p.request.get(url + '/api/workspace')).json()
  await click(p, 'Publicar treino')
  await click(p, 'Confirmar publicação')
  const link = await p.locator('#shareUrl').inputValue()
  await click(p, 'Fechar')
  const published = async () => (await p.request.get(link.replace('/t/', '/api/t/'))).json()
  const before = await published()
  assert.equal(before.sheet.block.rows[0].load, '40')
  const d = p.getByRole('dialog', { name: 'Planejar ciclo' })
  const open = async () => {
    await click(p, 'Opções de semana')
    await click(p, 'Planejar ciclo')
    await d.getByText('Ana Carvalho', { exact: true }).waitFor()
  }
  await open()
  await d.getByText('Base na semana 1', { exact: true }).waitFor()
  await p.keyboard.press('Escape')
  assert.equal((await home()).data.students[0].weeks.length, 1)
  await open()
  const name = d.getByLabel('Nome do ciclo')
  await name.fill(' ')
  const create = button(d, 'Criar 4 semanas')
  assert.ok(await create.isDisabled())
  await name.fill('Força e controle')
  await d.getByLabel('Incremento semanal').selectOption('250')
  await d.getByLabel('Recuperação final').selectOption('1000')
  const load = d.locator('.cycleRow').first().locator('.cycleNext')
  assert.equal(await load.innerText(), '41 kg')
  await click(d, 'Semana 5 · Recuperação')
  assert.equal(await load.innerText(), '36 kg')
  await click(d, 'Semana 2 · +2,5%')
  const second = d.getByRole('checkbox', { name: 'Supino inclinado com halteres' })
  await second.uncheck()
  assert.equal(await d.locator('.cycleRow').nth(1).locator('.cycleNext').innerText(), '14 kg')
  await d.getByLabel('Treino da prévia').selectOption('1')
  assert.equal(await load.innerText(), '30,75 kg')
  await d.getByLabel('Treino da prévia').selectOption('0')
  await p.evaluate(() => document.fonts.ready)
  for (const width of [1440, 860, 640, 490, 390, 320]) {
    await p.setViewportSize({ width, height: width < 700 ? 844 : 1024 })
    const overflow = await d
      .locator('.cycleFields,.cycleGrid,.cycleRow,.cycleActions')
      .evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className))
    assert.deepEqual(overflow, [], String(width) + 'px')
    assert.ok(await d.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
    if (width === 1440 || width === 390) {
      await d.evaluate((el) => (el.scrollTop = 0))
      await p.screenshot({ path: 'test-results/ciclo-' + width + '.png', animations: 'disabled' })
    }
  }
  await d.getByLabel('Novas semanas').selectOption('8')
  await click(d, 'Semana 9 · Recuperação')
  assert.equal(await load.innerText(), '36 kg')
  await d.getByLabel('Novas semanas').selectOption('4')
  await create.click()
  const badge = p.locator('.cycleStamp')
  await badge.getByText('Força e controle', { exact: true }).waitFor()
  const first = p.locator('.workout .load input').first()
  assert.equal(await first.inputValue(), '41')
  await p.setViewportSize({ width: 1440, height: 1024 })
  await p.keyboard.press('Control+z')
  await badge.waitFor({ state: 'hidden' })
  assert.equal(await first.inputValue(), '40')
  await p.keyboard.press('Control+y')
  await badge.waitFor()
  await savedStatus.waitFor()
  assert.equal((await home()).data.students[0].weeks.length, 5)
  await p.reload()
  await badge.waitFor()
  assert.equal(await first.inputValue(), '41')
  await first.fill('42,5')
  await savedStatus.waitFor()
  const saved = (await home()).data.students[0].weeks
  assert.deepEqual(
    saved.map((w) => w.blocks[0].rows[0].load),
    ['40', '42,5', '42', '43', '36'],
  )
  assert.ok(saved.every((w) => w.blocks[0].rows[1].load === '14'))
  assert.deepEqual(await published(), before)
  await click(p, 'Opções de semana')
  await click(p, 'Duplicar semana')
  await badge.waitFor({ state: 'hidden' })
  await savedStatus.waitFor()
  assert.equal((await home()).data.students[0].weeks[5].cycle, undefined)
  // Undo must bring back the selected source, even outside week 1, workout A.
  await click(p.locator('.tabs'), 'Treino B')
  await open()
  await create.click()
  await badge.waitFor()
  await p.keyboard.press('Control+z')
  await badge.waitFor({ state: 'hidden' })
  assert.equal(await p.locator('.week').innerText(), 'Semana 6')
  assert.equal(await p.locator('.tabs .on').innerText(), 'Treino B')
  await click(p.locator('.tabs'), 'Treino A')
  await savedStatus.waitFor()
  // A student sends a report after the trainer has already opened the editor.
  const report = await p.request.post(link.replace('/t/', '/api/t/'), {
    headers: { 'X-Personal-Max': '1' },
    data: {
      id: id(),
      version: before.sheet.version,
      manual: false,
      interrupted: true,
      date: today(),
      duration: 90,
      sets: [
        {
          row: before.sheet.block.rows[0].id,
          set: 1,
          load: '40',
          reps: '10',
          feedback: { discomfort: true },
        },
      ],
    },
  })
  assert.equal(report.status(), 200)
  await open()
  const flagged = d.getByRole('checkbox', { name: 'Supino reto com barra', exact: true })
  await d.getByText(/Desconforto recente/).waitFor()
  assert.equal(await flagged.isDisabled(), true)
  await d.getByLabel('Incremento semanal').selectOption('250')
  assert.equal(await load.innerText(), '42,5 kg')
  await click(d, 'Cancelar')
  await click(p, 'Opções de semana')
  await click(p, 'Nova semana')
  await open()
  await d.getByText(/Complete todos os treinos/).waitFor()
  assert.ok(await create.isDisabled())
  await click(d, 'Cancelar')
  await savedStatus.waitFor()
  await p.route('**/api/workspace', (route) => route.abort())
  await click(p, 'Opções de semana')
  await click(p, 'Planejar ciclo')
  await d.getByText(/Não foi possível atualizar os relatos/).waitFor()
  assert.equal(await create.count(), 0)
  await click(d, 'Fechar')
  await p.unroute('**/api/workspace')
  const external = await home()
  external.data.students[0].goal = 'Condicionamento'
  assert.equal(
    (
      await p.request.put(url + '/api/workspace', { headers: { 'X-Personal-Max': '1' }, data: external })
    ).status(),
    200,
  )
  await click(p, 'Opções de semana')
  await click(p, 'Planejar ciclo')
  await d.getByText(/alterações em outra aba/).waitFor()
  assert.equal(await create.count(), 0)
  await click(d, 'Fechar')
  await p.context().clearCookies()
  await click(p, 'Opções de semana')
  await click(p, 'Planejar ciclo')
  await d.getByText(/sessão mudou/).waitFor()
  assert.equal(await create.count(), 0)
  await click(d, 'Fechar')
  assert.deepEqual(errors, [])
  console.log(
    'OK · prévia de ciclo, seleção por exercício, recuperação, telas de 320 a 1440 px, desfazer, recarga e link original',
  )
} finally {
  await browser?.close()
  await stop()
}
