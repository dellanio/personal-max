// Local integrity and coverage checks. This tool never grants publication rights.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { assertFraming } from './framing.mjs'
import { libraryData } from '../../src/libraryPreview.ts'
import { readCatalog, readTechniques } from '../../src/libraryModel.ts'
import { models, motionBase, motionFiles } from '../../src/motion/files.ts'
import { unpackMovement, unpackPart } from '../../src/motion/packs.ts'
import { Asset } from '../../src/motion/player/asset.ts'
import { candidates, commit, coverage, credit, dependencies, digest, upstream } from './source.mjs'
import checksums from './sha256.json' with { type: 'json' }
import { catalog as prior } from '../../scripts/libraryCandidates.ts'
import reviews from '../../docs/biblioteca/revisoes.json' with { type: 'json' }

const read = (file) => readFileSync('public' + motionBase + '/' + file)
const file = 'docs/biblioteca/revisoes-3d.json'
const credits = readFileSync('public/creditos.txt', 'utf8')
const { catalog } = readCatalog(libraryData)
const { technique } = readTechniques(libraryData)
const byId = new Map(catalog.map((entry) => [entry.id, entry]))
const old = new Set(prior.map((entry) => entry.id))
const linked = coverage.filter((row) => old.has(row.id))
const live = linked.filter((row) => Object.hasOwn(reviews.base, row.id))
const added = coverage.filter((row) => candidates.has(row.id))
assert.equal(coverage.length, 682)
assert.equal(new Set(coverage.map((r) => r.source)).size, coverage.length)
assert.equal(byId.size, catalog.length)
assert.deepEqual(catalog.slice(0, prior.length), prior)
assert.equal(added.length, candidates.size)
assert.equal(
  new Set(added.map((row) => row.note.trim())).size,
  added.length,
  'Cada inclusão precisa descrever o movimento ou protocolo que a distingue.',
)
assert.equal(linked.length + added.length, coverage.length)
assert.equal(new Set(linked.map((r) => r.id)).size, 263)
assert.deepEqual([live.length, linked.length - live.length, added.length], [165, 103, 414])

const allFiles = new Set()
const parts = new Map()
const rigs = new Set()
const clipHashes = new Set()
const rows = {}
const hashes = new Map()
for (const [name, hash] of Object.entries(checksums)) {
  assert.match(name, /^[\w-]+\.(zip|jpg|txt)$/)
  const bytes = read(name)
  assert.equal(digest(bytes), hash, name)
  hashes.set(name, hash)
  if (name.endsWith('.zip') && !/^ttf\d{3}\.zip$/.test(name)) {
    const { header, bytes: data } = unpackPart(bytes)
    const asset = new Asset(header, data)
    for (const section of Object.keys(header.layout)) asset.array(section, Uint8Array)
    parts.set(name.slice(0, -4), digest(new Uint8Array(data)))
  }
}
for (const record of coverage) {
  const { id, name, source, similar } = record
  const entry = byId.get(id)
  assert.ok(entry && record.note, source)
  if (!candidates.has(id)) continue
  assert.match(id, /^ttf\d{3}$/)
  assert.ok(!Object.hasOwn(rows, id), id + ' repetido')
  assert.ok(!similar || old.has(similar), id + ' tem referência desconhecida')
  assert.ok(entry.aliases.includes(name), id)
  const cue = technique(id)
  const attribution = credit(id, source)
  assert.ok(credits.includes(attribution), id + ' sem crédito')
  const movement = unpackMovement(id, read(id + '.zip'))
  const { info } = movement
  assert.equal(info.source, source)
  assert.equal(cue.mistake, info.mistakes[0].label + '.', id)
  assert.ok(
    info.muscles.length > 0 && info.muscles.every((m) => m.name && m.share >= 0 && m.share <= 1),
    id,
  )
  const deps = new Set()
  const pair = []
  for (const model of models) {
    const bytes = movement[model]
    pair.push(digest(new Uint8Array(bytes)))
    const { clip, rig, gear } = dependencies(bytes)
    for (const section of Object.keys(clip.header.layout)) clip.array(section, Uint8Array)
    assert.equal(clip.header.rigHash, parts.get(rig), id)
    assert.ok(rig.endsWith('-' + model), id)
    assert.equal(clip.floats('depth').length, info.frames, id)
    assert.equal(clip.header.fps, info.fps, id)
    const { paths, offsets = [], timings = {} } = clip.header
    const modes = new Set([...Object.keys(paths), ...offsets, ...Object.keys(timings)])
    assert.ok(modes.has('good') && info.mistakes.every((m) => m.label && m.region && modes.has(m.id)), id)
    rigs.add(rig)
    deps.add(rig)
    for (const name of gear) {
      assert.ok(parts.has(name), id + ' sem ' + name)
      deps.add(name)
    }
  }
  assert.ok(!clipHashes.has(pair.join()), id + ' repete uma animação já importada')
  clipHashes.add(pair.join())
  assert.deepEqual([...deps].sort(), entry.motion, id)
  const images = [entry.image, entry.secondImage]
  for (const path of images) {
    const name = path.slice(motionBase.length + 1)
    const bytes = read(name)
    await assertFraming(bytes, name)
    hashes.set(name, digest(bytes))
  }
  const files = [...images, ...motionFiles(entry)].map((path) => {
    assert.ok(path.startsWith(motionBase + '/'), id)
    const name = path.slice(motionBase.length + 1)
    assert.ok(hashes.has(name), name)
    allFiles.add(name)
    return [name, hashes.get(name)]
  })
  assert.notEqual(files[0][1], files[1][1], id + ' com imagens iguais')
  const signature = digest(JSON.stringify({ commit, record, entry, cue, attribution, files }))
  rows[id] = { source, signature, execution: 'pending', rights: 'pending' }
}
assert.deepEqual([...allFiles].sort(), readdirSync('public' + motionBase).sort())
assert.equal(allFiles.size, hashes.size)
const snapshot = {
  origin: upstream,
  commit,
  version: motionBase,
  comparison: digest(JSON.stringify(coverage)),
  rows,
}
// Exclusive creation. Even a repeated initialization must never replace the review record.
if (process.argv.includes('--init-review'))
  writeFileSync(file, JSON.stringify(snapshot, null, 2) + '\n', { flag: 'wx' })
const review = JSON.parse(readFileSync(file, 'utf8'))
for (const [id, row] of Object.entries(rows))
  assert.deepEqual(review.rows[id], row, 'Conferir revisão de ' + id)
assert.deepEqual(review, snapshot, 'Inventário de revisão divergente.')
console.log(
  coverage.length +
    ' origens · ' +
    live.length +
    ' publicadas · ' +
    (linked.length - live.length) +
    ' em revisão prévia · ' +
    added.length +
    ' novas em revisão.',
)
console.log(
  clipHashes.size * models.length +
    ' animações · ' +
    added.length * 2 +
    ' imagens · ' +
    rigs.size +
    ' estruturas corporais · ' +
    (parts.size - rigs.size) +
    ' componentes de equipamento · ' +
    allFiles.size +
    ' arquivos verificados.',
)
