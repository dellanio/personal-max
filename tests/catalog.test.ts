import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  copyFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { catalog } from '../scripts/libraryCandidates.ts'
import { technique } from '../src/technique.ts'
import type { Exercise } from '../src/model.ts'

test('A auditoria de mídia roda fora do aplicativo e encontra o acervo completo', async () => {
  assert.ok(existsSync('scripts/audit-library.mjs'), 'falta a auditoria de mídia')
  const { auditLibrary, isApproved } = await import('../scripts/libraryAudit.ts')
  const reviews: import('../scripts/libraryAudit.ts').Inventory = JSON.parse(
    readFileSync('docs/biblioteca/revisoes.json', 'utf8'),
  )
  const report = await auditLibrary(catalog, reviews, 'public', { candidate: true })
  assert.deepEqual(report.issues, [])
  assert.equal(report.missing, 0)
  assert.equal(report.exercises, catalog.length)
  assert.equal(report.videos + report.pairs, report.exercises)
  assert.ok(report.exercises >= 600 && report.videos >= 400)
  assert.equal(Object.keys(reviews.base).length, 270)
  assert.equal(report.pending.length, Object.values(reviews.changes).filter((e) => !isApproved(e)).length)
})

test('Recusa nome repetido, MP4 repetido, fotos iguais, arquivo ausente e histórico substituído', async (t) => {
  const { auditLibrary } = await import('../scripts/libraryAudit.ts')
  const dir = mkdtempSync(join(tmpdir(), 'pm-catalog-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  mkdirSync(join(dir, 'media'))
  const clip = catalog.find((e) => e.id === '615')!
  const photos = catalog.find((e) => e.id === 'f62')!
  for (const path of [clip.video, clip.image, photos.image, photos.secondImage!])
    copyFileSync('public' + path, dir + path)
  const copy = { ...clip, id: 'x', name: 'Agachamento LíVRE', video: '/media/x.mp4' }
  copyFileSync(dir + clip.video, dir + copy.video)
  copyFileSync(dir + photos.image, dir + photos.secondImage!)
  writeFileSync(join(dir, 'creditos.txt'), readFileSync('public/creditos.txt'))
  const reviews = JSON.parse(readFileSync('docs/biblioteca/revisoes.json', 'utf8'))
  const report = await auditLibrary(
    [clip, copy, photos, { ...photos, id: 'y', name: 'Ausente', image: '/media/missing.webp' }],
    { base: { f62: reviews.base.f62 }, changes: {} },
    dir,
  )
  const issues = report.issues.join('\n')
  for (const message of [
    /x: nome repetido/,
    /x: vídeo repetido/,
    /f62: fotos iguais/,
    /y: mídia ausente/,
    /f62: mídia original alterada/,
  ])
    assert.match(issues, message)
  assert.equal(report.missing, 1)
  assert.equal(report.approved, 0)
})

test('MP4 com áudio, truncado ou acima de oito segundos reprova mesmo que tenha miniatura', async (t) => {
  const { auditLibrary } = await import('../scripts/libraryAudit.ts')
  const dir = mkdtempSync(join(tmpdir(), 'pm-video-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  mkdirSync(join(dir, 'media'))
  const e = catalog.find((e) => e.id === '615')!
  copyFileSync('public' + e.image, dir + e.image)
  writeFileSync(dir + '/creditos.txt', '')
  const entries: Exercise[] = []
  for (const id of ['audio', 'longo', 'parcial']) {
    const video = '/media/' + id + '.mp4'
    entries.push({ ...e, id, name: id, video })
    const args = ['-v', 'error', '-f', 'lavfi', '-i', 'color=blue:size=64x64:rate=6']
    if (id === 'audio') args.push('-f', 'lavfi', '-i', 'anullsrc')
    execFileSync('ffmpeg', [
      ...args,
      '-t',
      id === 'longo' ? '9' : '1',
      '-c:v',
      'libx264',
      '-movflags',
      '+faststart',
      dir + video,
    ])
    if (id === 'parcial') writeFileSync(dir + video, readFileSync(dir + video).subarray(0, -115))
  }
  const report = await auditLibrary(entries, { base: {}, changes: {} }, dir)
  for (const error of [/audio:.*áudio/, /longo:.*duração/, /parcial:.*decodificação/])
    assert.match(report.issues.join('\n'), error)
  assert.equal(report.approved, 0)
})

test('Uma aprovação vale só para a licença, mídia, texto e orientação revisados', async () => {
  const { auditLibrary, signature } = await import('../scripts/libraryAudit.ts')
  const e = catalog.find((x) => x.id === '615')!
  const source = {
    batch: 1,
    origin: 'https://example.org/base',
    author: 'Autor',
    license: 'CC0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    adaptation: 'MP4 sem áudio',
    credit: readFileSync('public/creditos.txt', 'utf8')
      .split('\n')
      .find((x) => x.startsWith(e.name + ' — '))!,
  }
  const entry = { ...source, signature: signature(e, technique(e.id), source, 'public', [e]) }
  const run = (change: typeof entry, exercise = e) =>
    auditLibrary([exercise], { base: {}, changes: { [e.id]: change } }, 'public')
  const missing = await run({ ...entry, license: '' })
  assert.match(missing.issues.join('\n'), /licença/)
  const pending = await run(entry)
  assert.match(pending.issues.join('\n'), /revisão humana/)
  assert.equal(pending.approved, 0)
  const approval = { by: 'Revisor de teste', date: '2026-12-27', signature: entry.signature }
  const approved = { ...entry, coach: approval, rights: approval }
  assert.equal((await run(approved)).approved, 1)
  const hold = { base: {}, changes: { [e.id]: approved }, suspended: [e.id] }
  const strict = await auditLibrary([e], hold, 'public')
  assert.equal(strict.approved, 0)
  assert.equal(strict.videos, 0)
  assert.match(strict.issues.join('\n'), /suspensa/)
  const draft = await auditLibrary([e], hold, 'public', { candidate: true })
  assert.deepEqual(draft.suspended, [e.id])
  assert.deepEqual(draft.issues, [])
  assert.equal(draft.approved, 0)
  assert.equal(draft.videos, 1)
  for (const suspended of [['x'], [e.id, e.id]]) {
    const invalid = await auditLibrary([e], { ...hold, suspended }, 'public', { candidate: true })
    assert.match(invalid.issues.join('\n'), /suspensão inválida/)
  }
  const changed = await run(approved, { ...e, aliases: 'outro nome' })
  assert.equal(changed.approved, 0)
  assert.match(changed.issues.join('\n'), /assinatura/)
  assert.match((await run({ ...approved, author: 'Outra pessoa' })).issues.join('\n'), /assinatura/)
})

test('Cada categoria tem vídeo em pelo menos metade dos movimentos', () => {
  const breakdown = new Map<string, number[]>()
  for (const e of catalog) {
    const row = breakdown.get(e.kind) || [0, 0]
    row[0]++
    if (e.video) row[1]++
    breakdown.set(e.kind, row)
  }
  assert.equal(breakdown.size, 8)
  for (const [name, [total, videos]] of breakdown)
    assert.ok(videos * 2 >= total, name + ' ' + videos + '/' + total)
})

test('Os três lotes separam as inclusões das novas mídias de exercícios existentes', () => {
  const { base, changes } = JSON.parse(readFileSync('docs/biblioteca/revisoes.json', 'utf8'))
  for (const n of [1, 2, 3]) {
    const entries = catalog.filter((e) => changes[e.id]?.batch === n)
    const added = entries.filter((e) => !base[e.id])
    const updated = entries.filter((e) => base[e.id])
    assert.equal(added.length, 110)
    assert.equal(updated.length, 20)
    assert.ok(updated.every((e) => e.video && base[e.id].files['/media/' + e.id + '-2.webp']))
    assert.ok(added.filter((e) => e.video).length >= 72)
    for (const e of entries) {
      assert.ok(e.illustrated && changes[e.id].credit.includes('3D'))
      assert.match(e.image, new RegExp('^/media/' + e.id + '-v[1-9]\\d{0,5}\\.webp$'))
      const prefix = e.image.slice(0, -5)
      assert.equal(e.video || e.secondImage, prefix + (e.video ? '.mp4' : '-2.webp'))
      assert.ok(!e.video || !e.secondImage)
    }
  }
  for (let n = 1; n <= 330; n++) {
    const id = 'pm' + String(n).padStart(3, '0')
    assert.equal(changes[id]?.batch, Math.ceil(n / 110), id)
  }
  for (const [one, other] of [
    ['pm180', 'f59'],
    ['pm270', 'f16'],
    ['pm321', '1775'],
  ]) {
    const novel = catalog.find((e) => e.id === one)!
    assert.match(novel.name, /oblíquo|em pé com apoio|unilateral/)
    assert.notEqual(novel.name, catalog.find((e) => e.id === other)?.name)
  }
})

test('Um vídeo com revisão não libera um crédito ausente nem um link antigo quebrado', async (t) => {
  const { auditLibrary } = await import('../scripts/libraryAudit.ts')
  const tmp = mkdtempSync(join(tmpdir(), 'pm-snapshot-'))
  t.after(() => rmSync(tmp, { recursive: true, force: true }))
  mkdirSync(tmp + '/media')
  const e = catalog.find((x) => x.id === 'f148')!
  const { base, changes } = JSON.parse(readFileSync('docs/biblioteca/revisoes.json', 'utf8'))
  const { publishedCredit, signature } = await import('../scripts/libraryAudit.ts')
  const version = signature(e, technique(e.id), changes.f148, 'public', [e])
  const proof = { by: 'Equipe de teste', signature: version, date: '2025-03-21' }
  const entry = { ...changes.f148, signature: version, rights: proof, coach: proof }
  const inv = { base: { f148: base.f148 }, changes: { f148: entry } }
  const credits = tmp + '/creditos.txt'
  const run = () => auditLibrary([e], inv, tmp)
  for (const path of [e.image, e.video, '/media/f148.webp']) copyFileSync('public' + path, tmp + path)
  const original = publishedCredit(base.f148.credit)
  writeFileSync(credits, [original, entry.credit].join('\n'))
  const missing = await run()
  assert.match(missing.issues.join('\n'), /original ausente .*f148-2.webp/)
  assert.equal(missing.approved, 0)
  assert.equal(missing.missing, 1)
  copyFileSync('public/media/f148-2.webp', tmp + '/media/f148-2.webp')
  assert.equal((await run()).approved, 1)
  writeFileSync(credits, [base.f148.credit, entry.credit].join('\n'))
  assert.equal(
    (await run()).approved,
    0,
    'O crédito histórico com licença incorreta não serve para publicação',
  )
  for (const loneCredit of [original, entry.credit]) {
    writeFileSync(credits, loneCredit)
    const rejected = await run()
    assert.match(rejected.issues.join('\n'), /crédito/)
    assert.equal(rejected.approved, 0)
  }
})
