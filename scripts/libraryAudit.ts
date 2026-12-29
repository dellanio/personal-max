import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { promisify } from 'node:util'
import sharp from 'sharp'
import { validDate, validReviewer } from '../tools/review/decisions.ts'
import { alternatives, catalog, technique } from './libraryCandidates.ts'
import type { Exercise } from '../src/model.ts'

const exec = promisify(execFile)
const digest = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex')
type Approval = { by: string; date: string; signature: string }
type Source = {
  batch: number
  origin: string
  author: string
  license: string
  licenseUrl: string
  adaptation: string
  credit: string
  segment?: string
}
type Review = Source & {
  signature: string
  rights?: Approval
  coach?: Approval
  returned?: { rights?: Approval; coach?: Approval }
}
export type Inventory = {
  suspended?: string[]
  base: Record<string, { name: string; files: Record<string, string>; signature: string; credit: string }>
  changes: Record<string, Review>
}
// The v1.1 signature covers the exact historical credit. The upstream license
// applies to the JSON only. Correct the published notice without re-signing history.
export function publishedCredit(historical: string) {
  return historical.replace(
    'Free Exercise DB (Unlicense)',
    'Free Exercise DB (direitos das fotos pendentes)',
  )
}
const paths = (e: Exercise) => [e.image, e.video || e.secondImage || '']
const media = (dir: string, p: string) => {
  if (!/^\/media\/[\w-]+\.(webp|mp4)$/.test(p)) throw Error('caminho inválido')
  const file = join(dir, p)
  if (!lstatSync(file).isFile()) throw Error('arquivo inválido')
  return file
}
const hashFile = (dir: string, p: string) => digest(readFileSync(media(dir, p)))
// Exactly the substitutions presented for human review are in the signed scope.
export function reviewAlternatives(e: Exercise, entries: Exercise[]) {
  return alternatives(e, entries).map(({ id, name, equipment }) => ({ id, name, equipment }))
}
export function signature(
  e: Exercise,
  cue: ReturnType<typeof technique>,
  source: Source | string,
  dir: string,
  entries: Exercise[] = catalog,
) {
  const scope =
    typeof source === 'string'
      ? source
      : [
          source.batch,
          source.origin,
          source.author,
          source.license,
          source.licenseUrl,
          source.adaptation,
          source.credit,
          source.segment || '',
          reviewAlternatives(e, entries),
        ]
  return digest(
    JSON.stringify([
      Object.entries(e).sort(([a], [b]) => a.localeCompare(b)),
      // The 1.1 inventory captured family membership before pm001–pm330.
      // Each new association is bound to its own candidate's complete signature.
      typeof source === 'string'
        ? cue?.family
            .split(' ')
            .filter((id) => !/^pm\d{3}$/.test(id))
            .join(' ')
        : cue?.family,
      cue?.execution,
      cue?.mistake,
      scope,
      paths(e).map((p) => hashFile(dir, p)),
    ]),
  )
}

async function readClip(file: string) {
  const options = { timeout: 20000, maxBuffer: 524288 }
  const args = ['-v', 'error', '-protocol_whitelist', 'file', '-f', 'mov']
  const probe = await exec(
    'ffprobe',
    [...args, '-show_entries', 'stream=codec_name,codec_type:format=duration', '-of', 'json', file],
    options,
  )
  const { streams, format } = JSON.parse(probe.stdout)
  const issues: string[] = []
  if (streams.some((s: { codec_type: string }) => s.codec_type === 'audio')) issues.push('áudio presente')
  if (streams.length !== 1 || streams[0].codec_name !== 'h264') issues.push('exigir uma única faixa H.264')
  if (!(Number(format.duration) > 0 && Number(format.duration) <= 8)) issues.push('duração fora de 0 a 8 s')
  // Compare decoded frames too, so remuxing the same MP4 does not create another demo.
  const { stdout } = await exec(
    'ffmpeg',
    [
      ...args,
      '-xerror',
      '-threads',
      '1',
      '-i',
      file,
      '-map',
      '0:v:0',
      '-threads',
      '1',
      '-f',
      'hash',
      '-hash',
      'sha256',
      '-',
    ],
    options,
  )
  return { issues, hash: stdout.trim() }
}

