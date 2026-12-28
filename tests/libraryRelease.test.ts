import assert from 'node:assert/strict'
import { readFileSync, mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { test } from 'node:test'
import { catalog } from '../src/catalog.ts'
import { technique, alternatives } from '../src/technique.ts'
import type { Inventory } from '../scripts/libraryAudit.ts'
import { signature } from '../scripts/libraryAudit.ts'
import { releaseSelection } from '../scripts/libraryRelease.ts'

const inventory: Inventory = JSON.parse(readFileSync('docs/biblioteca/revisoes.json', 'utf8'))
const credits = readFileSync('public/creditos.txt', 'utf8')

function fixture(batches: number) {
  const copy = structuredClone(inventory)
  for (const change of Object.values(copy.changes)) {
    delete change.coach
    delete change.rights
    delete change.returned
    if (change.batch > batches) continue
    change.coach = { by: 'Equipe de teste', date: '2026-01-01', signature: change.signature }
    change.rights = { by: 'Equipe de teste 2', date: '2026-01-01', signature: change.signature }
  }
  return copy
}

test('Antes da revisão a produção preserva integralmente os 270 exercícios da 1.1', () => {
  const selection = releaseSelection(catalog, fixture(0), credits)
  assert.equal(selection.batches, 0)
  assert.equal(selection.catalog.length, 270)
  assert.equal(selection.catalog.filter((e) => e.video).length, 124)
  assert.equal(selection.media.size, 540)
  assert.doesNotMatch(selection.credits, /PersonalMax-Original|Expansão ·/)
  assert.ok(!selection.catalog.some((e) => e.illustrated || e.id.startsWith('pm')))
  assert.ok(!selection.media.has('/media/f148-v1.mp4'))
  for (const e of selection.catalog) {
    const base = inventory.base[e.id]
    assert.equal(signature(e, technique(e.id), base.credit, 'public'), base.signature, e.id)
    assert.ok(selection.credits.includes(base.credit))
    for (const path of Object.keys(base.files)) assert.ok(selection.media.has(path))
  }
})

test('Só libera lotes consecutivos inteiros e conserva as fotos de fichas antigas', () => {
  for (const n of [1, 2, 3]) {
    const snapshot = releaseSelection(catalog, fixture(n), credits)
    assert.equal(snapshot.batches, n)
    assert.equal(snapshot.catalog.length, 270 + n * 110)
    assert.equal(snapshot.catalog.filter((e) => e.video).length, 124 + n * 92)
    assert.equal(snapshot.media.size, 540 + 260 * n)
    assert.ok(snapshot.media.has('/media/f148-v1.mp4'))
    assert.ok(snapshot.media.has('/media/f148-2.webp'))
    assert.equal(snapshot.catalog.find((e) => e.id === 'f148')?.video, '/media/f148-v1.mp4')
    for (const [id, row] of Object.entries(inventory.changes)) {
      assert.equal(snapshot.credits.includes(row.credit), row.batch <= n, id)
      assert.equal(snapshot.media.has('/media/' + id + '-v1.webp'), row.batch <= n, id)
    }
    const data = JSON.stringify(snapshot.libraryData)
    const excluded = catalog.filter((e) => inventory.changes[e.id]?.batch > n && !inventory.base[e.id])
    for (const e of excluded) {
      assert.ok(!data.includes(e.id), e.id)
      assert.ok(!data.includes(technique(e.id)!.execution), e.id)
    }
    if (n === 3) assert.deepEqual(snapshot.catalog, catalog)
  }
})

test('A falta de um parecer, uma recusa ou uma versão antiga bloqueiam também os lotes seguintes', () => {
  const all = fixture(3)
  for (const id of ['f148', 'pm110', 'pm127', 'pm330']) {
    const before = all.changes[id].batch - 1
    const missing = structuredClone(all)
    delete missing.changes[id].coach
    assert.equal(releaseSelection(catalog, missing, credits).batches, before)
    const old = structuredClone(all)
    old.changes[id].rights!.signature = '7'.repeat(64)
    assert.equal(releaseSelection(catalog, old, credits).batches, before)
    const rejected = structuredClone(all)
    rejected.changes[id].returned = { coach: rejected.changes[id].coach }
    assert.equal(releaseSelection(catalog, rejected, credits).batches, before)
  }
  const incomplete = fixture(3)
  delete incomplete.changes.pm015
  assert.throws(() => releaseSelection(catalog, incomplete, credits), /incompleto/)
  assert.throws(
    () => releaseSelection(catalog, fixture(2), credits.replace(all.changes.pm001.credit, '')),
    /crédito/,
  )
})

test('Uma edição ainda em revisão não pode alterar os dados publicados do mesmo ID', () => {
  const draft = catalog.map((e) => (e.id === 'f148' ? { ...e, aliases: 'texto novo em revisão' } : e))
  assert.throws(() => releaseSelection(draft, fixture(0), credits), /f148/)
})

test('A API de produção exige o manifesto e lê só as instruções e alternativas de cada marco', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'pm-publish-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const dest = join(dir, 'dist', '.vite')
  mkdirSync(dest, { recursive: true })
  const code = `
  import {catalog} from ${JSON.stringify(import.meta.resolve('../src/catalog.ts'))}
  import {technique,alternatives} from ${JSON.stringify(import.meta.resolve('../src/technique.ts'))}
  console.log(JSON.stringify({catalog,options:catalog.map(e=>[technique(e.id).execution,alternatives(e,catalog).map(a=>a.id)])}))
  `
  const run = () =>
    spawnSync(process.execPath, ['--input-type=module', '-e', code], {
      cwd: dir,
      env: { ...process.env, NODE_ENV: 'production' },
      encoding: 'utf8',
    })
  const missing = run()
  assert.notEqual(missing.status, 0)
  assert.match(missing.stderr, /npm run build:release/)
  for (const n of [0, 1, 2, 3]) {
    const projection = releaseSelection(catalog, fixture(n), credits)
    writeFileSync(
      join(dest, 'library.json'),
      JSON.stringify({ batches: n, libraryData: projection.libraryData }),
    )
    const result = run()
    assert.equal(result.status, 0, result.stderr)
    const loaded = JSON.parse(result.stdout)
    assert.deepEqual(loaded.catalog, projection.catalog)
    // The original release used only family and a different primary implement.
    const options = projection.catalog.map((e) => {
      const cue = technique(e.id)!
      const items = n
        ? alternatives(e, projection.catalog)
        : projection.catalog.filter(
            (a) => a.equipment !== e.equipment && technique(a.id)?.family === cue.family,
          )
      return [cue.execution, items.map((a) => a.id)]
    })
    assert.equal(
      loaded.options.filter(([, ids]: [string, string[]]) => ids.length).length,
      [169, 187, 274, 347][n],
      'alternativas do marco ' + n,
    )
    assert.deepEqual(loaded.options, options)
  }
})

test('As ferramentas editoriais sempre leem os 600 candidatos, mesmo em ambiente de produção sem dist', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'pm-editorial-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const code = `
    import ${JSON.stringify(import.meta.resolve('../scripts/audit-library.mjs'))}
    import ${JSON.stringify(import.meta.resolve('../scripts/review-library.mjs'))}
    import { releaseSelection } from ${JSON.stringify(import.meta.resolve('../scripts/libraryRelease.ts'))}
    import { catalog, technique } from ${JSON.stringify(new URL('../scripts/libraryCandidates.ts', import.meta.url).href)}
    console.log(catalog.length, !!technique('pm330'), typeof releaseSelection, process.env.NODE_ENV)
  `
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', code], {
    cwd: dir,
    env: { ...process.env, NODE_ENV: 'production' },
    encoding: 'utf8',
  })
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stdout.trim(), '600 true function production')
})
