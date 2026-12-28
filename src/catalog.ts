import type { Exercise } from './model.ts'
import { libraryData } from '#library'

const { source } = libraryData
export const catalog: Exercise[] = source
  .trim()
  .split('\n')
  .map((line) => {
    const [id, name, muscle, equipment, aliases, kind = 'Força', format] = line.split('|')
    // Only the legacy library inferred media from the ID. Never replace assets used in snapshots.
    const pair = format ? format === 'fotos' : id.startsWith('f')
    const path = '/media/' + id + (format ? '-v1' : '')
    return {
      id,
      name,
      muscle,
      equipment,
      aliases,
      kind,
      image: path + '.webp',
      ...(format ? { illustrated: true } : {}),
      ...(pair ? { video: '', secondImage: path + '-2.webp' } : { video: path + '.mp4' }),
    }
  })
export const categories = [...new Set(catalog.map((e) => e.kind))]