const key = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
export const validApproval = (r: Approval | undefined, s: string) =>
  !!r && validReviewer(r.by) && r.signature === s && validDate(r.date)
export function isApproved(review: Review, signature = review.signature) {
  return (['coach', 'rights'] as const).every(
    (role) => validApproval(review[role], signature) && review.returned?.[role]?.signature !== signature,
  )
}
const url = (s: string) => /^https:\/\/[^\s/]+\//.test(s)

// The in-house renderer is versioned next to the app. Treat only its exact manifest
// and terms as local provenance, never resolve arbitrary paths from a review.
function hasSource(e: Exercise, review: Review, shots: Record<string, number[]>) {
  if (review.license !== 'LicenseRef-PersonalMax-Original') {
    return !e.illustrated && url(review.origin) && url(review.licenseUrl)
  }
  const times = shots[e.id]
  return (
    e.illustrated &&
    review.origin === 'tools/studio/shots.json#' + e.id &&
    review.licenseUrl === 'docs/biblioteca/ORIGINAIS.md' &&
    existsSync(review.licenseUrl) &&
    Array.isArray(times) &&
    times.length === (e.video ? 1 : 2) &&
    times.every((t) => Number.isFinite(t) && t >= 0 && t < 1) &&
    new Set(times).size === times.length
  )
}

