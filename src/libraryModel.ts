import type { Exercise } from './model.ts'
import type { LibraryData } from './libraryData.ts'

export function readCatalog({ source, suspended = [], interactive = [] }: LibraryData) {
  const held = new Set(suspended)
  const entries: Exercise[] = source
    .trim()
    .split('\n')
    .map((line) => {
      const [id, name, muscle, equipment, aliases, kind = 'Força', format, revision = 'v1'] =
        line.split('|')
      if ((format && format !== 'video' && format !== 'fotos') || !/^v[1-9]\d{0,5}$/.test(revision))
        throw Error('Formato ou versão de mídia inválida em ' + id)
      // For upgrades on hold, the release builder restores the six original
      // fields. New IDs have no older media to fall back to.
      if (held.has(id) && format)
        return { id, name, muscle, equipment, aliases, kind, suspended: true, image: '', video: '' }
      // Only the legacy library inferred media from the ID. Never replace assets used in snapshots.
      const pair = format ? format === 'fotos' : id.startsWith('f')
      const path = '/media/' + id + (format ? '-' + revision : '')
      return {
        id,
        name,
        muscle,
        equipment,
        aliases,
        kind,
        image: path + '.webp',
        ...(format ? { illustrated: true } : {}),
        ...(held.has(id) ? { suspended: true } : {}),
        ...(pair ? { video: '', secondImage: path + '-2.webp' } : { video: path + '.mp4' }),
      }
    })
  entries.push(...interactive)
  const catalog = entries.filter((e) => !e.suspended)
  const archived = entries.filter((e) => e.suspended)
  const categories = [...new Set(catalog.map((e) => e.kind))]
  return { catalog, categories, archived }
}

export function readTechniques({ families, variations, specificGroups }: LibraryData) {
  const cues = new Map<string, { family: string; execution: string; mistake: string }>()
  for (const row of families.trim().split('\n')) {
    const [family, execution, mistake] = row.split('|')
    for (const id of family.split(' ')) cues.set(id, { family, execution, mistake })
  }
  for (const row of variations) {
    const ids = row.split(' ')
    const members = new Set(ids.flatMap((id) => cues.get(id)?.family.split(' ') ?? []))
    const family = [...members].join(' ')
    for (const id of members) cues.get(id)!.family = family
  }

  function technique(id: string) {
    return cues.get(id)
  }
  // Some original families share a general cue across several movements.
  // Restrict their substitutions to the same action or target region.
  const specific = new Map<string, string>()
  for (const group of specificGroups) {
    for (const id of group.split(' ')) specific.set(id, group)
  }

  function alternatives(exercise: Exercise, library: Exercise[]) {
    const family = technique(exercise.id)?.family
    if (!family) return []
    return library.filter(
      (e) =>
        !e.suspended &&
        e.id !== exercise.id &&
        e.equipment !== exercise.equipment &&
        specific.get(e.id) === specific.get(exercise.id) &&
        technique(e.id)?.family === family,
    )
  }
  return { technique, alternatives }
}
