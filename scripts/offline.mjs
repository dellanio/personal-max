import { cpSync, readdirSync, writeFileSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
// PDF text extraction uses its own fallback fonts, outside the student's offline cache.
cpSync('node_modules/pdfjs-dist/standard_fonts', 'dist/pdf-fonts', { recursive: true })
cpSync('node_modules/tesseract.js-core/LICENSE', 'dist/ocr-apache-2.0.txt')
// Regenerate the worker whenever a new build changes the cached application shell.
const manifest = JSON.parse(readFileSync('dist/.vite/manifest.json', 'utf8'))
const viewer = manifest['src/motion/player/index.ts']
const viewerFiles = viewer
  ? [
      viewer.file,
      ...(viewer.imports || [])
        .map((key) => manifest[key])
        .filter((chunk) => chunk.name === 'motion-core')
        .map((chunk) => chunk.file),
    ]
  : []
const motion = viewer
  ? readdirSync('dist/motion/v1')
      .sort()
      .map((f) => '/motion/v1/' + f)
  : []
const assets = readdirSync('dist/assets')
  .filter(
    (f) =>
      !f.endsWith('.gz') &&
      !viewerFiles.includes('assets/' + f) &&
      !/^(ocr\.worker|tesseract-core-lstm\.wasm|Portal|Trainer|Nutrition|FieldTest|planilha\.worker|readPdf|pdf\.worker\.min)-/.test(
        f,
      ) &&
      (!f.endsWith('.woff2') || f.includes('-latin-')),
  )
  .map((f) => '/assets/' + f)
const released = readdirSync('dist/media')
  .filter((file) => /^[\w-]+-v\d+(-2)?\.(webp|mp4)$/.test(file))
  .sort()
const worker = readFileSync('public/sw.js', 'utf8')
  .replace('__RELEASED_MEDIA__', released.join(' '))
  .replace('__MOTION_FILES__', motion.join(' '))
  .replace('__MOTION_VIEWER__', viewerFiles.map((name) => '/' + name).join(' '))
const version = createHash('sha256')
  .update(assets.join())
  .update(worker)
  .update(readFileSync('dist/index.html'))
  .digest('hex')
  .slice(0, 12)
writeFileSync('dist/offline.json', JSON.stringify(assets))
writeFileSync('dist/sw.js', worker.replaceAll('__BUILD__', version))

// Preload only the static graph of the student screen. Keep the trainer, PDF generation and imports lazy.
const entry = manifest['index.html']
const linked = new Set([entry.file, ...(entry.css || [])])
const head = []
function include(key) {
  const chunk = manifest[key]
  if (linked.has(chunk.file)) return
  linked.add(chunk.file)
  head.push('<link rel="modulepreload" crossorigin href="/' + chunk.file + '">')
  for (const css of chunk.css || []) {
    if (!linked.has(css)) head.push('<link rel="stylesheet" crossorigin href="/' + css + '">')
    linked.add(css)
  }
  for (const dep of chunk.imports || []) include(dep)
}
include('src/Student.tsx')
const html = readFileSync('dist/index.html', 'utf8')
writeFileSync('dist/student.html', html.replace('</head>', head.join('\n') + '</head>'))
for (const file of readdirSync('dist/assets')) {
  if (!/\.(js|css|mjs)$/.test(file)) continue
  const path = 'dist/assets/' + file
  writeFileSync(path + '.gz', gzipSync(readFileSync(path), { level: 9 }))
}
