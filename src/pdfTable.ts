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
  linePages: number[]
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
const measurement = /^(?:carga|peso|load|descanso|intervalo|pausa|recupera[çc][ãa]o|rest)\b/i
function header(items: TextRun[]): Anchor[] {
  // A unidade pode ser outra palavra no TSV ou vir junto do título. Mantenha
  // a coluna mesmo que a unidade não seja compatível com a ficha.
  const titles = items.map((r) => r.text)
  const match = columns(titles.map((title) => title.match(measurement)?.[0] ?? title))
  const keys = fields.filter((k) => match[k] >= 0).sort((a, b) => match[a] - match[b])
  return keys.map((key, i) => {
    const start = match[key]
    const end = i + 1 < keys.length ? match[keys[i + 1]] : titles.length
    return { key, x: items[start].x, header: titles.slice(start, end).join(' ') }
  })
}

function withUnit(value: string, anchor: Anchor, needsUnit: boolean) {
  const numeric = /^\d+([,.]\d+)?$/.test(value)
  const unit = anchor.header
    .replace(measurement, '')
    .trim()
    .replace(/^em\s+/i, '')
    .replace(/[()[\]]/g, '')
    .trim()
    .toLowerCase()
  if (!unit && (!needsUnit || !numeric)) return value
  if (anchor.key === 'load') {
    if (/^(?:kg|kilos?|quilos?)$/.test(unit)) return value
  } else {
    if (/^(?:s|segs?\.?|segundos?)$/.test(unit)) return value
    if (/^min(?:utos?)?\.?$/.test(unit)) return numeric ? value + ' min' : value
    if (/^mm[: ]ss$/.test(unit) && value.includes(':')) return value
  }
  // A tabela de saída usa kg e segundos. Preserve a dúvida no campo editável
  // para que a validação bloqueie a gravação até uma correção explícita.
  return value + ' (' + (unit || '?') + ')'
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
  options: { inspect?: boolean } = {},
  firstPage = 1,
): Table & { pdf: PdfSource } {
  const rows: string[][] = [fields.map((k) => headers[k])]
  const pdf: PdfSource = {
    pages: pages.length,
    empty: [],
    lines: [],
    linePages: [],
    origins: [],
    rowPages: [],
    scans: [],
  }
  let group = 'Treino importado',
    anchors: Anchor[] = []
  let lastFont = '',
    lastIndex = -1,
    own = false,
    lastPage = 0
  const column = (k: Field) => fields.indexOf(k)
  for (const [i, page] of pages.entries()) {
    const before = rows.length
    lastIndex = -1
    for (const line of groupLines(page, i + firstPage)) {
      const { text, items } = line
      if (!text || text.length > 3000) continue
      if (pdf.lines.length > 3000) throw Error('PDF muito extenso. Importe menos páginas por vez.')
      pdf.linePages.push(line.page)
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
          items[0].font !== 'ocr' &&
          anchors.length === 5 &&
          anchors.every((a, j) => a.header === ['Exercício', 'Séries', 'Reps', 'Carga (kg)', 'Descanso'][j])
        continue
      }
      let data = cells(line, anchors)
      let inlineKg = false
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
        // The compact grammar only captures a load followed by “kg”.
        inlineKg = !!inline.load
      }
      for (const key of ['load', 'rest'] as const) {
        const value = data[key]
        if (!value || /^[-–—]$/.test(value)) continue
        const anchor = anchors.find((a) => a.key === key) ?? { key, x: 0, header: '' }
        const needsUnit = items[0].font === 'ocr' && !(key === 'load' && inlineKg)
        data[key] = withUnit(value, anchor, needsUnit)
      }
      const exercise = removeIndex(data.exercise || '')
      if (!exercise || !/[a-zá-ú]/i.test(exercise)) continue
      if (rows.length > 500) throw Error('Importe até 500 exercícios por arquivo.')
      data.exercise = exercise
      data.title = data.title || group
      if (data.load && /^[-–—]$/.test(data.load)) data.load = ''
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

// Never reparse a native continuation with an OCR page's title, coordinates or
// column anchors. A scanned page is parsed once and inserted in document order.
export function mergeScans(native: Table & { pdf: PdfSource }, scans: Scan[]) {
  const original = native.pdf
  const pdf: PdfSource = {
    pages: original.pages,
    empty: [],
    origins: [],
    lines: [],
    linePages: [],
    rowPages: [],
    scans: [],
  }
  const rows = [native.rows[0]]
  for (let n = 1; n <= original.pages; n++) {
    const scan = original.empty.includes(n) && scans.find((s) => s.page === n)
    const source = scan ? parsePdfPages([scan.runs], { inspect: true }, n) : native
    if (scan) pdf.scans.push(scan)
    const before = rows.length
    source.pdf.rowPages.forEach((page, i) => {
      if (page !== n) return
      pdf.rowPages.push(n)
      rows.push(source.rows[i + 1])
      pdf.origins.push(source.pdf.origins[i])
    })
    if (rows.length > 501) throw Error('Importe até 500 exercícios por arquivo.')
    if (rows.length === before) pdf.empty.push(n)
    for (const part of scan ? [original, source.pdf] : [original]) {
      part.linePages.forEach((page, i) => {
        if (page === n) {
          pdf.linePages.push(n)
          pdf.lines.push(part.lines[i])
        }
      })
    }
    if (pdf.lines.length > 3000) throw Error('PDF muito extenso. Importe menos páginas por vez.')
  }
  return { name: native.name, rows, pdf }
}
