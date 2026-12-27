import type { Express, Request } from 'express'
import type { DatabaseSync } from 'node:sqlite'
import sharp from 'sharp'
import multer from 'multer'
import { z } from 'zod'
import { randomUUID } from 'node:crypto'
import { photoKey, type openVault } from './vault.ts'
import { poses } from '../src/photos.ts'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024, files: 1, fields: 2, fieldSize: 128 },
})
const version = z.strictObject({ version: z.uuid() })
const permission = z.strictObject({
  authorized: z.literal('yes'),
  previous: z.union([z.literal(''), z.uuid()]),
})
const mode = z.enum(poses)
export function progressPhotos(
  app: Express,
  db: DatabaseSync,
  vault: ReturnType<typeof openVault>,
  base: string,
  studentOwner: (req: Request) => string,
  fail: (status: number, message: string) => never,
) {
  const path = base + '/:id/photos/:pose'
  const changed = 'A foto mudou em outra aba. Reabra a avaliação.'
  const check = (req: Request) => {
    const uid = studentOwner(req),
      pose = mode.parse(req.params.pose),
      student = String(req.params.student),
      aid = String(req.params.id)
    if (
      !db.prepare('SELECT 1 FROM assessments WHERE owner=? AND student=? AND id=?').get(uid, student, aid)
    )
      fail(404, 'Avaliação indisponível.')
    return [uid, student, aid, pose] as const
  }
  const condition = ' WHERE owner=? AND student=? AND assessment=? AND pose=?'
  app.get(path, (req, res) => {
    const keys = check(req)
    const row = db.prepare('SELECT content,version FROM assessment_photos' + condition).get(...keys)
    if (!row || row.version !== req.query.v) return fail(404, 'Foto indisponível.')
    const data = vault.unseal(row.content as Uint8Array, photoKey(...keys, String(row.version)))
    res
      .set({
        'Cross-Origin-Resource-Policy': 'same-origin',
        'Content-Disposition': 'inline',
        'Cache-Control': 'no-store',
      })
      .type('image/webp')
      .end(data)
  })
  app.post(
    path,
    (req, _res, next) => {
      check(req)
      next()
    },
    upload.single('photo'),
    async (req, res) => {
      const input = permission.parse(req.body)
      if (!req.file) return fail(400, 'Escolha uma foto.')
      let content: Buffer
      try {
        const image = sharp(req.file.buffer, { limitInputPixels: 30000000, failOn: 'error' })
        const info = await image.metadata()
        if (!['jpeg', 'png', 'webp'].includes(info.format) || (info.pages || 1) > 1) throw Error()
        // Fresh encoding strips EXIF, coordinates, thumbnails and original filename.
        content = await image
          .rotate()
          .resize(1100, 1400, { fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 84 })
          .toBuffer()
      } catch {
        return fail(400, 'Use JPG, PNG ou WebP de até 6 MB e 30 megapixels.')
      }
      // Check the account and optimistic version again after the asynchronous conversion.
      const keys = check(req)
      const stored = db.prepare('SELECT version FROM assessment_photos' + condition).get(...keys)
      if ((stored?.version || '') !== input.previous) return fail(409, changed)
      const version = randomUUID(),
        authorized = new Date().toISOString()
      db.prepare(
        `INSERT INTO assessment_photos(owner,student,assessment,pose,version,authorized,content)
      VALUES(?,?,?,?,?,?,?) ON CONFLICT(owner,student,assessment,pose)
      DO UPDATE SET version=excluded.version, authorized=excluded.authorized,content=excluded.content`,
      ).run(...keys, version, authorized, vault.seal(content, photoKey(...keys, version)))
      res.json({ version, authorized })
    },
  )
  app.delete(path, (req, res) => {
    const keys = check(req)
    if (
      !db
        .prepare('DELETE FROM assessment_photos' + condition + ' AND version=?')
        .run(...keys, version.parse(req.body).version).changes
    )
      return fail(409, changed)
    res.json({})
  })
}
