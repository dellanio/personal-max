import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { catalog } from '../scripts/libraryCandidates.ts'

const shots: Record<string, number[]> = JSON.parse(readFileSync('tools/studio/shots.json', 'utf8'))

test('O estúdio original cobre o catálogo 3D uma vez por movimento', () => {
  const originals = catalog.filter((e) => e.illustrated)
  assert.equal(originals.length, 390)
  assert.deepEqual(new Set(Object.keys(shots)), new Set(originals.map((e) => e.id)))
  for (const exercise of originals) {
    const times = shots[exercise.id]
    assert.ok(
      times.every((t) => t >= 0 && t < 1),
      exercise.id,
    )
    assert.equal(times.length, exercise.video ? 1 : 2, exercise.id)
    assert.equal(new Set(times).size, times.length, exercise.id)
  }
})

test('O código-fonte do estúdio compila e desenha posições distintas para cada movimento', (t) => {
  if (spawnSync('g++', ['--version']).error) {
    t.skip(
      'O compilador do estúdio é opcional para a aplicação. Instale g++ com C++17 para validar a geração.',
    )
    return
  }
  const dir = mkdtempSync(join(tmpdir(), 'pm-studio-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const program = join(dir, 'frame')
  execFileSync('g++', ['-std=c++17', '-O1', 'tools/studio/frame.cpp', '-o', program])
  const bytes = 96 * 72 * 3
  for (const [id, times] of Object.entries(shots)) {
    const probes = times.length === 2 ? times : [0, 0.137, 0.28, 0.52, 0.813]
    const frames = execFileSync(program, [id, '96', '0', ...probes.map(String)])
    assert.equal(frames.length, bytes * probes.length, id)
    const first = frames.subarray(0, bytes)
    assert.ok(
      probes.some((_, i) => !frames.subarray(i * bytes, (i + 1) * bytes).equals(first)),
      id,
    )
  }
})

test('Os novos vídeos preservam posições, apoios e lateralidade das fichas da 1.1', (t) => {
  if (spawnSync('g++', ['--version']).error) return t.skip('Requer G++ com C++17.')
  const dir = mkdtempSync(join(tmpdir(), 'pm-poses-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const program = join(dir, 'poses')
  execFileSync('g++', ['-std=c++17', 'tests/libraryPoses.cpp', '-o', program])
  execFileSync(program, [], { cwd: dir })
  assert.match(catalog.find((e) => e.id === 'pm270')!.name, /em pé com apoio/)
})
