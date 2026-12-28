import type { Exercise } from './model.ts'

import { libraryData } from '#library'

const { families, variations, specificGroups } = libraryData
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

export function technique(id: string) {
  return cues.get(id)
}
// Some original families share a general cue across several movements.
// Restrict their substitutions to the same action or target region.
const specific = new Map<string, string>()
for (const group of specificGroups) {
  for (const id of group.split(' ')) specific.set(id, group)
}

export function alternatives(exercise: Exercise, library: Exercise[]) {
  const family = technique(exercise.id)?.family
  if (!family) return []
  return library.filter(
    (e) =>
      e.id !== exercise.id &&
      e.equipment !== exercise.equipment &&
      specific.get(e.id) === specific.get(exercise.id) &&
      technique(e.id)?.family === family,
  )
}
