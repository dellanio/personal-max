import * as XLSX from '@e965/xlsx'
import Papa from 'papaparse'

export type Table = { name: string; rows: string[][]; pdf?: import('./pdfTable.ts').PdfSource }
const limit = 500,
  columns = 40
const bounds = 'Use até 500 linhas e 40 colunas por aba.'
function check(rows: string[][]) {
  if (rows.length > limit || rows.some((r) => r.length > columns)) throw Error(bounds)
  if (rows.some((r) => r.some((c) => c.length > 2000)))
    throw Error('Uma célula tem mais de 2.000 caracteres.')
  return rows
}
// Bound XLSX expansion before handing the file to the decoder.
function checkArchive(bytes: Uint8Array) {
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const invalid = 'Arquivo Excel inválido ou danificado.'
  let p = bytes.length - 22
  for (; p >= Math.max(0, bytes.length - 65557); p--) if (data.getUint32(p, true) === 0x06054b50) break
  if (p < 0 || data.getUint32(p, true) !== 0x06054b50) throw Error(invalid)
  let offset = data.getUint32(p + 16, true),
    total = 0
  const entries = data.getUint16(p + 10, true)
  for (let i = 0; i < entries; i++) {
    if (offset + 46 > p || data.getUint32(offset, true) !== 0x02014b50) throw Error(invalid)
    total += data.getUint32(offset + 24, true)
    if (total > 32 * 1024 * 1024 || entries > 1024)
      throw Error('Planilha muito complexa. Exporte a aba desejada como CSV.')
    offset +=
      46 +
      data.getUint16(offset + 28, true) +
      data.getUint16(offset + 30, true) +
      data.getUint16(offset + 32, true)
  }
}
export function readWorkbook(name: string, bytes: Uint8Array): Table[] {
  if (!bytes.length || bytes.length > 5 * 1024 * 1024)
    throw Error('Selecione um arquivo com conteúdo e até 5 MB.')
  const ext = name.split('.').pop()?.toLowerCase()
  if (ext === 'csv' || ext === 'tsv') {
    let text = ''
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    } catch {
      text = new TextDecoder('windows-1252').decode(bytes)
    }
    if (text.includes('\0')) throw Error('Salve o texto em UTF-8 antes de importar.')
    const result = Papa.parse<string[]>(text.replace(/^sep=[;,\t]\r?\n/i, ''), {
      delimitersToGuess: [';', ',', '\t'],
      delimiter: ext === 'tsv' ? '\t' : '',
      preview: limit + 1,
    })
    if (result.errors.some((e) => e.type === 'Quotes'))
      throw Error('Confira as aspas e os separadores do CSV.')
    const rows = result.data.map((row) => row.map((cell) => cell.trim()))
    while (rows.length && !rows.at(-1)?.some(Boolean)) rows.pop()
    if (!rows.length || result.meta.truncated) throw Error('Arquivo vazio ou acima de 500 linhas.')
    return [{ name: 'Treinos', rows: check(rows) }]
  }
  if (ext === 'xlsx') checkArchive(bytes)
  else if (ext !== 'xls' || bytes[0] !== 0xd0 || bytes[1] !== 0xcf)
    throw Error('Use um arquivo XLSX, XLS, CSV ou TSV válido.')
  let book: XLSX.WorkBook
  try {
    book = XLSX.read(bytes, {
      type: 'array',
      dense: true,
      sheetRows: limit + 1,
      cellFormula: true,
      cellHTML: false,
      cellNF: true,
    })
  } catch {
    throw Error('Não foi possível ler a planilha. Confira o formato e remova a senha.')
  }
  if (book.SheetNames.length > 20) throw Error('Use no máximo 20 abas.')
  const tables: Table[] = []
  for (const [i, title] of book.SheetNames.entries()) {
    const sheet = book.Sheets[title]
    if (!sheet?.['!ref'] || book.Workbook?.Sheets?.[i]?.Hidden) continue
    const { e } = XLSX.utils.decode_range(sheet['!fullref'] || sheet['!ref'])
    if (e.r >= limit || e.c >= columns) throw Error(bounds)
    const rows = Array.from({ length: e.r + 1 }, (_, r) =>
      Array.from({ length: e.c + 1 }, (_, c) => {
        const cell = sheet['!data']?.[r]?.[c]
        if (cell?.f || cell?.F || cell?.t === 'e')
          throw Error(
            'Há fórmula ou erro em ' +
              title +
              '!' +
              XLSX.utils.encode_cell({ r, c }) +
              '. Cole somente valores para revisar.',
          )
        if (!cell || cell.v == null) return ''
        if (cell.t === 'n' && cell.z && XLSX.SSF.is_date(String(cell.z))) return String(cell.w ?? cell.v)
        return String(cell.v).trim()
      }),
    )
    if (rows.some((r) => r.some(Boolean))) tables.push({ name: title, rows: check(rows) })
  }
  if (!tables.length) throw Error('Nenhuma aba visível com dados.')
  return tables
}
