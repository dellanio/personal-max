// Local evidence for the initial 2.0 package. No network, no approval writes.
import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { lstatSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { publishedCredit, type Inventory } from './libraryAudit.ts'
import { catalog } from './libraryCandidates.ts'
import { releaseSelection } from './libraryRelease.ts'

const read = (path: string) => readFileSync(path, 'utf8')
function checksum(path: string) {
  assert.ok(lstatSync(path).isFile(), path)
  return hash('sha256', readFileSync(path))
}

export function pilotMedia(dist: string, inventory: Inventory) {
  const expected = releaseSelection(catalog, inventory, read('public/creditos.txt'))
  assert.equal(expected.batches, 0, 'B03 requer a seleção inicial sem lotes')
  assert.deepEqual(
    JSON.parse(read(join(dist, '.vite/library.json'))),
    { batches: 0, libraryData: expected.libraryData },
    'Pacote diferente da seleção inicial',
  )
  assert.deepEqual(
    new Set(readdirSync(join(dist, 'media')).map((name) => '/media/' + name)),
    expected.media,
    'Arquivos fora da seleção inicial',
  )
  const credits = read(join(dist, 'creditos.txt'))
  assert.equal(credits, expected.credits, 'Divergência nos créditos da distribuição')
  const lines = new Set(credits.split(/\r?\n/))
  const exercises = expected.catalog.map(({ id, name, image, video, secondImage }) => {
    const { files } = inventory.base[id]
    const credit = publishedCredit(inventory.base[id].credit)
    assert.ok(lines.has(credit) && credit.startsWith(name + ' — '), 'Crédito ausente em ' + id)
    const source = credit.match(/https:\/\/\S+/)?.[0]
    assert.ok(source, 'Origem ausente em ' + id)
    if (video)
      assert.match(
        source,
        /^https:\/\/(wger\.de\/media\/exercise-video\/|commons\.wikimedia\.org\/wiki\/File:)/,
      )
    else
      assert.match(
        source,
        /^https:\/\/raw\.githubusercontent\.com\/yuhonas\/free-exercise-db\/main\/exercises\/[\w-]+\/0\.jpg$/,
      )
    const paths = [image, video || secondImage!]
    assert.deepEqual(new Set(Object.keys(files)), new Set(paths), id)
    for (const path of paths) assert.equal(checksum(join(dist, path)), files[path], path)
    return {
      id,
      name,
      kind: video ? 'video' : 'photos',
      rights: video ? 'pending' : 'blocked',
      historicalPair: Object.hasOwn(inventory.changes, id),
      credit,
      sources: video ? [source] : [source, source.replace(/0\.jpg$/, '1.jpg')],
      files,
    }
  })
  const portraits = Array.from(
    read('docs/RETRATOS.md').matchAll(
      /^- (\d+\.jpg) · (https:\/\/images\.unsplash\.com\/photo-[\w-]+)\r?$/gm,
    ),
    ([, name, source]) => {
      const file = '/people/' + name
      const sha256 = checksum(join(dist, file))
      assert.equal(sha256, checksum(join('public', file)), file)
      return { file, source, sha256, rights: 'pending' }
    },
  )
  assert.deepEqual(
    portraits.map((p) => p.file).sort(),
    readdirSync(join(dist, 'people'))
      .map((name) => '/people/' + name)
      .sort(),
    'Confira as origens dos retratos',
  )
  const blocked = exercises.filter((e) => e.rights === 'blocked').length
  return {
    scope: 'PersonalMax 2.0',
    rights: blocked ? 'blocked' : 'pending',
    blocked,
    exercises,
    portraits,
  }
}

if (import.meta.main) {
  const result = pilotMedia('dist', JSON.parse(read('docs/biblioteca/revisoes.json')))
  console.log(JSON.stringify(result, null, 2))
  if (result.blocked) {
    console.error(
      'B03 bloqueada · faltam direitos das fotos de ' + result.blocked + ' exercícios. Não distribuir.',
    )
    process.exitCode = 2
  }
}
