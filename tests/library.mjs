import { waitForAsync } from './waitForAsync.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { catalog, categories } from '../src/catalog.ts'
import { launch } from './fixture.ts'

const { url, stop } = await launch(3933)
let browser
const errors = []
const step = catalog.find((e) => e.id === 'pm001')
const seated = catalog.find((e) => e.id === 'pm015')
const rope = catalog.find((e) => e.id === 'f148')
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
  await student.context().setOffline(false)

  await p.setViewportSize({ width: 1440, height: 920 })
  await click(p, 'Novo aluno')
  await p.getByLabel('Nome do aluno').fill('Revisão da biblioteca')
  await click(p, 'Cadastrar aluno')
  await modal.waitFor({ state: 'hidden' })
  const videos = library.getByRole('button', { name: 'Com vídeo' })
  if ((await videos.getAttribute('aria-pressed')) === 'true') await videos.click()
  await select('Categoria', 'Cardio')
  const search = library.locator('#librarySearch')
  await search.fill('subida alternada no banco')
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await library.getByTitle('Ver Subida alternada no banco', { exact: true }).click()
  const still = modal.locator('video.media')
  await still.waitFor()
  assert.equal(await still.getAttribute('aria-label'), 'Subida alternada no banco · Animação 3D')
  assert.ok(await still.evaluate((v) => v.paused && !v.autoplay && v.controls))
  await click(modal, 'Fechar')
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.route('**' + step.video, (route) => route.abort())
  await library.getByTitle('Ver Subida alternada no banco', { exact: true }).click()
  await modal.getByText(/Exibindo a ilustração 3D/).waitFor()
  await imageLoaded(p, step.image)
  await click(modal, 'Fechar')
  await p.unroute('**' + step.video)
  await search.press('Enter')
  await search.fill('marcha sentada')
  await library.getByTitle('Ver Marcha sentada com elevação de braços', { exact: true }).click()
  await click(modal, 'Posição 2')
  await imageLoaded(p, seated.secondImage)
  await click(modal, 'Adicionar ao treino')
  await p.getByText('Alterações salvas').waitFor()
  await click(p, 'Publicar treino')
  await click(modal, 'Confirmar publicação')
  const fresh = await p.locator('#shareUrl').inputValue()
  for (const width of [320, 390, 1440]) {
    const view = await browser.newPage({ viewport: { width, height: 840 }, locale: 'pt-BR' })
    view.setDefaultTimeout(10000)
    view.on('pageerror', (e) => errors.push(e.message))
    const requests = []
    view.on('request', (request) => requests.push(new URL(request.url()).pathname))
    if (width === 320) {
      // An unrelated, older link must lose withdrawn clips on activation too.
      await view.goto(url + '/mark.svg')
      await view.evaluate(async () => {
        const prior = await caches.open('pm-sheet-' + 'm'.repeat(32))
        await prior.put('/media/pm990-v1.mp4', new Response('retirado'))
        await prior.put('/motion/v1/ttf999.zip', new Response('retirado'))
        await prior.put('/assets/player-previous.js', new Response('3D antigo'))
        await prior.put('/media/f148.webp', new Response('original'))
      })
    }
    await view.goto(fresh)
    await view.locator('.go').waitFor()
    await waitForAsync(
      view,
      async ([image, video]) =>
        navigator.serviceWorker.controller &&
        !!(await caches.match(image)) &&
        !!(await caches.match(video)),
      10000,
      [seated.secondImage, step.video],
    )
    if (width === 320) {
      const previous = await view.evaluate(async () => {
        const prior = await caches.open('pm-sheet-' + 'm'.repeat(32))
        return (await prior.keys()).map((r) => new URL(r.url).pathname)
      })
      assert.deepEqual(previous, ['/media/f148.webp'])
    }
    const media = await view.evaluate(async () => {
      const c = await caches.open('pm-sheet-' + location.pathname.split('/').at(-1))
      return (await c.keys())
        .map((k) => new URL(k.url).pathname)
        .filter((k) => k.startsWith('/media/'))
        .sort()
    })
    assert.deepEqual(media, [step.video, step.image, seated.secondImage, seated.image])
    assert.ok(!requests.some((path) => /^\/(motion\/|assets\/(player|motion-core)-)/.test(path)))
    assert.ok(
      await view.evaluate(async () => {
        for (const key of await caches.keys()) {
          const c = await caches.open(key)
          if (
            (await c.keys()).some((r) =>
              /^\/(motion\/|assets\/(player|motion-core)-)/.test(new URL(r.url).pathname),
            )
          )
            return false
        }
        return true
      }),
    )
    await view.context().setOffline(true)
    await view.reload()
    const exercises = view.locator('.playerRow > button')
    await exercises.first().press('Enter')
    await playing(view)
    await exercises.last().press('Enter')
    await click(view, 'Posição 2')
    await imageLoaded(view, seated.secondImage)
    await click(view, 'Posição 1')
    await imageLoaded(view, seated.image)
    assert.ok(await view.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await view.context().setOffline(false)
    await exercises.first().press('Enter')
    await playing(view)
    assert.ok(!requests.includes(rope.video))
    await view.close()
  }
  assert.deepEqual(errors, [])
  console.log('OK · biblioteca, vídeos e pares de fotos na ficha offline')
} finally {
  await browser?.close()
  await stop()
}
