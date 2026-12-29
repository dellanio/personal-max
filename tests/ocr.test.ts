import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ocrScale, ocrWords } from '../src/ocr.ts'
import { parsePdfPages } from '../src/pdfTable.ts'
import { columns, makeDrafts, materialize, issues } from '../src/importPlan.ts'
import type { Exercise } from '../src/model.ts'
const tsv = (words: string[], confidence = 96) =>
  words
    .map((w, i) => [5, 1, 1, 1, 1, i + 1, 85 * i, 120 + i, 76, 21, i === 6 ? confidence : 98, w].join('\t'))
    .join('\n')
test('Limita a rasterização a 4 MP mesmo com proporções extremas', () => {
  for (const [w, h] of [
    [800, 1100],
    [30000, 20000],
    [1, 50000000],
    [980, 690],
  ]) {
    const scale = ocrScale(w, h)
    assert.ok(scale > 0)
    assert.ok(Math.max(1, Math.floor(w * scale)) * Math.max(1, Math.floor(h * scale)) <= 4000000)
  }
  for (const w of [0, -1, Infinity, NaN]) assert.throws(() => ocrScale(w, 100))
})
test('Vincula a confiança à página e bloqueia a gravação sem conferir cada linha', () => {
  const scan = ocrWords(tsv('Rosca direta 3 x 10 12,5 kg 60 s'.split(' '), 52), 2)
  const table = parsePdfPages(
    [[{ x: 1, y: 1, size: 12, font: 'a', text: 'Rosca direta 3 x 12 8 kg 45 s' }], scan.runs, []],
    { scans: [scan], inspect: true },
  )
  assert.equal(table.rows.length, 3)
  assert.deepEqual(table.pdf?.empty, [3])
  const drafts = makeDrafts(table, 0, columns(table.rows[0]), [
    { name: 'Rosca direta', id: '75' } as Exercise,
  ])
  const [native, row] = drafts[0].rows
  assert.equal(native.ocr, undefined)
  assert.equal(row.load, '12,5')
  assert.equal(row.ocr?.page, 2)
  assert.equal(row.ocr?.confidence, 52)
  assert.ok(issues(row).length)
  assert.throws(() => materialize(drafts))
  row.checked = true
  const { blocks } = materialize(drafts)
  assert.equal(blocks[0].rows[1].load, '12,5')
  assert.doesNotMatch(JSON.stringify(blocks), /ocr|confidence|source|checked/)
})
test('Um PDF apenas com imagens pode ser inspecionado sem criar treinos', () => {
  const table = parsePdfPages([[], []], { inspect: true })
  assert.deepEqual(table.pdf?.empty, [1, 2])
  assert.throws(() => makeDrafts(table, 0, columns(table.rows[0]), []))
  assert.throws(() => ocrWords('a'.repeat(2000001), 1))
})