export async function auditLibrary(
  entries: Exercise[],
  reviews: Inventory,
  publicDir: string,
  { candidate = false } = {},
) {
  const credits = new Set(readFileSync(join(publicDir, 'creditos.txt'), 'utf8').split(/\r?\n/))
  const shots = existsSync('tools/studio/shots.json')
    ? JSON.parse(readFileSync('tools/studio/shots.json', 'utf8'))
    : {}
  const issues: string[] = [],
    pending: string[] = []
  const names = new Set<string>(),
    ids = new Set<string>(),
    hashes = new Map<string, string>()
  const active = new Set(entries.map((e) => e.id))
  const hold = reviews.suspended ?? []
  const suspended = new Set(Array.isArray(hold) ? hold : [])
  if (
    !Array.isArray(hold) ||
    suspended.size !== hold.length ||
    hold.some((id) => !active.has(id) || !reviews.changes[id])
  )
    issues.push('Biblioteca: suspensão inválida. Use IDs únicos da expansão.')
  const byCategory: Record<string, number[]> = Object.create(null)
  const byEquipment: Record<string, number[]> = Object.create(null)
  const missing = new Set<string>()
  const damagedHistory = new Set<string>()
  let videos = 0,
    pairs = 0,
    approved = 0
  const decoded = new Map<string, Awaited<ReturnType<typeof readClip>>>()
  const files = [...new Set(entries.map((e) => e.video).filter(Boolean))]
  let index = 0
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      while (index < files.length) {
        const path = files[index++]
        try {
          decoded.set(path, await readClip(media(publicDir, path)))
        } catch {
          decoded.set(path, { issues: ['falha de decodificação de vídeo'], hash: '' })
        }
      }
    }),
  )

  for (const [id, old] of Object.entries(reviews.base)) {
    const before = issues.length
    if (!active.has(id)) issues.push(id + ': ID original removido')
    for (const [path, expected] of Object.entries(old.files)) {
      try {
        if (hashFile(publicDir, path) !== expected) issues.push(id + ': mídia original alterada ' + path)
      } catch {
        issues.push(id + ': mídia original ausente ' + path)
        missing.add(id)
      }
    }
    if (!credits.has(publishedCredit(old.credit))) issues.push(id + ': crédito original ausente')
    if (issues.length > before) damagedHistory.add(id)
  }
  for (const id of Object.keys(reviews.changes))
    if (!active.has(id)) issues.push(id + ': revisão sem cadastro')
  for (const e of entries) {
    const id = e.id,
      base = reviews.base[id],
      review = reviews.changes[id],
      cue = technique(id)
    const start = issues.length
    const issue = (message: string) => issues.push(id + ': ' + message)
    if (!/^[\w-]+$/.test(id) || ids.has(id)) issue('ID repetido ou inválido')
    ids.add(id)
    const normalized = key(e.name)
    if (names.has(normalized)) issue('nome repetido')
    names.add(normalized)
    if (
      !normalized ||
      ![e.kind, e.equipment, e.muscle, e.aliases, cue?.execution, cue?.mistake, cue?.family].every((x) =>
        x?.trim(),
      )
    )
      issue('cadastro ou orientação incompleta')
    if (base && e.name !== base.name) issue('nome de ID existente alterado')
    if (Boolean(e.video) === Boolean(e.secondImage)) issue('defina vídeo ou segunda foto')
    if (
      !e.image?.endsWith('.webp') ||
      (e.video ? !e.video.endsWith('.mp4') : !e.secondImage?.endsWith('.webp'))
    )
      issue('formato de arquivo inesperado')
    let ready = true
    try {
      const [a, b] = paths(e).map((path) => media(publicDir, path))
      const imageHash = async (path: string) => {
        const input = sharp(path, { failOn: 'warning' })
        if ((await input.metadata()).format !== 'webp') throw Error('esperado WebP')
        return digest(await input.raw().toBuffer())
      }
      const first = await imageHash(a)
      let fingerprint = ''
      if (e.video) {
        const result = decoded.get(e.video)!
        result.issues.forEach(issue)
        fingerprint = result.hash
      } else {
        const second = await imageHash(b)
        if (first === second) issue('fotos iguais')
        fingerprint = [first, second].sort().join('-')
      }
      if (fingerprint) {
        if (hashes.has(fingerprint))
          issue((e.video ? 'vídeo repetido' : 'par repetido') + ' de ' + hashes.get(fingerprint))
        else hashes.set(fingerprint, id)
      }
      if (review) {
        if (
          !review.author?.trim() ||
          !review.license?.trim() ||
          !hasSource(e, review, shots) ||
          !review.adaptation?.trim() ||
          ![1, 2, 3].includes(review.batch)
        )
          issue('licença, autoria, origem ou lote ausente')
        if (!credits.has(review.credit) || !review.credit?.startsWith(e.name + ' — '))
          issue('crédito ausente')
        const signed = signature(e, cue, review, publicDir, entries)
        if (review.signature !== signed) issue('assinatura de conteúdo divergente')
        if (!isApproved(review, signed)) {
          pending.push(id)
          ready = false
          if (!candidate) issue('revisão humana de execução e direitos pendente')
        }
      } else if (!base || signature(e, cue, base.credit, publicDir) !== base.signature)
        issue('alteração sem revisão vinculada')
    } catch {
      if (paths(e).some((p) => !p || !existsSync(join(publicDir, p)))) {
        issue('mídia ausente')
        missing.add(id)
      } else issue('falha de decodificação ou caminho inválido')
    }
    if (suspended.has(id)) {
      ready = false
      if (!candidate) issue('demonstração suspensa para publicação')
    }
    if (issues.length !== start || damagedHistory.has(id)) continue
    if (ready) approved++
    if (e.video) videos++
    else pairs++
    for (const [group, category] of [
      [byCategory, e.kind],
      [byEquipment, e.equipment],
    ] as const) {
      const counts = (group[category] ??= [0, 0, 0])
      counts[0]++
      counts[e.video ? 1 : 2]++
    }
  }
  return {
    exercises: videos + pairs,
    videos,
    pairs,
    missing: missing.size,
    issues,
    pending,
    suspended: [...suspended],
    approved,
    byCategory,
    byEquipment,
  }
}
