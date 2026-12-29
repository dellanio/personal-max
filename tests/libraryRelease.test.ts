import assert from 'node:assert/strict'
import { readFileSync, mkdirSync, mkdtempSync, writeFileSync, rmSync, linkSync, existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { id, newRow, today, type Exercise } from '../src/model.ts'
import { launch, client } from './fixture.ts'
import { tmpdir } from 'node:os'
import { test } from 'node:test'
import { catalog } from '../scripts/libraryCandidates.ts'
import { technique, alternatives } from '../src/technique.ts'
import type { Inventory } from '../scripts/libraryAudit.ts'
import { publishedCredit, signature } from '../scripts/libraryAudit.ts'
import { releaseSelection } from '../scripts/libraryRelease.ts'

const inventory: Inventory = JSON.parse(readFileSync('docs/biblioteca/revisoes.json', 'utf8'))
const credits = readFileSync('public/creditos.txt', 'utf8')
const asset = (id: string) => catalog.find((entry) => entry.id === id)!

function fixture(batches: number) {
  const copy = structuredClone(inventory)
  delete copy.suspended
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

test('B03 não transfere a licença do JSON para as fotos nem reescreve a evidência de 1.1', () => {
  assert.ok(inventory.base.f148.credit.includes('Free Exercise DB (Unlicense)'))
  for (const batches of [0, 1, 3]) {
    const released = releaseSelection(catalog, fixture(batches), credits)
    assert.doesNotMatch(released.credits, /Free Exercise DB [(]Unlicense[)]|Free Exercise DB, Unlicense/)
    assert.equal(released.credits.match(/Free Exercise DB \(direitos das fotos pendentes\)/g)?.length, 146)
    assert.match(released.credits, /free-exercise-db\/issues\/13/)
  }
})

test('B03 exige o crédito na seção efetivamente publicada e rejeita a licença antiga em duplicidade', () => {
  const old = inventory.base.f148.credit
  const current = publishedCredit(old)
  const moved = credits.replace(current, '') + '\n' + current
  assert.throws(() => releaseSelection(catalog, fixture(0), moved), /f148: crédito de origem ausente/)
  assert.throws(() => releaseSelection(catalog, fixture(0), credits + '\n' + old), /licença do JSON/)
})

test('Antes da revisão a produção preserva integralmente os 270 exercícios da 1.1', () => {
  const selection = releaseSelection(catalog, fixture(0), credits)
  assert.equal(selection.batches, 0)
  assert.equal(selection.catalog.length, 270)
  assert.equal(selection.catalog.filter((e) => e.video).length, 124)
  assert.equal(selection.media.size, 540)
  assert.doesNotMatch(selection.credits, /PersonalMax-Original|Expansão ·/)
  assert.ok(!selection.catalog.some((e) => e.illustrated || e.id.startsWith('pm')))
  assert.ok(!selection.media.has(asset('f148').video))
  for (const e of selection.catalog) {
    const base = inventory.base[e.id]
    assert.equal(signature(e, technique(e.id), base.credit, 'public'), base.signature, e.id)
    assert.ok(selection.credits.includes(publishedCredit(base.credit)))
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
    assert.ok(snapshot.media.has(asset('f148').video))
    assert.ok(snapshot.media.has('/media/f148-2.webp'))
    assert.equal(snapshot.catalog.find((e) => e.id === 'f148')?.video, asset('f148').video)
    for (const [id, row] of Object.entries(inventory.changes)) {
      assert.equal(snapshot.credits.includes(row.credit), row.batch <= n, id)
      assert.equal(snapshot.media.has(asset(id).image), row.batch <= n, id)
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

test('Na suspensão explícita de uma demonstração, os demais itens e os IDs continuam disponíveis', async () => {
  const { readCatalog } = await import('../src/libraryModel.ts')
  const held = { ...fixture(2), suspended: ['pm001', 'f148'] }
  const release = releaseSelection(catalog, held, credits)
  assert.equal(release.batches, 2)
  assert.equal(release.catalog.length, 488)
  assert.ok(!release.catalog.some((e) => held.suspended.includes(e.id)))
  assert.ok(release.media.has(asset('pm111').video))
  for (const id of held.suspended) {
    assert.ok(!release.media.has(asset(id).video))
    assert.ok(!release.media.has(asset(id).image))
    assert.ok(!release.credits.includes(held.changes[id].credit))
  }
  const { archived, catalog: active } = readCatalog(release.libraryData)
  assert.deepEqual(active, release.catalog)
  assert.equal(archived.length, 2)
  assert.equal(archived.find((e) => e.id === 'pm001')?.image, '')
  assert.equal(archived.find((e) => e.id === 'f148')?.secondImage, '/media/f148-2.webp')
  assert.ok(release.media.has('/media/f148-2.webp'))
  assert.throws(() => releaseSelection(catalog, { ...held, suspended: ['pm330'] }, credits), /suspens/i)
  assert.throws(
    () => releaseSelection(catalog, { ...held, suspended: ['pm001', 'pm001'] }, credits),
    /suspens/i,
  )
  delete held.changes.pm001.coach
  assert.throws(() => releaseSelection(catalog, held, credits), /suspens/i)
})

test('Um vídeo corrigido pode usar outra URL sem reutilizar a versão original', async () => {
  const { readCatalog } = await import('../src/libraryModel.ts')
  const first = releaseSelection(catalog, fixture(1), credits)
  const revised = (version: string) =>
    readCatalog({
      ...first.libraryData,
      source: first.libraryData.source.replace(/^(pm001\|.+\|video)(?:\|v\d+)?$/m, '$1|' + version),
    }).catalog.find((e) => e.id === 'pm001')!
  const e = revised('v2')
  assert.equal(e.video, '/media/pm001-v2.mp4')
  assert.equal(e.image, '/media/pm001-v2.webp')
  assert.throws(() => revised('v0'))
  assert.throws(() => revised('../v2'))
})

test('O servidor não regride a um lote menor nem aceita conteúdo novo em URL já usada', async (t) => {
  const { DatabaseSync } = await import('node:sqlite')
  const { protectLibrary } = await import('../server/libraryHistory.ts')
  const { readCatalog } = await import('../src/libraryModel.ts')
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  const step = (n: number) => releaseSelection(catalog, fixture(n), credits).catalog
  const current = step(2)
  protectLibrary(db, step(0), 'public')
  protectLibrary(db, step(1), 'public')
  protectLibrary(db, current, 'public')
  const broken = fixture(2)
  delete broken.changes.f148.coach
  const lower = releaseSelection(catalog, broken, credits)
  assert.throws(() => protectLibrary(db, lower.catalog, 'public'), /regressão/)
  const { catalog: active, archived } = readCatalog(
    releaseSelection(catalog, { ...fixture(2), suspended: ['pm001', 'f148'] }, credits).libraryData,
  )
  protectLibrary(db, [...active, ...archived], 'public')
  assert.throws(() => protectLibrary(db, step(1), 'public'), /regressão/)
  const dir = mkdtempSync(join(tmpdir(), 'pm-history-'))
  t.after(() => rmSync(dir, { force: true, recursive: true }))
  const probe = new DatabaseSync(':memory:')
  t.after(() => probe.close())
  const e = { ...asset('pm001'), image: '/media/pm001-v1.webp', video: '/media/pm001-v1.mp4' }
  const input = mkdtempSync(join(tmpdir(), 'pm-original-'))
  t.after(() => rmSync(input, { force: true, recursive: true }))
  mkdirSync(join(input, 'media'))
  writeFileSync(join(input, e.image), Buffer.from('primeira imagem'))
  writeFileSync(join(input, e.video), Buffer.from('primeiro vídeo'))
  protectLibrary(probe, [e], input)
  mkdirSync(join(dir, 'media'))
  writeFileSync(join(dir, e.image), Buffer.from('imagem alterada'))
  writeFileSync(join(dir, e.video), Buffer.from('vídeo alterado'))
  assert.throws(() => protectLibrary(probe, [e], dir), /versão/)
  protectLibrary(probe, [e], input)
  const v2 = { ...e, image: '/media/pm001-v2.webp', video: '/media/pm001-v2.mp4' }
  writeFileSync(join(dir, v2.image), Buffer.from('segunda imagem'))
  writeFileSync(join(dir, v2.video), Buffer.from('segundo vídeo'))
  protectLibrary(probe, [v2], dir)
  assert.throws(() => protectLibrary(probe, [e], input), /regressão/)
})

test('A reconexão substitui só a mídia retirada e preserva as fotos da 1.1 e a execução em curso', async () => {
  const { mediaChanges, applyMediaChanges } = await import('../src/libraryChanges.ts')
  const { readCatalog } = await import('../src/libraryModel.ts')
  const published = releaseSelection(catalog, fixture(2), credits)
  const held = { ...fixture(2), suspended: ['pm001', 'f148'] }
  const current = readCatalog(releaseSelection(catalog, held, credits).libraryData)
  const pm111 = published.catalog.find((e) => e.id === 'pm111')!
  const updates = mediaChanges([
    ...current.archived,
    { ...pm111, image: '/media/pm111-v2.webp', video: '/media/pm111-v2.mp4' },
  ])
  const before = published.catalog.filter((e) => ['f148', 'pm001', 'pm111', 'f16'].includes(e.id))
  const original = releaseSelection(catalog, fixture(0), credits).catalog.find((e) => e.id === 'f148')!
  const previous = structuredClone(before)
  const refresh = applyMediaChanges(before, updates)
  assert.equal(refresh.find((e) => e.id === 'pm001')?.video, '')
  assert.equal(refresh.find((e) => e.id === 'pm001')?.image, '')
  assert.equal(refresh.find((e) => e.id === 'f148')?.secondImage, '/media/f148-2.webp')
  assert.ok(!refresh.find((e) => e.id === 'f148')?.illustrated)
  assert.equal(refresh.find((e) => e.id === 'pm111')?.video, '/media/pm111-v2.mp4')
  assert.equal(refresh.find((e) => e.id === 'f16')?.video, asset('f16').video)
  assert.deepEqual(applyMediaChanges([original], updates), [original])
  assert.deepEqual(before, previous)
})

test('O mesmo link e os treinos registrados atravessam a atualização da 1.1, suspensão e substituição', async (t) => {
  mkdirSync('test-results', { recursive: true })
  const root = mkdtempSync(resolve('test-results/release-history-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const deploy = (n: number, suspended: string[] = [], replace = false) => {
    const release = releaseSelection(catalog, { ...fixture(n), suspended }, credits)
    const dist = join(root, 'dist')
    mkdirSync(join(dist, '.vite'), { recursive: true })
    mkdirSync(join(dist, 'media'), { recursive: true })
    // Recreate v1 -> hold -> v2 independently of the revision currently being reviewed.
    const version = replace ? 'v2' : 'v1'
    release.libraryData.source = release.libraryData.source.replace(
      /^((?:f148|pm001)\|.+\|video)(?:\|v\d+)?$/gm,
      '$1|' + version,
    )
    for (const file of release.media) {
      const path = join(dist, file.replace(/^(\/media\/(?:f148|pm001)-)v\d+/, '$1' + version))
      if (!existsSync(path)) linkSync('public' + file, path)
    }
    for (const name of ['f148', 'pm001']) {
      if (replace || suspended.includes(name))
        for (const ext of ['webp', 'mp4']) rmSync(join(dist, 'media', name + '-v1.' + ext), { force: true })
    }
    writeFileSync(
      join(dist, '.vite/library.json'),
      JSON.stringify({ batches: n, libraryData: release.libraryData }),
    )
  }
  deploy(0)
  const { url, stop, restart } = await launch(
    3978,
    { NODE_ENV: 'production', PUBLIC_ORIGIN: 'https://personalmax.example' },
    root,
  )
  t.after(stop)
  const owner = client(url),
    student = client(url)
  await owner('demo', {})
  const { workspaceId, data, revision } = await owner('workspace')
  const person = data.students[0]
  const block = person.weeks[0].blocks[0]
  const row = newRow('f148', '1', '10')
  block.rows = [row]
  const publication = { workspaceId, student: person.id, block: block.id, revision, previous: 0 }
  const save = async () => {
    publication.revision = (
      await owner('workspace', { workspaceId, revision: publication.revision, data }, 200, 'PUT')
    ).revision
  }
  await save()
  const paper = await owner('publication/publish', publication)
  publication.previous = paper.version
  const route = 't/' + paper.token
  const latest = async (): Promise<Exercise[]> => (await student(route)).sheet.library
  const old = await latest()
  assert.equal(old[0].secondImage, '/media/f148-2.webp')
  assert.equal((await fetch(url + '/media/f148-v1.mp4')).status, 404)
  const session = {
    id: id(),
    version: paper.version,
    date: today(),
    duration: 90,
    manual: false,
    sets: [{ row: row.id, set: 1, reps: '10', load: '' }],
  }
  await student(route, session)
  deploy(2)
  await restart({})
  assert.deepEqual(await latest(), old)
  assert.equal((await fetch(url + '/media/f148-2.webp')).status, 200)
  assert.equal((await student(route)).logs[0].id, session.id)
  block.rows.push(newRow('pm001'), newRow('pm111'))
  await save()
  const next = await owner('publication/publish', publication)
  publication.previous = next.version
  assert.equal(next.token, paper.token)
  assert.equal((await latest()).find((e) => e.id === 'f148')?.video, '/media/f148-v1.mp4')
  await student(route, session)
  assert.equal((await student(route)).logs.length, 1)
  deploy(2, ['pm001', 'f148'])
  await restart({})
  const limited = await latest()
  assert.equal(limited.find((e) => e.id === 'f148')?.secondImage, '/media/f148-2.webp')
  assert.equal(limited.find((e) => e.id === 'pm001')?.image, '')
  assert.equal(limited.find((e) => e.id === 'pm111')?.video, asset('pm111').video)
  assert.equal((await fetch(url + asset('pm111').video)).status, 200)
  assert.equal((await fetch(url + '/media/pm001-v1.mp4')).status, 404)
  block.title = 'Edição durante a suspensão'
  await save()
  await owner('publication/publish', publication, 409)
  deploy(2, [], true)
  await restart({})
  const upgraded = await latest()
  assert.equal(upgraded.find((e) => e.id === 'pm001')?.video, '/media/pm001-v2.mp4')
  assert.equal(upgraded.find((e) => e.id === 'f148')?.video, '/media/f148-v2.mp4')
  assert.equal((await fetch(url + '/media/pm001-v2.mp4')).status, 200)
  assert.equal((await fetch(url + '/media/pm001-v1.mp4')).status, 404)
  assert.deepEqual(
    (await student(route)).logs.map((entry: { id: string }) => entry.id),
    [session.id],
  )
  await owner('publication/undo', publication)
  assert.deepEqual(await latest(), old)
})
