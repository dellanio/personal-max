import assert from 'node:assert/strict'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { catalog } from '../src/catalog.ts'
import { motionFiles } from '../src/motion/files.ts'
import { launch } from './fixture.ts'
import { waitForAsync } from './waitForAsync.mjs'

// Use an isolated deploy so the student can upgrade from a worker that ignores 3D files.
mkdirSync('test-results', { recursive: true })
const root = mkdtempSync(resolve('test-results/motion-upgrade-'))
const worker = join(root, 'dist', 'sw.js')
mkdirSync(join(root, 'dist'))
symlinkSync(resolve('public'), join(root, 'public'), 'junction')
for (const name of readdirSync('dist')) {
  if (name !== 'sw.js') symlinkSync(resolve('dist', name), join(root, 'dist', name))
}
writeFileSync(
  worker,
  `
  self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
  self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
  self.addEventListener('message',e=>{
    if(e.data?.assets)e.waitUntil(caches.open('worker-before-3d').then(c=>c.put('/before-3d',new Response('ready'))))
  })
`,
)
const { url, stop } = await launch(3966, {}, root)
const exercise = catalog.find((e) => e.id === 'ttf073')
const candidates = catalog.filter((e) => e.motion)
let browser
const errors = []
const button = (p, name) => p.getByRole('button', { name, exact: true })
const click = (p, name) => button(p, name).click()
const ready = (p) => p.locator('.motionStage[aria-busy="false"]').waitFor()
async function readable(page) {
  const ratios = await page
    .locator('.motionOpen,.motionOrbit button,.motionPlayback button,.motionControls label')
    .evaluateAll((nodes) => {
      function luminance(color) {
        const [r, g, b] = color
          .match(/[\d.]+/g)
          .map(Number)
          .map((v) => v / 255)
          .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      return nodes.map((node) => {
        let bg = node
        while (bg.parentElement && getComputedStyle(bg).backgroundColor === 'rgba(0, 0, 0, 0)')
          bg = bg.parentElement
        const a = luminance(getComputedStyle(node).color) + 0.05
        const b = luminance(getComputedStyle(bg).backgroundColor) + 0.05
        return [
          node.getAttribute('aria-label') || node.textContent.slice(0, 12),
          Math.max(a, b) / Math.min(a, b),
        ]
      })
    })
  assert.ok(ratios.length > 0)
  for (const [name, ratio] of ratios) assert.ok(ratio >= 4.5, name + ' com contraste de ' + ratio)
}
const fit = async (p) =>
  assert.ok(
    await p.evaluate(() =>
      Array.from(document.querySelectorAll('dialog, .motion, .kinds, html')).every(
        (e) => e.scrollWidth <= e.clientWidth + 1,
      ),
    ),
  )
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  const p = await browser.newPage({
    viewport: { width: 1440, height: 920 },
    locale: 'pt-BR',
    serviceWorkers: 'block',
  })
  p.setDefaultTimeout(12000)
  const paths = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => paths.push(new URL(r.url()).pathname))
  await p.goto(url)
  const panel = p.locator('.library'),
    modal = p.getByRole('dialog')
  await panel.locator('#librarySearch').waitFor()
  await button(panel, '3D interativo').waitFor({ timeout: 4000 })
  await click(panel, '3D interativo')
  assert.equal(await panel.locator('.exercise').count(), candidates.length)
  const fullLabel = async () =>
    assert.ok(
      await panel.locator('.kinds .select span').evaluate((e) => e.scrollWidth <= e.clientWidth),
      'Categoria truncada',
    )
  await p.setViewportSize({ width: 1280, height: 840 })
  await fullLabel()
  await p.setViewportSize({ width: 1440, height: 920 })
  await panel.locator('#librarySearch').fill(' TTF073 ')
  assert.equal(await panel.locator('.exercise').count(), 1, 'busca pelo ID da revisão')
  await panel.locator('#librarySearch').fill('')
  await click(panel, 'Com vídeo')
  assert.equal(await button(panel, '3D interativo').getAttribute('aria-pressed'), 'false')
  assert.equal(await panel.locator('.exercise').count(), catalog.filter((e) => e.video).length)
  await click(panel, '3D interativo')
  assert.equal(await button(panel, 'Com vídeo').getAttribute('aria-pressed'), 'false')
  await panel.locator('#librarySearch').fill('Machine 45 Degree Single Leg Press')
  const target = panel.getByTitle('Ver ' + exercise.name, { exact: true })
  await target.click()
  await modal.getByText(exercise.id + ' · Em revisão', { exact: true }).waitFor()
  await click(modal, 'Posição 2')
  assert.equal(await modal.locator('img.media').getAttribute('src'), exercise.secondImage)
  assert.ok(!paths.some((path) => path.endsWith('.zip') || /^\/assets\/(player|motion-core)-/.test(path)))
  await readable(modal)
  await click(modal, 'Abrir 3D')
  await button(modal, 'Pausar').waitFor()
  await click(modal, 'Pausar')
  await readable(modal)
  const timeline = modal.getByRole('slider', { name: 'Quadro da animação' })
  assert.ok(Number(await timeline.getAttribute('max')) > 20)
  await timeline.fill('13')
  assert.equal(await timeline.inputValue(), '13')
  await modal.getByRole('combobox', { name: 'Velocidade', exact: true }).selectOption('0.5')
  await click(modal, 'Girar à direita')
  await click(modal, 'Vista inicial')
  await modal.getByRole('combobox', { name: 'Modelo', exact: true }).selectOption('male')
  await modal.getByRole('combobox', { name: 'Músculos', exact: true }).selectOption({ index: 1 })
  await modal.getByRole('combobox', { name: 'Comparar execução', exact: true }).selectOption({ index: 1 })
  await modal.getByText('Erro simulado', { exact: true }).waitFor()
  await p.screenshot({ path: 'test-results/3d-comparacao.png', animations: 'disabled' })
  await click(modal, 'Ver execução correta')
  assert.equal(await modal.getByText('Erro simulado', { exact: true }).count(), 0)
  assert.equal(await timeline.inputValue(), '13')
  assert.equal(paths.filter((path) => path.endsWith('/ttf073.zip')).length, 1)
  await fit(p)
  await click(modal, 'Ver posições')
  await modal.locator('img.media').waitFor()
  await click(modal, 'Fechar')
  await panel.locator('#librarySearch').fill('ttf426')
  await panel.locator('.exerciseInfo').click()
  await click(modal, 'Abrir 3D')
  await ready(modal)
  const muscleNames = await modal
    .getByRole('combobox', { name: 'Músculos' })
    .locator('option')
    .allTextContents()
  assert.equal(muscleNames.filter((x) => x === 'Bíceps').length, 1)
  await click(modal, 'Fechar')
  await panel.locator('#librarySearch').fill('ttf073')
  await p.route('**/ttf073.zip', (r) => r.abort())
  await target.click()
  await click(modal, 'Abrir 3D')
  await modal.getByText(/3D indisponível/).waitFor()
  await click(modal, 'Posição 2')
  await p.unroute('**/ttf073.zip')
  await click(modal, 'Tentar novamente')
  await button(modal, 'Pausar').waitFor()
  await click(modal, 'Fechar')
  await click(p, 'Novo aluno')
  await p.getByLabel('Nome do aluno').fill('Teste de modelos')
  await click(p, 'Cadastrar aluno')
  await modal.waitFor({ state: 'hidden' })
  await panel.locator('#librarySearch').fill('leg press 45 unilateral')
  await target.click()
  await click(modal, 'Adicionar ao treino')
  await p.getByText('Alterações salvas').waitFor()
  await click(p, 'Publicar treino')
  await click(modal, 'Confirmar publicação')
  const link = await p.locator('#shareUrl').inputValue()
  await click(modal, 'Fechar')
  for (const width of [320, 390]) {
    await p.setViewportSize({ width, height: 844 })
    if (!(await panel.isVisible())) await click(p, 'Biblioteca')
    await fit(p)
    await fullLabel()
    await panel.locator('#librarySearch').fill('leg press 45 unilateral')
    await panel.getByTitle('Ver ' + exercise.name, { exact: true }).click()
    await click(modal, 'Abrir 3D')
    await button(modal, 'Pausar').waitFor()
    await fit(p)
    await click(modal, 'Fechar')
  }
  const student = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    locale: 'pt-BR',
    reducedMotion: 'reduce',
  })
  student.setDefaultTimeout(14000)
  student.on('pageerror', (e) => errors.push(e.message))
  await student.goto(url + '/mark.svg')
  await student.evaluate(async () => {
    const old = await caches.open('pm-sheet-' + 'x'.repeat(32))
    await old.put('/motion/v1/ttf073.webp', await fetch('/motion/v1/ttf073.webp'))
    await old.put('/assets/player-outdated.js', new Response('conteúdo anterior'))
  })
  await student.goto(link)
  await student.locator('.go').waitFor()
  await waitForAsync(student, async () => !!(await caches.match('/before-3d')))
  writeFileSync(worker, readFileSync('dist/sw.js'))
  await student.evaluate(async () => {
    await (await navigator.serviceWorker.ready).update()
  })
  const files = [...motionFiles(exercise), exercise.image, exercise.secondImage]
  await waitForAsync(
    student,
    async (names) => {
      // The new controller can accept a message before its activation has migrated older sheets.
      if (navigator.serviceWorker.controller?.state !== 'activated') return false
      const own = await caches.open('pm-sheet-' + location.pathname.split('/').at(-1))
      const all = await Promise.all(names.map((f) => own.match(f)))
      const scripts = (await own.keys()).map((request) => new URL(request.url).pathname)
      if (
        !scripts.some((path) => path.startsWith('/assets/player-')) ||
        !scripts.some((path) => path.startsWith('/assets/motion-core-'))
      )
        return false
      return all.every(Boolean)
    },
    20000,
    files,
  )
  assert.ok(await student.evaluate(async () => !(await caches.match('/motion/v1/ttf003.zip'))))
  const updated = await student.evaluate(async () => {
    const old = await caches.open('pm-sheet-' + 'x'.repeat(32))
    return (await old.keys()).map((k) => new URL(k.url).pathname)
  })
  assert.ok(!updated.includes('/assets/player-outdated.js'))
  assert.ok(updated.some((file) => file.startsWith('/assets/player-')))
  assert.ok(updated.some((file) => file.startsWith('/assets/motion-core-')))
  await student.context().setOffline(true)
  await student.reload()
  await student.locator('.playerRow > button').first().click()
  await readable(student)
  await click(student, 'Abrir 3D')
  await button(student, 'Reproduzir').waitFor()
  await click(student, 'Reproduzir')
  await student.waitForFunction(
    () => Number(document.querySelector('.motion input[type=range]')?.value) > 3,
  )
  await click(student, 'Pausar')
  await student.getByRole('combobox', { name: 'Modelo', exact: true }).selectOption('male')
  await ready(student)
  await button(student, 'Reproduzir').waitFor()
  await readable(student)
  await student.getByRole('slider', { name: 'Quadro da animação' }).fill('34')
  await fit(student)
  await student.locator('.motion').scrollIntoViewIfNeeded()
  await student.screenshot({ path: 'test-results/3d-aluno.png', animations: 'disabled' })
  await click(student, 'Ver posições')
  await click(student, 'Posição 2')
  await student.waitForFunction(() => document.querySelector('.motion img')?.naturalWidth > 0)
  await student.locator('.go').click()
  await click(student, 'Abrir 3D')
  await button(student, 'Reproduzir').waitFor()
  await fit(student)
  // Simulate a browser whose canvas supports images but not WebGL.
  await p.evaluate(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.includes('webgl') ? null : original.call(this, type, ...args)
    }
  })
  await target.click()
  await click(modal, 'Abrir 3D')
  await modal.getByText(/3D indisponível/).waitFor()
  await click(modal, 'Posição 2')
  await p.waitForFunction(() => document.querySelector('.motion img')?.naturalWidth > 0)
  assert.deepEqual(errors, [])
  console.log(
    'OK · filtro, comparação, falha e recuperação, ficha em 3D offline, dois modelos e redução de movimento',
  )
} finally {
  await browser?.close()
  await stop()
  rmSync(root, { recursive: true, force: true })
}
