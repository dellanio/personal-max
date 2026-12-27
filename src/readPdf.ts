import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { parsePdfPages, type TextRun } from './pdfTable'
GlobalWorkerOptions.workerSrc = workerUrl
export async function readPdf(file: File) {
  const task = getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    disableFontFace: true,
    useSystemFonts: true,
    standardFontDataUrl: new URL('/pdf-fonts/', location.origin).href,
    useWasm: false,
    stopAtErrors: true,
  })
  const timer = window.setTimeout(() => void task.destroy(), 20000)
  try {
    const doc = await task.promise
    if (doc.numPages > 20) throw Error('Use um PDF com até 20 páginas.')
    const pages: TextRun[][] = []
    let total = 0
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i)
      const content = await page.getTextContent()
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
      page.cleanup()
    }
    return [parsePdfPages(pages)]
  } catch (e) {
    if (e instanceof Error && e.name === 'PasswordException')
      throw Error('O PDF exige senha. Use uma cópia sem proteção.')
    if (e instanceof Error && e.name === 'Error' && /^(Use um PDF|PDF |Importe |Nenhuma )/.test(e.message))
      throw e
    throw Error('Não foi possível extrair o texto. Verifique o arquivo e tente um PDF menor.')
  } finally {
    clearTimeout(timer)
    await task.destroy()
  }
}
