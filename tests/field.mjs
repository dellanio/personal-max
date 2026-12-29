import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { launch, client } from './fixture.ts'
import { reference, recipient } from '../src/fieldTask.ts'

const { url, stop, restart } = await launch(3930)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
const notes = mkdtempSync('test-results/notes-')
const p = await browser.newPage({ viewport: { width: 1360, height: 940 }, locale: 'pt-BR' })
const errors = [],
  writes = []
p.on('pageerror', (e) => errors.push(e))
p.on('request', (r) => {
  if (r.method() !== 'GET') writes.push(new URL(r.url()).pathname)
})
p.setDefaultTimeout(6000)
const click = (name, root = p) => root.getByRole('button', { name, exact: true }).first().click()
const dialog = p.getByRole('dialog').last()
const view = (width) => p.setViewportSize({ width, height: width < 700 ? 810 : 940 })
const shot = async (name) => {
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({ path: 'test-results/' + name + '.png' })
}
async function fits() {
  for (const width of [320, 390, 768, 920, 1080, 1360]) {
    await view(width)
    const widths = await p
      .locator(
        '.fieldWindow,.fieldIntro,.fieldAssembly,.fieldAssembly main,.fieldHead,.fieldWindow .phone,.fieldIntroBody',
      )
      .evaluateAll((elements) => elements.map((el) => [el.className, el.scrollWidth - el.clientWidth]))
    for (const [el, diff] of widths) assert.ok(diff <= 1, el + ' excedeu ' + width + ' por ' + diff)
  }
}
const workspace = async () => await (await p.request.get(url + '/api/workspace')).json()
try {
  const html = await (await fetch(url)).text()
  const entry = html.match(/src="(\/assets\/index-[^"]+.js)"/)[1]
  const encoded = await fetch(url + entry, { headers: { 'Accept-Encoding': 'gzip' } })
  const plain = await fetch(url + entry, { headers: { 'Accept-Encoding': 'identity' } })
  assert.equal(encoded.headers.get('Content-Encoding'), 'gzip')
  assert.match(encoded.headers.get('Vary'), /Accept-Encoding/i)
  assert.equal(plain.headers.get('Content-Encoding'), null)
  assert.ok(Number(encoded.headers.get('Content-Length')) < Number(plain.headers.get('Content-Length')))
  assert.ok((await encoded.text()) === (await plain.text()))
  const registered = await p.request.post(url + '/api/register', {
    headers: { 'X-Personal-Max': '1' },
    data: { name: 'Rafael Mendes', email: 'teste@example.com', password: 'Senha de exemplo' },
  })
  assert.ok(registered.ok())
  const initial = await workspace()
  await restart({ PILOT_ADMIN_IDS: initial.workspaceId })
  await p.goto(url)
  await click('Minha conta')
  await click('Planos e uso')
  await click('Fazer teste')
  await p.locator('.fieldIntro').waitFor()
  await fits()
  await click('Iniciar teste')
  await p.locator('.fieldHead').waitFor()
  await fits()
  await click('Adicionar Agachamento livre')
  await click('Desfazer')
  await click('Refazer')
  await click('Desfazer')
  await view(375)
  await click('Ver ficha')
  await dialog.getByText('Para Ana Carvalho', { exact: false }).waitFor()
  await click('Fechar', dialog)
  for (const [i, item] of reference.entries()) {
    if (i === 2) await view(1360)
    await click('Buscar', dialog)
    const input = p.locator('#librarySearch')
    await input.fill(item.name)
    await input.press('Enter')
    const row = p.locator('.fieldAssembly .row').nth(i)
    await row.getByText(item.name, { exact: true }).waitFor()
    const change = async (key, n) => row.locator('.' + key + ' input').fill(String(n))
    await change('sets', item.sets)
    await change('reps', item.reps)
    await change('rest', item.rest)
    if (i === 1) await shot('teste-celular')
    if (i === 3) {
      await input.fill('')
      await shot('teste-montagem')
    }
  }
  await fits()
  await p.locator('.fieldAssembly .row').first().locator('.load input').fill('10')
  await p.getByText('Deixe a carga em branco.').waitFor()
  assert.equal(await p.getByText('Simular publicação', { exact: true }).count(), 0)
  await click('Desfazer')
  await click('Simular publicação')
  await dialog.getByLabel('Destinatário').selectOption('Ana Cardoso')
  await click('Confirmar simulação', dialog)
  await dialog.getByRole('alert').waitFor()
  await dialog.getByLabel('Destinatário').selectOption(recipient)
  await click('Confirmar simulação', dialog)
  await p.locator('.fieldPlayer .go').waitFor()
  await fits()
  await view(390)
  await shot('teste-aluno')
  await click('Iniciar treino')
  await click('Concluir série')
  await p.getByText('Resultado do teste', { exact: true }).waitFor()
  await p.getByText('Você corrigiu o destinatário', { exact: false }).waitFor()
  const baseline = p.getByLabel('Tempo na ferramenta habitual', { exact: false })
  await baseline.fill('03:70')
  await dialog.getByRole('alert').waitFor()
  await baseline.fill('05:12')
  await p.getByText('No PersonalMax, você levou', { exact: false }).waitFor()
  await p.getByLabel('Maior dificuldade', { exact: false }).selectOption('editing')
  await fits()
  const [file] = await Promise.all([p.waitForEvent('download'), click('Baixar resultado')])
  const csvPath = await file.path()
  const notePath = notes + '/ensaio.txt'
  writeFileSync(notePath, 'Observação fictícia de montagem')
  assert.ok(readFileSync(csvPath, 'utf8').includes('312;Sim;Preencher a ficha'))
  await shot('teste-resultado')
  await click('Compartilhar resultado')
  assert.deepEqual(writes, [])
  assert.deepEqual(await workspace(), initial)
  await p.getByRole('checkbox', { name: /Aceito compartilhar/ }).check()
  await click('Compartilhar resultado')
  await p.getByText('Resultado compartilhado. Você pode', { exact: false }).waitFor()
  await click('Concluir', dialog)
  await p.reload()
  await click('Minha conta')
  await click('Planos e uso')
  await click('Repetir teste')
  await click('Iniciar teste')
  await p.keyboard.press('Escape')
  await click('Descartar')
  await click('Apagar resultado')
  await click('Apagar resultado', dialog)
  await p.getByRole('button', { name: 'Fazer teste' }).waitFor()
  assert.deepEqual(writes, Array(2).fill('/api/pilot/' + initial.workspaceId))
  assert.ok(
    existsSync(csvPath) && existsSync(notePath),
    'Uma retirada no servidor não recolhe cópias locais',
  )
  // The operator, not the application, handles the local copies.
  await file.delete()
  rmSync(notePath)
  assert.ok(!existsSync(csvPath) && !existsSync(notePath), 'Conclua o descarte local do CSV e da nota')
  assert.deepEqual(await workspace(), initial)
  for (let i = 0; i < 3; i++) {
    const c = client(url)
    await c('register', {
      email: 'conta' + i + '@example.com',
      password: 'senha de teste',
      name: 'Participante ' + i,
    })
    const { workspaceId } = await c('workspace')
    await c('pilot/' + workspaceId, {
      version: 1,
      action: 'shareTest',
      consent: true,
      result: {
        assemblyMs: 130000 + i * 5000,
        firstSetMs: 10000,
        baselineSeconds: 185,
        obstacle: 'editing',
        wrongRecipient: i === 1,
      },
    })
  }
  await click('Administração')
  await p.getByLabel('Senha atual').fill('Senha de exemplo')
  await click('Acessar painel')
  await p.getByText('3 contas no período').waitFor()
  await p.locator('.fieldNumbers').getByText('02:15').waitFor()
  for (const width of [320, 375, 768, 1360]) {
    await view(width)
    assert.ok(await p.locator('.pilot').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  }
  assert.deepEqual(errors, [])
  console.log(
    'OK · teste de montagem, destinatário, primeira série, comparação, compartilhamento opcional e descarte local de CSV e nota',
  )
} catch (e) {
  await shot('erro-campo')
  throw e
} finally {
  rmSync(notes, { recursive: true, force: true })
  await browser.close()
  await stop()
}
