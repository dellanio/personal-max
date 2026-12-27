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
import { catalog } from '../src/catalog.ts'
import { technique } from '../src/technique.ts'
import type { Exercise } from '../src/model.ts'

test('A auditoria de mídia roda fora do aplicativo e encontra o acervo completo', async () => {
  assert.ok(existsSync('scripts/audit-library.mjs'), 'falta a auditoria de mídia')
  const { auditLibrary } = await import('../scripts/libraryAudit.ts')
  const reviews = JSON.parse(readFileSync('docs/biblioteca/revisoes.json', 'utf8'))
  const report = await auditLibrary(catalog, reviews, 'public', { candidate: true })
  assert.deepEqual(report.issues, [])
  assert.equal(report.missing, 0)
  assert.equal(report.exercises, catalog.length)
  assert.equal(report.videos + report.pairs, report.exercises)
  assert.ok(report.exercises >= 380 && report.videos >= 216)
  assert.equal(Object.keys(reviews.base).length, 270)
  assert.equal(
    report.pending.length,
    Object.values(reviews.changes).filter((e: any) => !e.rights || !e.coach).length,
  )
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
  const entry = { ...source, signature: signature(e, technique(e.id), source, 'public') }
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
  const changed = await run(approved, { ...e, aliases: 'outro nome' })
  assert.equal(changed.approved, 0)
  assert.match(changed.issues.join('\n'), /assinatura/)
  assert.match((await run({ ...approved, author: 'Outra pessoa' })).issues.join('\n'), /assinatura/)
})
