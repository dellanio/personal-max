import { columns, fields, headers, type Field } from './importPlan.ts'
import type { Scan } from './ocr.ts'
import type { Table } from './readWorkbook.ts'

export type TextRun = { text: string; x: number; y: number; size: number; font: string }
type Line = { items: TextRun[]; text: string; page: number }
type Anchor = { x: number; key: Field; header: string }
export type PdfSource = {
  pages: number
  empty: number[]
  lines: string[]
  origins: string[]
  rowPages: number[]
  scans: Scan[]
}
function groupLines(page: TextRun[], number: number): Line[] {
  const lines: TextRun[][] = []
  for (const run of [...page].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const last = lines.at(-1)
    if (last && Math.abs(run.y - last[0].y) <= Math.min(3, run.size / 3)) last.push(run)
    else lines.push([run])
  }
  return lines.map((items) => {
    items.sort((a, b) => a.x - b.x)
    return {
      items,
      text: items
        .map((i) => i.text)
        .join(' ')
        .replace(/\s+/g, ' '),
      page: number,
    }
  })
}
function header(items: TextRun[]): Anchor[] {
  const titles = items.map((r) => r.text),
    match = columns(titles)
  return fields
    .filter((k) => match[k] >= 0)
    .map((key) => ({ key, x: items[match[key]].x, header: titles[match[key]] }))
    .sort((a, b) => a.x - b.x)
}
function cells(line: Line, anchors: Anchor[]) {
  const row: Partial<Record<Field, string>> = {}
  for (const run of line.items) {
    const target = anchors.findLast((a) => a.x <= run.x + Math.min(13, run.size)) || anchors[0]
    if (target) row[target.key] = [row[target.key], run.text].filter(Boolean).join(' ')
  }
  return row
}
function removeIndex(name: string) {
  return name.replace(/^\s*(?:[•●-]\s*|\d{1,3}\s*[.)-]\s*)/, '').trim()
}
function compact(text: string): Partial<Record<Field, string>> | undefined {
  // Accept compact prescriptions like “Rosca direta 3 x 10-12 7,5 kg 60 s”.
  const m = removeIndex(text).match(
    /^(.{2,110}?)\s*(?:[-–—:|]\s*)?(\d{1,2})\s*[x×]\s*(\d{1,3}(?:\s*[-–a]\s*\d{1,3})?(?:\s*s\b)?)(?:\s*[-–|·]?\s*(\d{1,4}(?:[.,]\d{1,2})?)\s*kg)?(?:\s*[-–|·]?\s*(?:descanso\s*:?\s*)?(\d{1,4}(?::\d\d)?\s*(?:s|seg|min)?))?\s*$/i,
  )
  if (!m || !/[a-zá-ú]/i.test(m[1])) return
  return { exercise: m[1].trim(), sets: m[2], reps: m[3], load: m[4], rest: m[5] }
}
export function parsePdfPages(
  pages: TextRun[][],
  options: { scans?: Scan[]; inspect?: boolean } = {},
): Table {
  const rows: string[][] = [fields.map((k) => headers[k])]
  const pdf: PdfSource = {
    pages: pages.length,
    empty: [],
    lines: [],
    origins: [],
    rowPages: [],
    scans: options.scans ?? [],
  }
  let group = 'Treino importado',
    anchors: Anchor[] = []
  let lastFont = '',
    lastIndex = -1,
    own = false,
    lastPage = 0
  const column = (k: Field) => fields.indexOf(k)
  for (const [i, page] of pages.entries()) {
    // A rasterized page uses its own coordinate system. Do not carry column
    // boundaries from a neighbouring page across the format change.
    if (pdf.scans.some((s) => s.page === i + 1 || s.page === i)) {
      anchors = []
      own = false
    }
    const before = rows.length
    lastIndex = -1
    for (const line of groupLines(page, i + 1)) {
      const { text, items } = line
      if (!text || text.length > 3000) continue
      if (pdf.lines.length > 3000) throw Error('PDF muito extenso. Importe menos páginas por vez.')
      pdf.lines.push('Pág. ' + line.page + ' · ' + text)
      if (
        /^(?:p[áa]g(?:ina)?\.?\s*\d|feito com personalmax|observaç[õo]es do treino|semana\s+\d+\s*\/)/i.test(
          text,
        )
      ) {
        lastIndex = -1
        continue
      }
      const title = text.match(/^(?:treino|ficha)\s+([a-z]|\d{1,2})(?:\s*[-:–—]\s*(.+))?$/i)
      if (title) {
        group = title[2]?.trim() || 'Treino ' + title[1].toUpperCase()
        anchors = []
        own = false
        lastIndex = -1
        continue
      }
      const head = header(items)
      if (
        head.some((a) => a.key === 'exercise') &&
        head.some((a) => a.key === 'sets' || a.key === 'reps')
      ) {
        anchors = head
        lastIndex = -1
        own =
          anchors.length === 5 &&
          anchors.every((a, j) => a.header === ['Exercício', 'Séries', 'Reps', 'Carga (kg)', 'Descanso'][j])
        continue
      }
      let data = cells(line, anchors)
      if (!data.exercise || !/^\d{1,2}(?:\s*[x×].+)?$/i.test(data.sets || '')) {
        const inline = own ? undefined : compact(text)
        if (!inline) {
          // Wrapped exercise labels in PersonalMax have the same typeface as the first line.
          if (
            own &&
            lastIndex >= 1 &&
            lastPage === i &&
            items.length === 1 &&
            items[0].font === lastFont &&
            anchors.length > 0 &&
            Math.abs(items[0].x - anchors[0].x) < 4
          )
            rows[lastIndex][column('exercise')] += ' ' + text
          if (own && lastIndex >= 1 && /^Cadência /i.test(text))
            rows[lastIndex][column('tempo')] = text.slice(9).split(' / ')[0].trim()
          continue
        }
        data = inline
      }
      const exercise = removeIndex(data.exercise || '')
      if (!exercise || !/[a-zá-ú]/i.test(exercise)) continue
      if (rows.length > 500) throw Error('Importe até 500 exercícios por arquivo.')
      data.exercise = exercise
      data.title = data.title || group
      if (data.load && /^[-–—]$/.test(data.load)) data.load = ''
      if (
        data.rest &&
        /\bmin(?:utos?)?\b/i.test(anchors.find((a) => a.key === 'rest')?.header || '') &&
        /^\d+([,.]\d+)?$/.test(data.rest)
      )
        data.rest += ' min'
      // Free notes and arbitrary page text must never travel into a published draft.
      data.note = ''
      rows.push(fields.map((k) => data[k] || ''))
      pdf.rowPages.push(line.page)
      pdf.origins.push('Pág. ' + line.page + ' · ' + text)
      lastFont = items[0].font
      lastPage = i
      lastIndex = rows.length - 1
    }
    if (before === rows.length) pdf.empty.push(i + 1)
  }
  if (!pdf.lines.length && !options.inspect)
    throw Error(
      'PDF sem texto selecionável. Para fichas digitalizadas, reconheça o texto antes de importar.',
    )
  if (rows.length === 1 && !options.inspect)
    throw Error(
      'Nenhuma série reconhecida. Use uma tabela com Exercício, Séries e Repetições ou linhas como “Rosca direta 3 x 12”.',
    )
  return { name: 'Ficha em PDF', rows, pdf }
}
