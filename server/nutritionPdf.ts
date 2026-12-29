import { createConnection } from 'node:net'
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads'

export const maxPdfBytes = 5 * 1024 * 1024

// Restrict the first release to a single revision, a plain cross-reference
// table and no compressed object dictionaries. Decode escaped PDF names too.
async function passivePdf(bytes: Uint8Array) {
  if (!bytes.length || bytes.length > maxPdfBytes) return false
  const source = Buffer.from(bytes).toString('latin1')
  const end = /startxref\s+(\d{1,8})\s+%%EOF[\t\r\n ]*$/.exec(source.slice(-1024))
  if (
    !/^%PDF-(?:1\.[0-7]|2\.0)[\r\n]/.test(source) ||
    !end ||
    !source.startsWith('xref', Number(end[1])) ||
    source.indexOf('%%EOF') !== source.lastIndexOf('%%EOF')
  )
    return false
  const names = source.replace(/#([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
  if (
    /\/(?:AA|JS|JavaScript|Launch|URI|RichMedia|Movie|Sound|XFA|AcroForm|Annots|EmbeddedFile|EmbeddedFiles|Filespec|EF|GoToR|GoToE|SubmitForm|ImportData|Rendition|Encrypt|ObjStm|XRef|XRefStm|Prev|Action|FileAttachment|Collection|3D)(?=[\x00\t\n\f\r ()<>[\]{}/%]|$)/.test(
      names,
    )
  )
    return false
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const task = getDocument({
    data: bytes,
    stopAtErrors: true,
    verbosity: 0,
    useSystemFonts: false,
    useWasm: false,
    disableFontFace: true,
    maxImageSize: 12_000_000,
  })
  try {
    const doc = await task.promise
    if (
      doc.numPages < 1 ||
      doc.numPages > 30 ||
      (await doc.getJSActions()) ||
      (await doc.getAttachments()) ||
      (await doc.getFieldObjects())
    )
      return false
    // A static initial page destination is standard in jsPDF exports.
    const action = await doc.getOpenAction()
    if (action && (!action.has('dest') || action.size !== 1)) return false
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i)
      if ((await page.getAnnotations()).length || (await page.getJSActions())) return false
      await page.getOperatorList()
      page.cleanup()
    }
    return true
  } finally {
    await task.destroy()
  }
}
if (!isMainThread && parentPort) {
  const port = parentPort
  passivePdf(workerData).then(
    (value) => port.postMessage(value),
    () => port.postMessage(false),
  )
}

// A slow or malformed file must not block the workout server's event loop.
export function validatePdf(input: Buffer) {
  return new Promise<boolean>((resolve) => {
    const worker = new Worker(new URL(import.meta.url), {
      workerData: input,
      resourceLimits: { maxOldGenerationSizeMb: 160, maxYoungGenerationSizeMb: 32 },
    })
    const timeout = setTimeout(() => finish(false), 10000)
    function finish(ok: boolean) {
      clearTimeout(timeout)
      resolve(ok)
      void worker.terminate()
    }
    worker.once('error', () => finish(false))
    worker.once('exit', () => {
      clearTimeout(timeout)
      resolve(false)
    })
    worker.once('message', (value) => finish(value === true))
  })
}

type Verdict = 'clean' | 'infected' | 'unavailable'
export function scanPdf(input: Buffer): Promise<Verdict> {
  // Never take an address, port or URL from the request. No remote fallback.
  const port = process.env.NUTRITION_CLAMD_PORT || ''
  if (!/^[1-9]\d{0,4}$/.test(port) || Number(port) > 65535) return Promise.resolve('unavailable')
  return new Promise((resolve) => {
    const socket = createConnection({ host: '127.0.0.1', port: Number(port) })
    const timeout = setTimeout(() => finish('unavailable'), 10000)
    let reply = ''
    function finish(result: Verdict) {
      clearTimeout(timeout)
      socket.destroy()
      resolve(result)
    }
    socket.once('error', () => finish('unavailable'))
    socket.once('close', () => finish('unavailable'))
    socket.once('connect', () => {
      socket.write('zINSTREAM\0')
      for (let offset = 0; offset < input.length; offset += 65536) {
        const chunk = input.subarray(offset, offset + 65536)
        const size = Buffer.alloc(4)
        size.writeUInt32BE(chunk.length)
        socket.write(size)
        socket.write(chunk)
      }
      socket.write(Buffer.alloc(4))
    })
    socket.on('data', (chunk) => {
      reply += chunk.toString('latin1')
      if (reply.length > 512) finish('unavailable')
    })
    socket.once('end', () => {
      if (reply === 'stream: OK\0') finish('clean')
      else if (/^stream: [^\0\r\n]+ FOUND\0$/.test(reply)) finish('infected')
      else finish('unavailable')
    })
  })
}
