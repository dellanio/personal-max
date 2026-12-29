import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { checkProductionData } from '../server/libraryHistory.ts'
import { strToU8, zipSync } from 'fflate'
import { catalog as previous } from '../scripts/libraryCandidates.ts'
import { catalog, suggestionCatalog } from '../src/catalog.ts'
import { technique } from '../src/technique.ts'
import { motionFiles } from '../src/motion/files.ts'
import { openPack, unpackMovement, unpackPart } from '../src/motion/packs.ts'
import { readClip } from '../src/motion/player/asset.ts'
import { BoxGeometry, Mesh } from 'three'
import { frameEquipment } from '../src/motion/player/framing.ts'

test('O 3D interativo complementa a biblioteca sem substituir cadastro ou mídia do lote anterior', () => {
  assert.deepEqual(catalog.slice(0, previous.length), previous)
  assert.deepEqual(suggestionCatalog, previous)
  const extra = catalog.slice(previous.length)
  assert.equal(extra.length, 414)
  assert.equal(new Set(catalog.map((entry) => entry.id)).size, catalog.length)
  assert.equal(new Set(catalog.map((entry) => entry.name)).size, catalog.length)
  assert.ok(!extra.some((entry) => /agachamento livre$|supino reto com barra$/i.test(entry.name)))
  for (const entry of extra) {
    assert.match(entry.id, /^ttf\d{3}$/)
    assert.ok(entry.motion && entry.illustrated && !entry.video, entry.id)
    assert.ok(entry.image && entry.secondImage && entry.image !== entry.secondImage, entry.name)
    const cue = technique(entry.id)
    assert.ok(cue && cue.execution.length > 35 && cue.mistake.length > 8, entry.name)
  }
  const press = extra.find((entry) => entry.aliases?.includes('Machine 45 Degree Single Leg Press'))
  assert.ok(press && press.equipment === 'Máquina' && /45°/.test(press.name))
  assert.equal(extra.find((e) => e.aliases?.includes('EZ Bar Curl'))?.name, 'Rosca direta com barra W')
  assert.equal(extra.find((e) => e.aliases?.includes('Dumbbell Hammer Curl'))?.id, 'ttf345')
})

test('A ficha offline só solicita as dependências locais do movimento autorizado', () => {
  const entry = catalog.find((e) => e.id === 'ttf003')!
  const files = motionFiles(entry)
  assert.equal(new Set(files).size, files.length)
  assert.ok(files.includes('/motion/v1/ttf003.zip'))
  assert.ok(files.includes('/motion/v1/bar-heavy.zip'))
  for (const path of files) assert.match(path, /^\/motion\/v1\/[\w-]+\.(txt|jpg|zip)$/)
  assert.deepEqual(motionFiles(previous[0]), [])
  assert.deepEqual(motionFiles({ ...entry, suspended: true }), [])
  assert.deepEqual(motionFiles({ ...entry, id: '../ttf003' }), [])
  assert.deepEqual(motionFiles({ ...entry, motion: ['../outro'] }), [])
})

test('O 3D rejeita pacotes trocados, grandes, incompletos ou com caminhos inesperados', () => {
  const zip = readFileSync('public/motion/v1/ttf003.zip')
  const data = unpackMovement('ttf003', zip)
  assert.notEqual(readClip(data.female).header.rigHash, readClip(data.male).header.rigHash)
  assert.throws(() => unpackMovement('ttf073', zip), /incompleto/)
  assert.throws(() => openPack(new Uint8Array(8 * 1024 * 1024 + 1)), /grande/)
  assert.throws(() => openPack(zipSync({ '../data.bin': new Uint8Array(4) })), /inválido/)
  assert.throws(() => unpackPart(zip), /incompleto/)
  assert.throws(() => unpackMovement('ttf003', zipSync({ 'info.json': strToU8('{}') })), /incompleto/)
  assert.throws(() => readClip(data.male.slice(0, 24)), /Damaged/)
  assert.throws(() => readClip(new ArrayBuffer(60)), /TTF1/)
})

test('A câmera inclui a torre e os apoios sem perder o espaço original do corpo', () => {
  const camera = {
    center: [0, 1, 0] as [number, number, number],
    from: [0, 0, 1] as [number, number, number],
    width: 2,
    height: 2,
  }
  const machine = new Mesh(new BoxGeometry(1, 3, 0.5))
  machine.position.set(-1.5, 1.5, 0)
  const adjusted = frameEquipment(camera, [machine])
  assert.ok(adjusted.center[0] - adjusted.width / 2 < -2)
  assert.ok(adjusted.center[1] + adjusted.height / 2 > 3)
  assert.ok(adjusted.center[0] + adjusted.width / 2 >= 1)
  assert.deepEqual(camera.center, [0, 1, 0])
  const poses = new Float32Array([0, 0, 0, 0, 0, 0, 1, 0, 3, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1])
  const raised = frameEquipment(camera, [machine], [machine], poses)
  assert.ok(
    raised.center[1] + raised.height / 2 > 4.5,
    'o braço da máquina sai do quadro no meio da repetição',
  )
  assert.equal(machine.position.y, 1.5)
  machine.visible = false
  assert.deepEqual(frameEquipment(camera, [machine]), camera)
})

test('A produção recusa dados internos sem alterar fichas ou confundir textos e IDs personalizados', () => {
  const db = new DatabaseSync(':memory:')
  try {
    db.exec('CREATE TABLE owners(data TEXT); CREATE TABLE events(sheet TEXT)')
    const write = (custom: unknown[]) =>
      db
        .prepare('INSERT INTO owners VALUES(?)')
        .run(JSON.stringify({ templates: [{ rows: [{ exercise: 'ttf073' }] }], custom }))
    write([{ id: 'ttf073' }])
    db.prepare('INSERT INTO events VALUES(?)').run(
      JSON.stringify({ label: 'ttf073', library: [previous[0]] }),
    )
    checkProductionData(db)
    const internal = JSON.stringify({ library: [catalog.find((e) => e.id === 'ttf073')] })
    db.prepare('INSERT INTO events VALUES(?)').run(internal)
    assert.throws(() => checkProductionData(db), /DATA_DIR/)
    assert.equal(db.prepare('SELECT count(*) AS n FROM events').get()?.n, 2)
    db.exec('DELETE FROM events')
    write([])
    assert.throws(() => checkProductionData(db), /DATA_DIR/)
  } finally {
    db.close()
  }
})
