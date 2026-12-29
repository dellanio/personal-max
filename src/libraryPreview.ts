// Browser and API use this entry point only for internal builds. Production reads the approved snapshot.
import { libraryData as existing, type LibraryData } from './libraryData.ts'
import type { Exercise } from './model.ts'
import { entries } from './motion/entries.ts'
import { motionBase } from './motion/files.ts'
import assets from './motion/assets.json' with { type: 'json' }

const families = [existing.families.trim()]
const interactive: Exercise[] = entries
  .trim()
  .split('\n')
  .map((row) => {
    const [id, name, muscle, equipment, aliases, kind, execution] = row.split('|')
    const { parts, mistake } = assets[id as keyof typeof assets]
    families.push([id, execution, mistake].join('|'))
    const path = motionBase + '/' + id
    return {
      id,
      name,
      muscle,
      equipment,
      aliases,
      kind,
      motion: parts,
      illustrated: true,
      image: path + '.webp',
      secondImage: path + '-2.webp',
      video: '',
    }
  })
export const libraryData: LibraryData = { ...existing, interactive, families: families.join('\n') }
