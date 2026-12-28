// Run after npm run build:release. This is deliberately separate from the 600-item test build.
import { strict as assert } from 'node:assert'
import { readFileSync, readdirSync } from 'node:fs'
import { chromium } from 'playwright'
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
assert.deepEqual(JSON.parse(read('dist/.vite/library.json')).libraryData, expected.libraryData)
assert.deepEqual(new Set(readdirSync('dist/media').map((name) => '/media/' + name)), expected.media)
assert.equal(read('dist/creditos.txt'), expected.credits)
const bundled = readdirSync('dist/assets')
  .filter((name) => name.endsWith('.js'))
  .map((name) => read('dist/assets/' + name))
  .join('\n')
for (const exercise of catalog) {
  if (!active.has(exercise.id)) assert.ok(!bundled.includes(exercise.name + '|'), exercise.id)
}
const publicOrigin = 'https://personalmax.example'
const { url, stop } = await launch(3974, { NODE_ENV: 'production', PUBLIC_ORIGIN: publicOrigin })
let browser
try {
  const api = client(url)
  await api('demo', {})
  const { data, revision, workspaceId } = await api('workspace')
  const block = data.students[0].weeks[0].blocks[0]
  const held = catalog.find((e) => !active.has(e.id))
  if (held) {
    block.rows = [newRow(held.id)]
    await api('workspace', { data, revision, workspaceId }, 400, 'PUT')
    assert.equal((await fetch(url + held.image)).status, 404)
  }
  block.rows = [newRow('f148')]
  const updated = await api('workspace', { data, revision, workspaceId }, 200, 'PUT')
  const link = await api('publication/publish', {
    block: block.id,
    student: data.students[0].id,
    revision: updated.revision,
    workspaceId,
    previous: 0,
  })
  const published = await api('t/' + link.token)
  const rope = expected.catalog.find((e) => e.id === 'f148')
  assert.equal(published.sheet.library[0].image, rope.image)
  assert.equal((await fetch(url + '/media/f148-2.webp')).status, 200)
  assert.equal((await fetch(url + '/media/f148-v1.mp4')).status, rope.video ? 200 : 404)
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
  await library.getByRole('button', { name: 'Com vídeo', exact: true }).click()
  assert.equal(await library.locator('.exercise').count(), videos)
  await library.getByRole('button', { name: 'Com vídeo', exact: true }).click()
  await library.locator('#librarySearch').fill('pular corda')
  await library.getByTitle('Ver Pular corda', { exact: true }).click()
  await page.locator(rope.video ? 'video.media' : 'img.media').waitFor()
  assert.ok(
    (await page.locator(rope.video ? 'video.media' : 'img.media').getAttribute('src')).endsWith(
      rope.video || rope.image,
    ),
  )
  console.log(
    'OK · produção com ' +
      expected.batches +
      ' lotes aprovados, ' +
      active.size +
      ' exercícios, ' +
      videos +
      ' vídeos, API, navegador e mídia histórica',
  )
} finally {
  await browser?.close()
  await stop()
}
