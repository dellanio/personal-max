// Optional loopback-only reader for browsers without local-file support.
// No dependencies, directory listings, uploads, persistence or access to opinions.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { join, extname } from 'node:path'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.mp4': 'video/mp4',
  '.webp': 'image/webp',
}
const resources = [
  'index.html',
  'review.css',
  'review.js',
  'mark.svg',
  'creditos.txt',
  'origem.txt',
  'LEIA-ME.txt',
]
export function createReviewServer() {
  return createServer(async (req, res) => {
    const stop = (code) => res.writeHead(code).end()
    if (req.headers.host !== '127.0.0.1:' + req.socket.localPort) return stop(403)
    if (!['GET', 'HEAD'].includes(req.method)) return stop(405)
    const name = req.url === '/' ? 'index.html' : req.url.slice(1)
    if (!resources.includes(name) && !/^media\/[\w-]+\.(mp4|webp)$/.test(name)) return stop(404)
    try {
      const data = await readFile(join(import.meta.dirname, name))
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Cache-Control', 'no-store')
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; font-src 'self' data:; connect-src 'none'; frame-ancestors 'none'; base-uri 'none'",
      )
      res.setHeader('Content-Type', types[extname(name)])
      res.setHeader('Accept-Ranges', 'bytes')
      const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
      const start = Number(range?.[1] || 0)
      const end = Math.min(Number(range?.[2] || data.length - 1), data.length - 1)
      if (start > end) {
        res.setHeader('Content-Range', 'bytes */' + data.length)
        return stop(416)
      }
      if (range) res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + data.length)
      res.setHeader('Content-Length', end - start + 1)
      res.writeHead(range ? 206 : 200)
      res.end(req.method === 'HEAD' ? undefined : data.subarray(start, end + 1))
    } catch {
      stop(404)
    }
  })
}
if (import.meta.main) {
  createReviewServer().listen(5189, '127.0.0.1', () => {
    console.log('Revisão local em http://127.0.0.1:5189/ · Ctrl+C para encerrar.')
  })
}
