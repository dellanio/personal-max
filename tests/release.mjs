// Run after npm run build:release. Keep both candidate collections out of production.
import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { quantity } from '../tools/review/decisions.ts'
import { catalog } from '../scripts/libraryCandidates.ts'
import { releaseSelection } from '../scripts/libraryRelease.ts'
import { newRow } from '../src/model.ts'
import { client, launch } from './fixture.ts'

const read = (name) => readFileSync(name, 'utf8')
const expected = releaseSelection(
  catalog,
  JSON.parse(read('docs/biblioteca/revisoes.json')),
  read('public/creditos.txt'),
)
const videos = expected.catalog.filter((e) => e.video).length
const active = new Set(expected.catalog.map((e) => e.id))
const suspended = new Set(expected.libraryData.suspended ?? [])
const unapproved = (e) => !active.has(e.id) && !suspended.has(e.id)
const probe = expected.catalog.find((e) => e.id === 'f148') ?? expected.catalog.find((e) => e.id === '615')
assert.ok(probe)
assert.deepEqual(JSON.parse(read('dist/.vite/library.json')).libraryData, expected.libraryData)
assert.deepEqual(new Set(readdirSync('dist/media').map((name) => '/media/' + name)), expected.media)
assert.equal(read('dist/creditos.txt'), expected.credits)
assert.ok(!readdirSync('dist').includes('motion'))
assert.ok(!Object.hasOwn(JSON.parse(read('dist/.vite/manifest.json')), 'src/motion/player/index.ts'))
assert.ok(!readdirSync('dist/assets').some((name) => /^(player|motion-core)-/.test(name)))
for (const file of ['dist/creditos.txt', 'dist/sw.js', 'dist/.vite/library.json', 'dist/offline.json'])
  assert.doesNotMatch(read(file), /ttf\d{3}\b|TalkToFit|\/motion\/v1\//i, file)
const bundled = readdirSync('dist/assets')
  .filter((name) => name.endsWith('.js'))
  .map((name) => read('dist/assets/' + name))
  .join('\n')
assert.doesNotMatch(
  bundled,
  /ttf\d{3}\||Machine 45 Degree Single Leg Press|WebGLRenderer|\/motion\/v1|TalkToFit/,
)
for (const exercise of catalog) {
  if (unapproved(exercise)) assert.ok(!bundled.includes(exercise.name + '|'), exercise.id)
}
const publicOrigin = 'https://personalmax.example'
// A saved internal link could expose a complete candidate even with an approved client bundle.
const internal = await launch(3976)
try {
  const api = client(internal.url)
  await api('demo', {})
  const { data, revision, workspaceId } = await api('workspace')
  const block = data.students[0].weeks[0].blocks[0]
  block.rows = [newRow('ttf073')]
  const saved = await api('workspace', { data, revision, workspaceId }, 200, 'PUT')
  const link = await api('publication/publish', {
    block: block.id,
    student: data.students[0].id,
    revision: saved.revision,
    workspaceId,
    previous: 0,
  })
  const before = (await api('t/' + link.token)).sheet
  assert.ok(before.library[0].motion?.length)
  const startup = spawnSync(process.execPath, ['server/app.ts'], {
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PUBLIC_ORIGIN: publicOrigin,
      DATA_DIR: resolve(internal.folder),
      ASSESSMENT_KEY_FILE: resolve(internal.folder, 'assessments.key'),
      PORT: '0',
    },
    encoding: 'utf8',
    timeout: 8000,
  })
  assert.ifError(startup.error)
  assert.notEqual(startup.status, 0)
  assert.match(startup.stderr, /DATA_DIR de produção separado/)
  assert.deepEqual((await api('t/' + link.token)).sheet, before)
} finally {
  await internal.stop()
}
const { url, stop } = await launch(3974, { NODE_ENV: 'production', PUBLIC_ORIGIN: publicOrigin })
let browser
try {
  const api = client(url)
  await api('demo', {})
  const { data, revision, workspaceId } = await api('workspace')
  const block = data.students[0].weeks[0].blocks[0]
  block.rows = [newRow('ttf073')]
  await api('workspace', { data, revision, workspaceId }, 400, 'PUT')
  for (const path of ['ttf073.zip', 'ttf073.webp', 'ttf073-2.webp', 'body-grip-female.zip', 'female.jpg'])
    assert.equal((await fetch(url + '/motion/v1/' + path)).status, 404, path)
  const held = catalog.find(unapproved)
  if (held) {
    block.rows = [newRow(held.id)]
    await api('workspace', { data, revision, workspaceId }, 400, 'PUT')
    assert.equal((await fetch(url + held.image)).status, 404)
  }
  for (const e of catalog.filter((e) => suspended.has(e.id))) {
    assert.equal((await fetch(url + e.image)).status, 404)
    assert.equal((await fetch(url + (e.video || e.secondImage))).status, 404)
  }
  block.rows = [newRow(probe.id)]
  const updated = await api('workspace', { data, revision, workspaceId }, 200, 'PUT')
  const link = await api('publication/publish', {
    block: block.id,
    student: data.students[0].id,
    revision: updated.revision,
    workspaceId,
    previous: 0,
  })
  const published = await api('t/' + link.token)
  assert.equal(published.sheet.library[0].image, probe.image)
  assert.equal((await fetch(url + '/media/f148-2.webp')).status, 200)
  assert.equal(
    (await fetch(url + '/media/f148-v1.mp4')).status,
    expected.media.has('/media/f148-v1.mp4') ? 200 : 404,
  )
  assert.equal((await fetch(url + '/.vite/library.json')).status, 404)
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
  const page = await browser.newPage({
    viewport: { width: 1440, height: 920 },
    locale: 'pt-BR',
    serviceWorkers: 'block',
  })
  page.setDefaultTimeout(9000)
  // Establish a demo session with the required HTTPS origin before loading
  // the browser interface through the local test transport.
  const demo = await page.request.post(url + '/api/demo', {
    data: {},
    headers: { 'X-Personal-Max': '1', Origin: publicOrigin },
  })
  assert.equal(demo.status(), 200)
  await page.goto(url)
  const library = page.locator('.library')
  await library.locator('#librarySearch').waitFor()
  assert.equal(await library.locator('.exercise').count(), expected.catalog.length)
  assert.equal(await library.getByRole('button', { name: '3D interativo' }).count(), 0)
  await library.getByRole('button', { name: 'Com vídeo', exact: true }).click()
  assert.equal(await library.locator('.exercise').count(), videos)
  await library.getByRole('button', { name: 'Com vídeo', exact: true }).click()
  await library.locator('#librarySearch').fill(probe.name)
  await library.getByTitle('Ver ' + probe.name, { exact: true }).click()
  await page.locator(probe.video ? 'video.media' : 'img.media').waitFor()
  assert.ok(
    (await page.locator(probe.video ? 'video.media' : 'img.media').getAttribute('src')).endsWith(
      probe.video || probe.image,
    ),
  )
  console.log(
    'OK · produção com ' +
      quantity(expected.batches, 'lote aprovado', 'lotes aprovados') +
      ', ' +
      active.size +
      ' exercícios, ' +
      videos +
      ' vídeos, API, navegador e mídia histórica',
  )
} finally {
  await browser?.close()
  await stop()
}
