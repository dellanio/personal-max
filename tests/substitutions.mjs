import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { launch } from './fixture.ts'
import { waitForAsync } from './waitForAsync.mjs'

const { url, stop } = await launch(3941)
const button = (root, name) => root.getByRole('button', { name, exact: true })
const click = (root, name) => button(root, name).click()
const focused = (loc) => loc.evaluate((x) => x === document.activeElement)
const original = 'Supino reto com barra',
  alternative = 'Supino reto com halteres'
const errors = []
let browser
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
  async function openPage(width) {
    const p = await browser.newPage({ viewport: { width, height: 900 }, locale: 'pt-BR' })
    p.setDefaultTimeout(7000)
    p.on('pageerror', (e) => errors.push(e.message))
    return p
  }
  async function widths(p, loc, name) {
    for (const width of [1440, 768, 320, 390]) {
      await p.setViewportSize({ width, height: 900 })
      assert.ok(await loc.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), name + ' ' + width)
      if (width === 320 || width === 1440)
        await p.screenshot({ path: 'test-results/' + name + '-' + width + '.png', animations: 'disabled' })
    }
  }
  const p = await openPage(1440)
  const call = async (path, data, method = data ? 'POST' : 'GET') => {
    const response = await p.request.fetch(url + '/api/' + path, {
      method,
      data,
      headers: { 'X-Personal-Max': '1' },
    })
    assert.equal(response.status(), 200, path)
    return response.json()
  }
  await call('demo', {})
  const initial = await call('workspace')
  const student = initial.data.students[0],
    block = student.weeks[0].blocks[0]
  block.rows = block.rows.slice(0, 2)
  const [a, b] = block.rows
  // Imported row IDs may overlap Object.prototype. The chosen option and load
  // must still survive a reload with no network.
  a.id = '__proto__'
  a.sets = b.sets = '2'
  a.rest = b.rest = '0'
  await call('workspace', initial, 'PUT')
  await p.goto(url)
  const opener = button(p, 'Opções de ' + original)
  await opener.press('Enter')
  const authorize = button(p, 'Autorizar trocas')
  assert.ok(await authorize.isVisible(), 'O menu da linha oferece autorização explícita')
  await authorize.press('Enter')
  const d = p.getByRole('dialog', { name: 'Substituições autorizadas' })
  const add = d.getByLabel('Exercício alternativo')
  async function approve(id) {
    await add.selectOption(id)
    assert.ok(
      await button(d, 'Salvar alternativas').isDisabled(),
      'A escolha pendente exige adicionar a opção',
    )
    await button(d, 'Adicionar alternativa').press('Enter')
  }
  await approve('75')
  await d.getByLabel('Carga (kg) · ' + alternative).fill('12,5')
  const target = d.getByLabel('Repetições · ' + alternative)
  await target.fill('')
  assert.ok(await button(d, 'Salvar alternativas').isDisabled())
  await target.fill('8')
  await approve('f139')
  await approve('1694')
  assert.ok(await add.isDisabled())
  await click(d, 'Remover Supino na máquina')
  await d.getByText('Halteres', { exact: true }).first().waitFor()
  await widths(p, d, 'alternativas-editor')
  assert.ok((await button(d, 'Salvar alternativas').boundingBox()).height >= 48)
  await button(d, 'Salvar alternativas').press('Enter')
  await d.waitFor({ state: 'hidden' })
  assert.ok(await focused(opener))
  await p.setViewportSize({ width: 1440, height: 900 })
  await click(p, 'Técnicas de intensidade')
  await p
    .getByRole('alert')
    .filter({ hasText: /alternativas/i })
    .waitFor()
  assert.ok(await button(p, 'Aplicar técnica').isDisabled())
  await p.keyboard.press('Escape')
  await p.locator('.editorFooter').getByText('Alterações salvas').waitFor()
  await p.reload()
  await p.getByText('2 alternativas', { exact: true }).waitFor()
  const download = p.waitForEvent('download')
  await click(p, 'Baixar PDF')
  const pdf = getDocument({
    data: new Uint8Array(await readFile(await (await download).path())),
    useSystemFonts: true,
  })
  const doc = await pdf.promise
  const text = (await (await doc.getPage(1)).getTextContent()).items.map((x) => x.str).join(' ')
  assert.match(text, /Alternativa.*Supino reto com halteres.*Halteres.*8.*12,5 kg/)
  await pdf.destroy()
  await click(p, 'Publicar treino')
  await click(p, 'Confirmar publicação')
  const link = await p.locator('#shareUrl').inputValue()
  await click(p, 'Fechar')
  const token = link.split('/').at(-1)
  const cacheName = 'pm-sheet-' + token
  const m = await openPage(390)
  await m.goto(link)
  await waitForAsync(
    m,
    async (name) => {
      const cache = await caches.open(name)
      const paths = (await cache.keys()).map((x) => new URL(x.url).pathname)
      return (
        navigator.serviceWorker.controller &&
        ['/media/75.webp', '/media/75.mp4', '/media/f139.webp', '/media/f139-2.webp'].every((path) =>
          paths.includes(path),
        )
      )
    },
    10000,
    cacheName,
  )
  // Falta a mídia de uma opção. A sessão continua acessível sem buscar outras fichas.
  await m.evaluate(async (name) => {
    const cache = await caches.open(name)
    await cache.delete('/media/f139.webp')
    await cache.delete('/media/f139-2.webp')
  }, cacheName)
  await m.context().setOffline(true)
  await click(m, 'Iniciar treino')
  const exchange = button(m, 'Trocar exercício')
  await exchange.press('Enter')
  const choice = m.getByRole('dialog', { name: 'Trocar exercício' })
  await click(choice, 'Ver Supino no chão com halteres')
  await choice
    .getByText(/indisponível/i)
    .first()
    .waitFor()
  await m.keyboard.press('Escape')
  await choice.waitFor({ state: 'hidden' })
  assert.ok(await focused(exchange))
  async function useAlternative() {
    await exchange.press('Enter')
    await button(choice, 'Ver ' + alternative).press('Enter')
    await choice.locator('video[src="/media/75.mp4"]').waitFor()
    await button(choice, 'Usar alternativa').press('Enter')
    await m.getByRole('heading', { name: alternative }).waitFor()
  }
  await exchange.press('Enter')
  await click(choice, 'Ver ' + alternative)
  assert.match(await button(choice, 'Ver ' + alternative).ariaSnapshot(), /Halteres.*12,5 kg/)
  await widths(m, choice, 'alternativas-aluno')
  await click(choice, 'Usar alternativa')
  await m.locator('.session video[src="/media/75.mp4"]').waitFor()
  await m.getByLabel('Repetições feitas').fill('5')
  await m.locator('#load').fill('10')
  await exchange.press('Enter')
  await click(choice, 'Voltar ao original')
  assert.equal(await m.locator('#load').inputValue(), '40')
  assert.equal(await m.getByLabel('Repetições feitas').inputValue(), '10')
  await useAlternative()
  await m.reload({ waitUntil: 'domcontentloaded' })
  await m.getByRole('heading', { name: alternative }).waitFor()
  assert.equal(await m.locator('#load').inputValue(), '12,5')
  assert.equal(await m.getByLabel('Repetições feitas').inputValue(), '8')
  await widths(m, m.locator('.phoneScroll'), 'alternativas-treino')
  const complete = async () => {
    await m.waitForTimeout(375)
    await click(m, 'Concluir série')
  }
  await complete()
  assert.ok(!(await exchange.isVisible()))
  await m.reload({ waitUntil: 'domcontentloaded' })
  await m.getByRole('heading', { name: alternative }).waitFor()
  assert.ok(!(await exchange.isVisible()))
  await complete()
  await m
    .locator('.session')
    .getByText(/fale com o personal/i)
    .waitFor()
  await complete()
  await complete()
  await m.getByText('Aguardando sincronização').waitFor()
  await click(m, 'Ver histórico')
  await m.locator('dialog summary').first().click()
  await m.locator('dialog').getByText(new RegExp(alternative)).first().waitFor()
  await m
    .locator('dialog')
    .getByText(new RegExp('No lugar de ' + original))
    .first()
    .waitFor()
  await m.keyboard.press('Escape')
  await m.reload({ waitUntil: 'domcontentloaded' })
  await m.getByText('Aguardando sincronização').waitFor()
  await m.context().setOffline(false)
  await m.getByText('Aguardando sincronização').waitFor({ state: 'hidden' })
  const after = await call('workspace')
  assert.equal(after.logs.length, 1)
  assert.equal(after.logs[0].exercises[a.id], '75')
  assert.deepEqual(
    after.logs[0].sets.map((s) => s.alternative),
    ['75', '75', undefined, undefined],
  )
  await p.reload()
  await click(p.locator('.editorFooter'), 'Histórico')
  await p.locator('dialog summary').first().click()
  await p
    .locator('dialog')
    .getByText(new RegExp('No lugar de ' + original))
    .first()
    .waitFor()
  await click(m, 'Iniciar treino')
  await useAlternative()
  await m.getByLabel('Senti desconforto').check()
  assert.ok(!(await exchange.isVisible()))
  await click(m, 'Interromper e registrar relato')
  await click(m, 'Confirmar interrupção')
  await m.getByText('Seu relato foi enviado ao personal.').waitFor()
  assert.equal((await call('workspace')).interruptions[0].names[a.id], alternative)
  await call('publication/revoke', {
    workspaceId: after.workspaceId,
    revision: after.revision,
    student: student.id,
    block: block.id,
    previous: after.links[0].version,
  })
  await m.reload()
  await m.getByText(/link foi desativado/).waitFor()
  await waitForAsync(m, async (name) => !(await caches.has(name)), 10000, cacheName)
  assert.deepEqual(errors, [])
  console.log(
    'OK · autorização, teclado, PDF, falta de mídia, troca offline, recarga, histórico, relato e revogação',
  )
} finally {
  await browser?.close()
  await stop()
}
