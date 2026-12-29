import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ocrScale, ocrWords } from '../src/ocr.ts'
import { mergeScans, parsePdfPages } from '../src/pdfTable.ts'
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
  const table = mergeScans(
    parsePdfPages([[{ x: 1, y: 1, size: 12, font: 'a', text: 'Rosca direta 3 x 12 8 kg 45 s' }], [], []], {
      inspect: true,
    }),
    [scan],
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
test('Uma unidade ilegível na imagem não autoriza presumir quilos ou segundos', () => {
  const text = ['12,5 Kk9g9 67 s', '12,5 kg 70 Ss', '12,5Kk9g 71 Ss', '12,5 kg 72 s']
  const scans = text.map((value, index) =>
    ocrWords(tsv(('Rosca direta 3 x 10 ' + value).split(' ')), index + 1),
  )
  const table = mergeScans(
    parsePdfPages(
      text.map(() => []),
      { inspect: true },
    ),
    scans,
  )
  assert.deepEqual(table.pdf.empty, [1, 2, 3])
  assert.deepEqual(table.pdf.rowPages, [4])
  assert.equal(table.pdf.lines.length, 4)
  assert.equal(table.rows.length, 2)
  const [draft] = makeDrafts(table, 0, columns(table.rows[0]), [
    { name: 'Rosca direta', id: '75' } as Exercise,
  ])
  const [row] = draft.rows
  assert.equal(row.ocr?.page, 4)
  assert.equal(row.load, '12,5')
  assert.equal(row.rest, '72')
  assert.throws(() => materialize([draft]), /Corrija/)
})

test('Um PDF apenas com imagens pode ser inspecionado sem criar treinos', () => {
  const table = parsePdfPages([[], []], { inspect: true })
  assert.deepEqual(table.pdf?.empty, [1, 2])
  assert.throws(() => makeDrafts(table, 0, columns(table.rows[0]), []))
  assert.throws(() => ocrWords('a'.repeat(2000001), 1))
})
test('OCR intercala páginas sem perder cabeçalhos ou reclassificar a continuação nativa', () => {
  const line = (y: number, ...words: string[]) =>
    words.map((text, i) => ({ x: i * 120, y, size: 12, font: 'native', text }))
  const first = [
    ...line(300, 'Treino A - Força'),
    ...line(270, 'Exercício', 'Séries', 'Reps', 'Carga (kg)', 'Descanso'),
    ...line(240, 'Rosca direta', '2', '10', '8', '40'),
  ]
  const third = line(300, 'Supino', '4', '12', '20', '60')
  const original = parsePdfPages([first, [], third])
  assert.deepEqual(original.pdf?.rowPages, [1, 3])
  for (const runs of [[], [...line(300, 'Treino B - Resistência'), ...line(270, 'Flexão 3 x 12')]]) {
    const scan = { page: 2, confidence: 83, runs }
    const read = mergeScans(original, [scan])
    assert.deepEqual(read.rows.at(-1), original.rows.at(-1))
    assert.deepEqual(read.pdf?.rowPages, runs.length ? [1, 2, 3] : [1, 3])
    assert.equal(read.pdf?.origins.at(-1), original.pdf?.origins.at(-1))
    if (runs.length) assert.equal(read.rows[2][1], 'Resistência')
  }
})

function scannedTable(load: string, rest: string, weight = '12,5', pause = '2', joined = false) {
  const line = (n: number, words: string[], positions: number[]) =>
    words
      .map((word, i) => [5, 1, 1, 1, n, i + 1, positions[i], 100 * n, 76, 21, 95, word].join('\t'))
      .join('\n')
  const scan = ocrWords(
    [
      joined
        ? line(
            1,
            ['Exercício', 'Séries', 'Reps', 'Carga' + load, 'Descanso' + rest],
            [55, 435, 585, 750, 1000],
          )
        : line(
            1,
            ['Exercício', 'Séries', 'Reps', 'Carga', load, 'Descanso', rest],
            [55, 435, 585, 750, 855, 1000, 1180],
          ),
      line(2, ['Rosca', 'direta', '3', '12', weight, pause], [55, 145, 435, 585, 750, 1000]),
    ].join('\n'),
    1,
  )
  const table = mergeScans(parsePdfPages([[]], { inspect: true }), [scan])
  const drafts = makeDrafts(table, 0, columns(table.rows[0]), [
    { name: 'Rosca direta', id: '75' } as Exercise,
  ])
  drafts[0].rows[0].checked = true
  return drafts
}

test('OCR preserva as unidades separadas do título e converte minutos em segundos', () => {
  const row = materialize(scannedTable('(kg)', '(min)')).blocks[0].rows[0]
  assert.equal(row.load, '12,5')
  assert.equal(row.rest, '120')
  const decimal = materialize(scannedTable('(kg)', '(min)', '8', '1,5')).blocks[0].rows[0]
  assert.equal(decimal.rest, '90')
})

test('Conferir uma leitura em libras não permite gravá-la em kg sem correção', () => {
  const drafts = scannedTable('(lb)', '(s)')
  const row = drafts[0].rows[0]
  assert.match(issues(row).join(' '), /Carga/)
  assert.throws(() => materialize(drafts), /Corrija/)
  row.load = '5,67'
  assert.equal(materialize(drafts).blocks[0].rows[0].load, '5,67')
})

test('OCR pede correção de números sem unidade identificável, mas aceita unidades na própria célula', () => {
  for (const marker of ['', '(?)']) {
    const drafts = scannedTable(marker, marker)
    const warnings = issues(drafts[0].rows[0]).join(' ')
    assert.match(warnings, /Carga.*em kg/)
    assert.match(warnings, /Descanso.*em segundos/)
    assert.throws(() => materialize(drafts), /Corrija/)
  }
  const inline = materialize(scannedTable('', '', '12,5 kg', '2 min')).blocks[0].rows[0]
  assert.equal(inline.load, '12,5')
  assert.equal(inline.rest, '120')
})

test('Uma unidade desconhecida unida ao título não desloca a carga para repetições', () => {
  const drafts = scannedTable('(lb)', '(h)', '12,5', '2', true)
  const row = drafts[0].rows[0]
  assert.equal(row.reps, '12')
  assert.match(row.load, /lb/)
  assert.match(issues(row).join(' '), /Descanso/)
  assert.throws(() => materialize(drafts), /Corrija/)
})
test('A linha compacta sob um cabeçalho obedece à unidade de descanso tanto no texto nativo como no OCR', () => {
  const drafts = (scan: boolean, rest: string, pause = '2', weight = 'Carga (kg)') => {
    const font = scan ? 'ocr' : 'native'
    const items = (values: string[], y: number, step: number) =>
      values.map((text, i) => ({ x: i * step, y, size: 11, font, text }))
    const runs = [
      ...items(['Exercício', 'Séries', 'Reps', weight, rest], 300, 120),
      ...items(
        scan
          ? ['Rosca', 'direta', '3', 'x', '12', '12,5', 'kg', pause]
          : ['Rosca direta 3 x 12 12,5 kg ' + pause],
        260,
        14,
      ),
    ]
    const table = scan
      ? mergeScans(parsePdfPages([[]], { inspect: true }), [{ page: 1, confidence: 95, runs }])
      : parsePdfPages([runs])
    const draft = makeDrafts(table, 0, columns(table.rows[0]), [
      { name: 'Rosca direta', id: '75' } as Exercise,
    ])
    draft[0].rows[0].checked = true
    return draft
  }
  for (const scan of [false, true]) {
    const saved = materialize(drafts(scan, 'Descanso (min)')).blocks[0].rows[0]
    assert.equal(saved.load, '12,5')
    assert.equal(saved.rest, '120')
    assert.equal(materialize(drafts(scan, 'Descanso (min)', '60 s')).blocks[0].rows[0].rest, '60')
    assert.equal(materialize(drafts(scan, 'Descanso (s)', '2 min', 'Carga')).blocks[0].rows[0].rest, '120')
    assert.throws(() => materialize(drafts(scan, 'Descanso (h)')), /Corrija/)
    assert.throws(() => materialize(drafts(scan, 'Descanso (s)', '60', 'Carga (lb)')), /Corrija/)
  }
  assert.throws(() => materialize(drafts(true, 'Descanso')), /Corrija/)
})
