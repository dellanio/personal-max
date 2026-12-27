import { cpSync, readdirSync, writeFileSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
// PDF text extraction uses its own fallback fonts, outside the student's offline cache.
cpSync('node_modules/pdfjs-dist/standard_fonts', 'dist/pdf-fonts', { recursive: true })
// Regenerate the worker whenever a new build changes the cached application shell.
const assets = readdirSync('dist/assets')
  .filter(
    (f) =>
      !/^(Trainer|planilha\.worker|readPdf|pdf\.worker\.min)-/.test(f) &&
      (!f.endsWith('.woff2') || f.includes('-latin-')),
  )
  .map((f) => '/assets/' + f)
const worker = readFileSync('public/sw.js', 'utf8')
const version = createHash('sha256')
  .update(assets.join())
  .update(worker)
  .update(readFileSync('dist/index.html'))
  .digest('hex')
  .slice(0, 12)
writeFileSync('dist/offline.json', JSON.stringify(assets))
writeFileSync('dist/sw.js', worker.replaceAll('__BUILD__', version))
