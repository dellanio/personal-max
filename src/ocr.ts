import type { TextRun } from './pdfTable.ts'
export type Scan = { page: number; confidence: number; runs: TextRun[] }
export type Origin = Pick<Scan, 'page' | 'confidence'>
export const maxPixels = 4000000
export function ocrScale(width: number, height: number) {
  if (!Number.isFinite(width * height) || width < 1 || height < 1)
    throw Error('PDF com dimensões inválidas.')
  return Math.min(3, Math.sqrt(maxPixels / (width * height)), 8192 / width, 8192 / height)
}
// Keep the original word coordinates for tabular PDFs. Words on a slightly
// rotated baseline share the engine's line number, even with different tops.
export function ocrWords(tsv: string, page: number): Scan {
  if (tsv.length > 2000000) throw Error('PDF muito extenso. Divida a ficha em arquivos menores.')
  const lines = new Map<string, number>(),
    runs: TextRun[] = []
  let confidence = 100
  for (const line of tsv.split('\n')) {
    const values = line.split('\t')
    if (values[0] !== '5' || values.length < 12) continue
    const text = values[11].trim()
    if (!text) continue
    const x = Number(values[6]),
      top = Number(values[7]),
      size = Number(values[9]),
      score = Number(values[10])
    if (![x, top, size, score].every(Number.isFinite)) continue
    const id = values.slice(1, 5).join('.')
    if (!lines.has(id)) lines.set(id, -top / 3)
    confidence = Math.min(confidence, Math.max(0, Math.floor(score)))
    runs.push({ text, x: x / 3, y: lines.get(id)!, size: size / 3, font: 'ocr' })
  }
  return { page, confidence: runs.length ? confidence : 0, runs }
}
