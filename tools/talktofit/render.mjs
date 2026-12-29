// Render and validate both bodies in Chromium, including the two real WebP fallback views.
// Without --write this is read-only. Existing previews are never silently replaced.
import assert from 'node:assert/strict'
import { existsSync, writeFileSync } from 'node:fs'
import { once } from 'node:events'
import { resolve } from 'node:path'
import express from 'express'
import { chromium } from 'playwright'
import { build } from 'vite'
import { assertFraming } from './framing.mjs'
import { motionBase, models } from '../../src/motion/files.ts'
import { candidates } from './source.mjs'

const ids = process.argv.slice(2).filter((s) => !s.startsWith('--'))
const list = ids.length ? ids : [...candidates.keys()]
const write = process.argv.includes('--write')
const web = express()
const result = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  build: { write: false, lib: { entry: resolve('src/motion/player/index.ts'), formats: ['es'] } },
})
const js = result[0].output.find((chunk) => chunk.isEntry).code
web.use(motionBase, express.static('public' + motionBase))
web.get('/player.js', (_, res) => res.type('js').send(js))
web.get('/', (_, res) =>
  res.send('<link rel="icon" href="data:,"><canvas style="width:600px;height:460px"></canvas>'),
)
const server = web.listen(0, '127.0.0.1')
await once(server, 'listening')
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url() + ' ' + r.status())
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('http://127.0.0.1:' + server.address().port)
  await page.evaluate(async (data) => {
    const { ExercisePlayer } = await import('/player.js')
    const canvas = document.querySelector('canvas')
    window.player = new ExercisePlayer(canvas, { data, accent: 0xfa571e, background: 0xf1f4f7 })
    window.player.pause()
  }, motionBase)
  let done = 0
  for (const id of list) {
    assert.ok(candidates.has(id), id)
    const images = await page.evaluate(
      async ({ id, models }) => {
        const player = window.player
        const { info } = await player.library.movement(id)
        const tick = () => new Promise((resolve) => requestAnimationFrame(resolve))
        const out = []
        for (const [index, model] of models.entries()) {
          await player.load(
            id,
            model,
            info.muscles.map((m) => m.share),
          )
          if (player.frames !== info.frames || player.fps !== info.fps)
            throw Error('Duração inválida ' + id)
          const skin = player.loaded.skin
          const first = skin.points.slice()
          // Cycles, unilateral motions and static holds have different phase timings.
          let peak = -1,
            frame = 0
          for (let sample = 1; sample <= 12; sample++) {
            const next = Math.floor(((info.frames - 1) * sample) / 12)
            skin.pose(next)
            let sum = 0
            for (let i = 0; i < first.length; i += 13) sum += (first[i] - skin.points[i]) ** 2
            if (!Number.isFinite(sum)) throw Error('Vértice inválido em ' + id + ' ' + model)
            if (sum > peak) {
              frame = next
              peak = sum
            }
          }
          // Each teaching comparison has its own path, timing or joint offsets.
          for (const mistake of info.mistakes) {
            skin.pose(frame, { [mistake.id]: 1 })
            for (const array of [skin.points, skin.normals, skin.ends, skin.places]) {
              for (let i = 0; i < array.length; i++) {
                if (!Number.isFinite(array[i]))
                  throw Error('Comparação inválida em ' + [id, model, mistake.id].join('/'))
              }
            }
          }
          const fallback = Number(id.slice(3)) % 2 === index
          // Static holds need a second angle. Keep both views from the same body.
          for (const n of fallback ? [0, 1] : [1]) {
            player.seek(n === 0 ? 0 : frame)
            if (n === 1 && (peak * 13) / first.length < 0.0007) player.turn(Math.PI / 5, 1.13)
            await tick()
            const img = player.canvas.toDataURL('image/webp', 0.86)
            if (img.length < 1700 || !img.startsWith('data:image/webp;base64,'))
              throw Error('Quadro vazio em ' + id + ' ' + model)
            if (fallback) out.push(img.split(',')[1])
          }
        }
        return out
      },
      { id, models },
    )
    assert.ok(images.length === 2 && images[0] !== images[1], 'Vistas repetidas em ' + id)
    const views = images.map((image, i) => ({
      file: 'public' + motionBase + '/' + id + (i ? '-2' : '') + '.webp',
      bytes: Buffer.from(image, 'base64'),
    }))
    for (const { file, bytes } of views) await assertFraming(bytes, file)
    if (write)
      for (const { file, bytes } of views) if (!existsSync(file)) writeFileSync(file, bytes, { flag: 'wx' })
    if (++done % 25 === 0 || done === list.length) console.log(done + '/' + list.length + ' · ' + id)
    assert.deepEqual(errors, [])
  }
  await page.evaluate(() => window.player.dispose())
} finally {
  await browser?.close()
  server.close()
}
