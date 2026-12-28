import type { Exercise } from './model.ts'

export type MediaChange = Pick<
  Exercise,
  'id' | 'image' | 'secondImage' | 'video' | 'illustrated' | 'suspended'
>

export function mediaVersion(image: string) {
  return Number(image.match(/-v([1-9]\d*)\.webp$/)?.[1] || 0)
}

// These rules carry only the public references that must change in saved sessions.
export function mediaChanges(entries: Exercise[]): MediaChange[] {
  return entries
    .filter((e) => e.suspended || mediaVersion(e.image) > 1)
    .map(({ id, image, video, secondImage, illustrated, suspended }) => ({
      id,
      image,
      video,
      secondImage,
      illustrated,
      suspended,
    }))
}

export function applyMediaChanges(library: Exercise[], changes: MediaChange[]) {
  if (!changes.length) return library
  return library.map((entry) => {
    // Original photographs and trainers' own uploads are independent of the expansion.
    if (!entry.suspended && !mediaVersion(entry.image)) return entry
    const change = changes.find((row) => row.id === entry.id)
    if (!change) return entry
    const next = { ...entry, image: change.image, video: change.video }
    for (const key of ['secondImage', 'illustrated', 'suspended'] as const) delete next[key]
    return { ...next, ...change }
  })
}
