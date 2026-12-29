import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { entries } from '../../src/motion/entries.ts'
import { readClip } from '../../src/motion/player/asset.ts'

export const upstream = 'https://github.com/cihataykas/talktofit-3d-exercises'
export const commit = '61230a8e997d0199d31db7978fc77ba22f13c1dd'
export const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
export const coverage = readFileSync('docs/biblioteca/talktofit.tsv', 'utf8')
  .trimEnd()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => {
    const [source, name, id, similar, note] = line.split('\t')
    return { source, name, id, similar, note }
  })
export const candidates = new Map(
  entries
    .trim()
    .split('\n')
    .map((row) => {
      const [id, name] = row.split('|')
      return [id, name]
    }),
)

export function dependencies(bytes) {
  const clip = readClip(bytes)
  const { rig, prop, stationary, pieces = [], rigid = [] } = clip.header
  const gear = [prop, stationary, ...pieces.map(([name]) => name), ...rigid].filter(Boolean)
  return { clip, rig, gear: [...new Set(gear)] }
}
export const section = 'Interativos 3D · TalkToFit'
export const credit = (id, source) =>
  candidates.get(id) +
  ' — TalkToFit, animação e ilustrações 3D (' +
  id +
  ', ' +
  source +
  '). MIT © 2026 Mustafa Cihat Aykaş. Equipamentos gym3d sob MIT © 2026 devteamdrew.'
