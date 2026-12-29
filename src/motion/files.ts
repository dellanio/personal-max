import type { Exercise } from '../model.ts'

// Version the whole dependency graph together. A previous sheet can never mix two rigs or textures.
export const motionBase = '/motion/v1'
export const models = ['female', 'male'] as const
export const notices = ['LICENSE.txt', 'gym3d-LICENSE.txt', 'three-LICENSE.txt', 'fflate-LICENSE.txt']

export function motionFiles(entry: Exercise) {
  if (
    !entry.motion?.length ||
    entry.suspended ||
    !/^ttf\d{3}$/.test(entry.id) ||
    entry.motion.some((file) => !/^[\w-]+$/.test(file))
  )
    return []
  return [
    ...[entry.id, ...entry.motion].map((file) => file + '.zip'),
    ...models.map((model) => model + '.jpg'),
    ...notices,
  ].map((name) => motionBase + '/' + name)
}
