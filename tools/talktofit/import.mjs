// Import only missing movements from a clean, pinned checkout. No third-party scripts are run.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { zipSync, strToU8 } from 'fflate'
import { models, motionBase } from '../../src/motion/files.ts'
import { candidates, commit, coverage, credit, dependencies, digest, section, upstream } from './source.mjs'
import pt from './pt.json' with { type: 'json' }

if (!process.argv[2]) throw Error('Informe o caminho do clone local do TalkToFit.')
const root = resolve(process.argv[2])
const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim()
assert.equal(git('rev-parse', 'HEAD'), commit, 'Versão de origem divergente')
assert.equal(git('status', '--porcelain', '--', 'data', 'LICENSE'), '', 'Use uma cópia limpa da origem.')
const read = (name) => readFileSync(join(root, name))
const dir = 'public' + motionBase
const pack = (files) => zipSync(files, { level: 6, mtime: new Date(2000, 0, 1) })
const json = (obj) => strToU8(JSON.stringify(obj))
const source = read('data/catalog.json')
assert.equal(digest(source), '6f76d020a64d360a202e578e2f2d1a3e9006670de1d86e687110161da9a30508')
const catalog = JSON.parse(source)
assert.deepEqual(
  coverage.map((e) => [e.source, e.name]),
  catalog.map((e) => [e.id, e.name]),
)
const index = {}
const parts = new Map()
const hashes = {}
const credits = [section, upstream + '/tree/' + commit, 'Licenças completas em ' + motionBase + '/.', '']
const write = (file, bytes) => {
  const path = join(dir, file)
  const hash = digest(bytes)
  if (existsSync(path))
    assert.equal(digest(readFileSync(path)), hash, 'Não substitua uma mídia versionada. Confira ' + file)
  else writeFileSync(path, bytes)
  hashes[file] = hash
}
mkdirSync(dir, { recursive: true })
write('LICENSE.txt', read('LICENSE'))
write('gym3d-LICENSE.txt', read('data/equipment/gym3d-LICENSE.txt'))
for (const lib of ['three', 'fflate'])
  write(lib + '-LICENSE.txt', readFileSync('node_modules/' + lib + '/LICENSE'))
for (const model of models) write(model + '.jpg', read('data/skins/' + model + '.jpg'))
function part(folder, name) {
  assert.match(name, /^[\w-]+$/)
  if (!parts.has(name)) {
    const path = 'data/' + folder + '/' + name
    const data = read(path + '.bin')
    write(name + '.zip', pack({ 'info.json': read(path + '.json'), 'data.bin': data }))
    parts.set(name, digest(data))
  }
  return parts.get(name)
}
function translate(dictionary, key) {
  assert.ok(Object.hasOwn(dictionary, key), 'Falta tradução de ' + key)
  return dictionary[key]
}
for (const [i, { id, source }] of coverage.entries()) {
  if (!candidates.has(id)) continue
  const row = catalog[i]
  // Stable IDs come from the comparison table. New upstream rows can be inserted anywhere.
  assert.match(id, /^ttf\d{3}$/)
  assert.ok(!Object.hasOwn(index, id), 'ID repetido na importação ' + id)
  const info = {
    id,
    source,
    frames: row.frames,
    fps: row.fps,
    muscles: row.muscles.map(({ name, share }) => ({ name: translate(pt.muscles, name), share })),
    mistakes: row.mistakes.map(({ id, region, label }) => ({
      id,
      region,
      label: translate(pt.mistakes, label),
    })),
  }
  const deps = new Set()
  const archive = { 'info.json': json(info) }
  for (const model of models) {
    const bytes = read('data/clips/' + source + '-' + model + '.bin')
    const { clip, rig, gear } = dependencies(Uint8Array.from(bytes).buffer)
    assert.equal(part('rigs', rig), clip.header.rigHash, source)
    assert.equal(clip.floats('depth').length, info.frames, source)
    assert.equal(clip.header.fps, info.fps, source)
    deps.add(rig)
    for (const name of gear) {
      part('equipment', name)
      deps.add(name)
    }
    archive[model + '.bin'] = bytes
  }
  write(id + '.zip', pack(archive))
  index[id] = { parts: [...deps].sort(), mistake: info.mistakes[0].label + '.' }
  credits.push(credit(id, source))
}
assert.equal(Object.keys(index).length, candidates.size)
const toFile = (obj) =>
  '{\n' +
  Object.entries(obj)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(v))
    .join(',\n') +
  '\n}\n'
writeFileSync('src/motion/assets.json', toFile(index))
writeFileSync('tools/talktofit/sha256.json', toFile(hashes))
const previous = readFileSync('public/creditos.txt', 'utf8').split(section)[0].trimEnd()
writeFileSync('public/creditos.txt', previous + '\n\n' + credits.join('\n') + '\n')
console.log(
  candidates.size +
    ' movimentos · ' +
    2 * candidates.size +
    ' animações · ' +
    parts.size +
    ' modelos e equipamentos.',
)
