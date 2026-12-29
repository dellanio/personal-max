import { getDocument, GlobalWorkerOptions, type PDFPageProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import core from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url'
import language from '@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz?url'
import { parsePdfPages, type TextRun } from './pdfTable'
import { maxPixels, ocrScale, ocrWords, type Scan } from './ocr'
GlobalWorkerOptions.workerSrc = workerUrl
type Options = {
  signal?: AbortSignal
  selected?: number[]
  previous?: Scan[]
  progress?: (page: number, index: number, total: number) => void
}
const invalid = 'Não foi possível ler esta página com OCR. Confira a conexão e tente novamente.'
async function recognize(page: PDFPageProxy, number: number, signal: AbortSignal): Promise<Scan> {
  signal.throwIfAborted()
  const { width, height } = page.getViewport({ scale: 1 })
  const viewport = page.getViewport({ scale: ocrScale(width, height) })
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.floor(viewport.width))
  canvas.height = Math.max(1, Math.floor(viewport.height))
  if (canvas.width * canvas.height > maxPixels) throw Error('PDF acima do limite de pixels.')
  const job = page.render({ canvas, viewport, background: 'white' })
  const cancel = () => job.cancel()
  signal.addEventListener('abort', cancel, { once: true })
  let image: Blob
  try {
    await job.promise
    image = await new Promise<Blob>((ok, fail) =>
      canvas.toBlob((b) => (b ? ok(b) : fail(Error(invalid))), 'image/png'),
    )
  } finally {
    signal.removeEventListener('abort', cancel)
    canvas.width = canvas.height = 0
  }
  signal.throwIfAborted()
  const engine = new Worker(new URL('./ocr.worker.ts', import.meta.url))
  try {
    const tsv = await new Promise<string>((resolve, reject) => {
      const abort = () => reject(signal.reason)
      signal.addEventListener('abort', abort, { once: true })
      engine.onerror = () => reject(Error(invalid))
      engine.onmessage = ({ data }) => {
        signal.removeEventListener('abort', abort)
        if (typeof data.tsv !== 'string') reject(Error(invalid))
        else resolve(data.tsv)
      }
      engine.postMessage({ core, language, image })
    })
    return ocrWords(tsv, number)
  } finally {
    engine.terminate()
  }
}
export async function readPdf(file: File, options: Options = {}) {
  if (file.size > 5 * 1024 * 1024) throw Error('Escolha um arquivo de até 5 MB.')
  const selected = new Set(options.selected)
  const lifetime = new AbortController()
  const signal = options.signal ? AbortSignal.any([lifetime.signal, options.signal]) : lifetime.signal
  const data = new Uint8Array(await file.arrayBuffer())
  signal.throwIfAborted()
  const task = getDocument({
    data,
    disableFontFace: true,
    useSystemFonts: true,
    standardFontDataUrl: new URL('/pdf-fonts/', location.origin).href,
    useWasm: false,
    stopAtErrors: true,
    maxImageSize: maxPixels,
    canvasMaxAreaInBytes: maxPixels * 4,
  })
  let timer = 0
  const arm = () => {
    clearTimeout(timer)
    timer = window.setTimeout(() => lifetime.abort(), 20000)
  }
  arm()
  // Destroying the PDF worker can leave the document promise pending between
  // Ready and GetDoc. Settle our own wait before releasing the transport.
  let cancel!: () => void
  const interrupted = new Promise<never>((_, reject) => {
    cancel = () => reject(signal.reason)
  })
  const watch = <T>(reading: Promise<T>) => Promise.race([reading, interrupted])
  signal.addEventListener('abort', cancel, { once: true })
  try {
    const doc = await watch(task.promise)
    if (doc.numPages > 20) throw Error('Use um PDF com até 20 páginas.')
    const pages: TextRun[][] = []
    let total = 0
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await watch(doc.getPage(i))
      try {
        const content = await watch(page.getTextContent())
        const runs: TextRun[] = []
        for (const item of content.items) {
          if (!('str' in item) || !item.str.trim()) continue
          total += item.str.length
          if (total > 150000) throw Error('PDF muito extenso. Divida a ficha em arquivos menores.')
          runs.push({
            text: item.str.trim(),
            x: item.transform[4],
            y: item.transform[5],
            size: item.height,
            font: item.fontName,
          })
        }
        pages.push(runs)
      } finally {
        page.cleanup()
      }
    }
    const native = parsePdfPages(pages, { inspect: true })
    if (!selected.size) return [native]
    const candidates = native.pdf!.empty
    const scans: Scan[] = []
    const todo = candidates.filter((n) => selected.has(n))
    for (const number of candidates) {
      let scan = options.previous?.find((s) => s.page === number)
      if (!scan && selected.has(number)) {
        signal.throwIfAborted()
        arm()
        options.progress?.(number, todo.indexOf(number) + 1, todo.length)
        const page = await watch(doc.getPage(number))
        try {
          scan = await watch(recognize(page, number, signal))
        } finally {
          page.cleanup()
        }
      }
      if (!scan) continue
      signal.throwIfAborted()
      total += scan.runs.reduce((n, r) => n + r.text.length, 0)
      if (total > 150000) throw Error('PDF muito extenso. Divida a ficha em arquivos menores.')
      pages[number - 1] = scan.runs
      scans.push(scan)
    }
    return [parsePdfPages(pages, { inspect: true, scans })]
  } catch (e) {
    if (options.signal?.aborted) throw options.signal.reason
    if (lifetime.signal.aborted)
      throw Error('O tempo de leitura terminou. Tente menos páginas ou um PDF menor.')
    if (e instanceof Error && e.name === 'PasswordException')
      throw Error('O PDF exige senha. Use uma cópia sem proteção.')
    if (
      e instanceof Error &&
      e.name === 'Error' &&
      /^(Use um PDF|PDF |Importe |Nenhuma |Não foi possível ler)/.test(e.message)
    )
      throw e
    throw Error('Não foi possível extrair o texto. Verifique o arquivo e tente um PDF menor.')
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', cancel)
    await task.destroy().catch(() => {})
  }
}
