import { waitForAsync } from './waitForAsync.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { catalog, categories } from '../src/catalog.ts'
import { launch } from './fixture.ts'

const { url, stop } = await launch(3933)
let browser
const errors = []
const click = (root, name) => root.getByRole('button', { name, exact: true }).click()
const playing = async (page) =>
  page.waitForFunction(() => {
    const v = document.querySelector('video.media')
    return v?.muted && v.loop && v.playsInline && !v.paused && v.currentTime > 0 && v.videoWidth > 0
  })
const imageLoaded = (page, src) =>
  page.waitForFunction((path) => {
    const img = document.querySelector('img.media')
    return img?.naturalWidth > 0 && img.src.endsWith(path)
  }, src)
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
  const p = await browser.newPage({
    viewport: { width: 1440, height: 920 },
    locale: 'pt-BR',
    serviceWorkers: 'block',
  })
  p.setDefaultTimeout(8000)
  p.on('pageerror', (e) => errors.push(e.message))
  // Simulate a partial download on the trainer screen only.
  await p.route('**/media/f62-2.webp', (route) => route.abort())
  await p.route('**/media/f61.webp', (route) => route.abort())
  await p.goto(url)
  const library = p.locator('.library')
  const modal = p.getByRole('dialog')
  const select = (name, value) => library.getByLabel(name, { exact: true }).selectOption(value)
  const count = async (n) => {
    assert.equal(await library.locator('.count').innerText(), String(n))
    assert.equal(await library.locator('.exercise').count(), n)
  }
  await library.locator('#librarySearch').waitFor()
  await count(catalog.length)
  for (const kind of categories) {
    await select('Categoria', kind)
    await count(catalog.filter((e) => e.kind === kind).length)
  }
  await select('Categoria', '')
  await library.locator('#librarySearch').fill('Inseto morto')
  const demo = library.getByTitle('Ver Inseto morto', { exact: true })
  await demo.locator('img[src="/media/f62.webp"]').waitFor()
  await demo.click()
  await click(modal, 'Foto 2')
  await modal.getByText(/Segunda foto indisponível/).waitFor()
  await imageLoaded(p, '/media/f62.webp')
  await click(modal, 'Fechar')
  await library.locator('#librarySearch').fill('Toque alternado nos calcanhares')
  await library.getByTitle('Ver Toque alternado nos calcanhares', { exact: true }).click()
  await modal.getByText(/Primeira foto indisponível/).waitFor()
  await imageLoaded(p, '/media/f61-2.webp')
  await click(modal, 'Fechar')
  await library.locator('#librarySearch').fill('')
  await click(library, 'Novo')
  assert.deepEqual(await modal.locator('select[name="kind"] option').allTextContents(), categories)
  await modal.locator('input[name="name"]').fill('Meu salto')
  await modal.locator('select[name="kind"]').selectOption('Pliometria')
  await click(modal, 'Criar exercício')
  await modal.waitFor({ state: 'hidden' })
  await click(library, 'Meus')
  await select('Categoria', 'Pliometria')
  await count(1)
  await click(library, 'Com vídeo')
  await count(0)
  await click(library, 'Limpar filtros')
  await click(p, 'Novo aluno')
  await p.getByLabel('Nome do aluno').fill('Lia Ramos')
  await click(p, 'Cadastrar aluno')
  await modal.waitFor({ state: 'hidden' })
  await click(library, 'Com vídeo')
  await count(catalog.filter((e) => e.video).length)
  await select('Equipamento', 'Kettlebell')
  await select('Categoria', 'Funcional')
  await count(
    catalog.filter((e) => e.video && e.equipment === 'Kettlebell' && e.kind === 'Funcional').length,
  )
  await p.evaluate(() => document.fonts.ready)
  await library.screenshot({ path: 'test-results/biblioteca.png', animations: 'disabled' })
  await library.getByTitle('Ver Swing com kettlebell', { exact: true }).click()
  await playing(p)
  await click(modal, 'Adicionar ao treino')
  await click(library, 'Com vídeo')
  await select('Equipamento', 'Elástico')
  await select('Categoria', 'Força')
  await library.locator('#librarySearch').fill('lateral com elastico')
  await library.getByTitle('Ver Elevação lateral com elástico', { exact: true }).click()
  await imageLoaded(p, '/media/f92.webp')
  await click(modal, 'Foto 2')
  await imageLoaded(p, '/media/f92-2.webp')
  await click(modal, 'Adicionar ao treino')
  await p.locator('.editTitle').click()
  await p.getByLabel('Nome do treino').fill('Força e movimento')
  await p.keyboard.press('Enter')
  await p.getByText('Alterações salvas').waitFor()
  await click(p, 'Publicar treino')
  await click(modal, 'Confirmar publicação')
  const link = await p.locator('#shareUrl').inputValue()
  await click(modal, 'Fechar')
  await p.setViewportSize({ width: 375, height: 812 })
  await click(p, 'Biblioteca')
  await library.locator('#librarySearch').fill('')
  await select('Equipamento', '')
  await select('Categoria', 'Cardio')
  await click(library, 'Com vídeo')
  await count(catalog.filter((e) => e.kind === 'Cardio' && e.video).length)
  await click(library, 'Adicionar Polichinelo')
  assert.equal(await p.locator('.row .reps input').last().inputValue(), '45 s')

  const student = await browser.newPage({
    viewport: { width: 390, height: 844 },
    locale: 'pt-BR',
    isMobile: true,
    hasTouch: true,
  })
  student.setDefaultTimeout(10000)
  student.on('pageerror', (e) => errors.push(e.message))
  await student.goto(link)
  await student.locator('.go').waitFor()
  await waitForAsync(
    student,
    async () =>
      navigator.serviceWorker.controller &&
      (await caches.match('/media/w63765020.mp4')) &&
      (await caches.match('/media/w63765020.webp')) &&
      (await caches.match('/media/f92.webp')) &&
      !!(await caches.match('/media/f92-2.webp')),
  )
  const cached = await student.evaluate(async () => {
    const cache = await caches.open('pm-sheet-' + location.pathname.split('/').at(-1))
    return (await cache.keys())
      .map((req) => new URL(req.url).pathname)
      .filter((path) => path.startsWith('/media/'))
      .sort()
  })
  assert.deepEqual(cached, [
    '/media/f92-2.webp',
    '/media/f92.webp',
    '/media/w63765020.mp4',
    '/media/w63765020.webp',
  ])
  await student.context().setOffline(true)
  await student.reload()
  const rows = student.locator('.playerRow > button')
  await rows.first().click()
  await playing(student)
  await rows.last().click()
  await click(student, 'Foto 2')
  await imageLoaded(student, '/media/f92-2.webp')
  await student.locator('.playerMore').scrollIntoViewIfNeeded()
  await student.screenshot({ path: 'test-results/fotos-aluno.png', animations: 'disabled' })
  await click(student, 'Foto 1')
  await imageLoaded(student, '/media/f92.webp')
  await student.locator('.go').click()
  await playing(student)
  assert.deepEqual(errors, [])
  console.log('OK · biblioteca, vídeos e pares de fotos na ficha offline')
} finally {
  await browser?.close()
  await stop()
}
