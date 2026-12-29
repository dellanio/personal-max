import assert from 'node:assert/strict'
import { test } from 'node:test'
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Inventory } from '../scripts/libraryAudit.ts'
import { catalog } from '../scripts/libraryCandidates.ts'
import { releaseSelection } from '../scripts/libraryRelease.ts'
import { pilotMedia } from '../scripts/pilotMedia.ts'

test('B03 vincula créditos, pares históricos e retratos aos arquivos efetivamente distribuídos', (t) => {
  const inventory: Inventory = JSON.parse(readFileSync('docs/biblioteca/revisoes.json', 'utf8'))
  for (const item of Object.values(inventory.changes)) {
    delete item.rights
    delete item.coach
  }
  delete inventory.suspended
  const pack = releaseSelection(catalog, inventory, readFileSync('public/creditos.txt', 'utf8'))
  mkdirSync('test-results', { recursive: true })
  const dir = mkdtempSync('test-results/media-')
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  mkdirSync(join(dir, '.vite'))
  mkdirSync(join(dir, 'media'))
  for (const file of pack.media) copyFileSync(join('public', file), join(dir, file))
  cpSync('public/people', join(dir, 'people'), { recursive: true })
  const manifest = join(dir, '.vite/library.json')
  const credits = join(dir, 'creditos.txt')
  writeFileSync(manifest, JSON.stringify({ batches: 0, libraryData: pack.libraryData }))
  writeFileSync(credits, pack.credits)
  const inspect = () => pilotMedia(dir, inventory)
  const list = inspect()
  assert.equal(list.exercises.length, 270)
  assert.equal(list.rights, 'blocked')
  assert.equal(list.exercises.filter((e) => e.rights === 'blocked').length, 146)
  assert.equal(list.exercises.filter((e) => e.rights === 'pending').length, 124)
  assert.ok(list.portraits.every((p) => p.rights === 'pending'))
  assert.doesNotMatch(JSON.stringify(list), /Unlicense/)
  assert.equal(list.exercises.filter((e) => e.historicalPair).length, 60)
  assert.equal(list.exercises.filter((e) => e.kind === 'video').length, 124)
  assert.equal(list.exercises.flatMap((e) => e.sources).length, 416)
  assert.equal(list.portraits.length, 17)
  assert.equal(new Set(list.portraits.map((r) => r.source)).size, 16)
  assert.deepEqual(list.exercises.find((x) => x.id === 'f148')?.files, inventory.base.f148.files)
  assert.doesNotMatch(JSON.stringify(list), /ttf073|pm001|PersonalMax-Original/)
  writeFileSync(manifest, JSON.stringify({ batches: 1, libraryData: pack.libraryData }))
  assert.throws(inspect, /seleção inicial/)
  writeFileSync(manifest, JSON.stringify({ batches: 0, libraryData: pack.libraryData }))
  writeFileSync(credits, pack.credits.replace(list.exercises.find((x) => x.id === 'f148')!.credit, ''))
  assert.throws(inspect, /créditos/)
  writeFileSync(credits, pack.credits)
  writeFileSync(join(dir, 'people/9.jpg'), 'divergente')
  assert.throws(inspect, /9\.jpg/)
  copyFileSync('public/people/9.jpg', join(dir, 'people/9.jpg'))
  writeFileSync(join(dir, 'media/f148-2.webp'), 'divergente')
  assert.throws(inspect, /f148-2\.webp/)
})
